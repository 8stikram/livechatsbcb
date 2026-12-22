import { DUB_LOOK_PARTS, type DubLook, type DubLookPart } from "@livechatsbcb/protocol";

// Doublage: the sound tools of the game, kept apart from the screens.

// While dubbing and watching, the voice of the video stays this low under the dubs.
export const ORIGINAL_VOLUME = 0.12;
// What a dub is sent as: a plain WAV, which every PC reads.
const TAKE_RATE = 24_000;

export const randomLook = (): DubLook =>
  Object.fromEntries(
    (Object.keys(DUB_LOOK_PARTS) as DubLookPart[]).map((part) => [part, Math.floor(Math.random() * DUB_LOOK_PARTS[part])]),
  ) as DubLook;

// The moments people talk in the video's passage: loud enough, against the quiet of the rest.
export const SPEECH_STEP_MS = 100;
export const findSpeech = async (url: string, clipStartMs: number, durationMs: number): Promise<boolean[]> => {
  const bytes = await (await fetch(url)).arrayBuffer();
  const decoded = await new OfflineAudioContext(1, 1, 16_000).decodeAudioData(bytes);
  const samples = decoded.getChannelData(0);
  const perStep = Math.max(1, Math.round((decoded.sampleRate * SPEECH_STEP_MS) / 1_000));
  const first = Math.round((clipStartMs / 1_000) * decoded.sampleRate);
  const steps = Math.ceil(durationMs / SPEECH_STEP_MS);
  const energy: number[] = [];
  for (let step = 0; step < steps; step++) {
    let sum = 0;
    const from = first + step * perStep;
    const to = Math.min(samples.length, from + perStep);
    for (let index = from; index < to; index++) sum += samples[index]! * samples[index]!;
    energy.push(to > from ? Math.sqrt(sum / (to - from)) : 0);
  }
  const loudest = Math.max(0, ...energy);
  if (loudest === 0) return energy.map(() => false);
  const sorted = [...energy].sort((a, b) => a - b);
  const quiet = sorted[Math.floor(sorted.length * 0.2)] ?? 0;
  const line = Math.max(loudest * 0.18, quiet * 2.2);
  const loud = energy.map((value) => value >= line);
  // Short gaps between words stay one line, and lone blips are dropped.
  return loud.map((on, index) => on || (loud[index - 1] === true && loud[index + 1] === true) || (loud[index - 1] === true && loud[index + 2] === true));
};

// Records the microphone as plain samples, then makes a WAV of them.
export class TakeRecorder {
  private context: AudioContext | null = null;
  private node: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private chunks: Float32Array[] = [];

  start(stream: MediaStream): void {
    this.chunks = [];
    this.context = new AudioContext();
    this.source = this.context.createMediaStreamSource(stream);
    this.node = this.context.createScriptProcessor(4096, 1, 1);
    this.node.onaudioprocess = (event) => this.chunks.push(new Float32Array(event.inputBuffer.getChannelData(0)));
    this.source.connect(this.node);
    // Nothing is heard: the node only needs to be pulled to run.
    const silent = this.context.createGain();
    silent.gain.value = 0;
    this.node.connect(silent).connect(this.context.destination);
  }

  async stop(): Promise<{ wav: Uint8Array; buffer: AudioBuffer } | null> {
    const context = this.context;
    if (!context) return null;
    this.source?.disconnect();
    this.node?.disconnect();
    const rate = context.sampleRate;
    await context.close();
    this.context = null;
    const length = this.chunks.reduce((total, chunk) => total + chunk.length, 0);
    if (length === 0) return null;
    const samples = new Float32Array(length);
    let at = 0;
    for (const chunk of this.chunks) {
      samples.set(chunk, at);
      at += chunk.length;
    }
    const down = downsample(samples, rate, TAKE_RATE);
    const buffer = new AudioBuffer({ length: down.length, sampleRate: TAKE_RATE, numberOfChannels: 1 });
    buffer.copyToChannel(down, 0);
    return { wav: toWav(down, TAKE_RATE), buffer };
  }
}

const downsample = (samples: Float32Array<ArrayBuffer>, from: number, to: number): Float32Array<ArrayBuffer> => {
  if (from <= to) return samples;
  const ratio = from / to;
  const out = new Float32Array(Math.floor(samples.length / ratio));
  for (let index = 0; index < out.length; index++) {
    const start = Math.floor(index * ratio);
    const end = Math.min(samples.length, Math.floor((index + 1) * ratio));
    let sum = 0;
    for (let at = start; at < end; at++) sum += samples[at]!;
    out[index] = sum / Math.max(1, end - start);
  }
  return out;
};

const toWav = (samples: Float32Array, rate: number): Uint8Array => {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  const text = (at: number, value: string) => [...value].forEach((char, index) => view.setUint8(at + index, char.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, index) => view.setInt16(44 + index * 2, Math.max(-1, Math.min(1, sample)) * 0x7fff, true));
  return bytes;
};

// A dub fetched once per game, ready to play again.
const takes = new Map<string, Promise<AudioBuffer>>();
export const loadTake = (url: string): Promise<AudioBuffer> => {
  let found = takes.get(url);
  if (!found) {
    found = fetch(url)
      .then((response) => response.arrayBuffer())
      .then((bytes) => new OfflineAudioContext(1, 1, TAKE_RATE).decodeAudioData(bytes));
    found.catch(() => takes.delete(url));
    takes.set(url, found);
  }
  return found;
};

// Plays the passage of the video, its voice low, with a dub over it: and says how loud the dub is, for the character's mouth.
export class DubPlayback {
  private context: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private frame = 0;
  private timer = 0;
  private calls = 0;

  async play(
    video: HTMLVideoElement | null,
    clipStartMs: number,
    durationMs: number,
    take: AudioBuffer | null,
    onLevel: (level: number) => void,
    onEnd?: () => void,
    volume = 1,
  ): Promise<void> {
    this.stop();
    const call = this.calls;
    if (video) {
      video.pause();
      video.volume = ORIGINAL_VOLUME * volume;
      video.currentTime = clipStartMs / 1_000;
      await new Promise<void>((resolve) => {
        const done = () => resolve();
        video.addEventListener("seeked", done, { once: true });
        window.setTimeout(done, 600);
      });
      // Stopped, or another one started, while the video was getting there.
      if (call !== this.calls) return;
    }
    const context = new AudioContext();
    this.context = context;
    if (take) {
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      const source = context.createBufferSource();
      source.buffer = take;
      const loudness = context.createGain();
      loudness.gain.value = volume;
      source.connect(analyser).connect(loudness).connect(context.destination);
      source.start();
      this.source = source;
      const data = new Uint8Array(analyser.fftSize);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (const value of data) sum += ((value - 128) / 128) ** 2;
        onLevel(Math.min(1, Math.sqrt(sum / data.length) * 5));
        this.frame = requestAnimationFrame(tick);
      };
      tick();
    }
    if (video) void video.play().catch(() => {});
    this.timer = window.setTimeout(() => {
      this.stop();
      onEnd?.();
    }, durationMs);
    this.videoOf = video;
  }

  private videoOf: HTMLVideoElement | null = null;

  stop(): void {
    this.calls += 1;
    cancelAnimationFrame(this.frame);
    window.clearTimeout(this.timer);
    try {
      this.source?.stop();
    } catch {
      // Already over.
    }
    this.source = null;
    void this.context?.close().catch(() => {});
    this.context = null;
    this.videoOf?.pause();
    this.videoOf = null;
  }
}
