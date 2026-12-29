import { memo, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { createPortal } from "react-dom";
import { DUB_LOOK_PARTS, MAX_DUB_CLIP_MS, type DubLook, type DubLookPart } from "@livechatsbcb/protocol";
import type { GameSendResult, GameView, PartyView, UploadView } from "../../../shared/ipc";
import { DubCharacter, LOOK_NAMES } from "./DubCharacter";
import { DubPlayback, findSpeech, loadTake, ORIGINAL_VOLUME, randomLook, seekTo, TakeRecorder, voiceSteps, type Take, type VoiceStep } from "./dub";
import { GameSound } from "./game-sound";
import { LibraryPicker } from "./LibraryPicker";
import { errorMessage } from "./messages";

// Doublage: everyone puts a video and picks its passage, everyone dubs each one at the mic, the dubs play one by one, and a vote per video.

type Entry = GameView["entries"][number];

const nameOf = (party: PartyView, game: GameView, id: string | null): string =>
  game.bots.find((bot) => bot.id === id)?.name ?? party.members.find((member) => member.id === id)?.name ?? "Quelqu’un";

const sendError = (result: GameSendResult | { ok: false; error: string }): string | null => {
  if (result.ok || result.error === "cancelled") return null;
  if (result.error === "unsupported") return "Il faut une vidéo.";
  if (result.error === "empty") return "Ce fichier est vide.";
  if (result.error === "too_large") return "Cette vidéo est trop lourde.";
  if (result.error === "queue_full") return "Le jeu n’attend plus rien de toi.";
  if (result.error === "not_found") return "Fichier introuvable.";
  return errorMessage(result.error as never);
};

const seconds = (ms: number) => `${(ms / 1_000).toFixed(1).replace(".", ",")} s`;

// ——— The microphone ———

const MIC_KEY = "dub-mic";
const chosenMic = (): string => window.localStorage.getItem(MIC_KEY) ?? "";

// Only while it is needed: once the dub is sent, the microphone is let go.
const useMicrophone = (on: boolean) => {
  const [attempt, setAttempt] = useState(0);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [level, setLevel] = useState(0);
  const [refused, setRefused] = useState(false);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [device, setDevice] = useState(chosenMic);
  useEffect(() => {
    if (!on) return;
    let stopped = false;
    setRefused(false);
    let context: AudioContext | null = null;
    let frame = 0;
    let got: MediaStream | null = null;
    void (async () => {
      if (!(await window.liveChat.askMicrophone())) return setRefused(true);
      const sound = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
      const usual = () => navigator.mediaDevices.getUserMedia({ audio: sound });
      // The one chosen may have been unplugged since: the usual one, then.
      got = await (device ? navigator.mediaDevices.getUserMedia({ audio: { ...sound, deviceId: { exact: device } } }).catch(usual) : usual());
      if (stopped) return got.getTracks().forEach((track) => track.stop());
      setStream(got);
      const all = await navigator.mediaDevices.enumerateDevices();
      if (stopped) return;
      // Windows lists its « default » ones a second time.
      setDevices(all.filter(({ kind, deviceId }) => kind === "audioinput" && deviceId !== "default" && deviceId !== "communications"));
      context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      context.createMediaStreamSource(got).connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (const value of data) sum += ((value - 128) / 128) ** 2;
        setLevel(Math.min(1, Math.sqrt(sum / data.length) * 5));
        frame = requestAnimationFrame(tick);
      };
      tick();
    })().catch(() => {
      if (!stopped) setRefused(true);
    });
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      void context?.close().catch(() => {});
      got?.getTracks().forEach((track) => track.stop());
      setStream(null);
      setLevel(0);
    };
  }, [on, attempt, device]);
  const choose = (id: string) => {
    window.localStorage.setItem(MIC_KEY, id);
    setDevice(id);
  };
  return { stream, level, refused, devices, device, choose, retry: () => setAttempt((count) => count + 1) };
};
type Microphone = ReturnType<typeof useMicrophone>;

const MicChoice = ({ mic, disabled = false }: { mic: Microphone; disabled?: boolean }) =>
  mic.devices.length > 1 ? (
    <select className="dub-mic-choice" aria-label="Quel micro" value={mic.device} disabled={disabled} onChange={(event) => mic.choose(event.target.value)}>
      <option value="">Micro habituel</option>
      {mic.devices.map(({ deviceId, label }, index) => (
        <option key={deviceId} value={deviceId}>
          {label || `Micro ${index + 1}`}
        </option>
      ))}
    </select>
  ) : null;

const MicMeter = ({ level }: { level: number }) => (
  <span className="dub-mic" style={{ "--level": level } as CSSProperties} title="Ton micro">
    🎙️ <i />
  </span>
);

const MicRefused = ({ mic }: { mic: Microphone }) => (
  <div className="game-actions">
    <p className="error" role="alert">
      Pas de micro. Vérifie qu’il est branché et autorisé.
    </p>
    <button type="button" className="pill secondary" data-testid="dub-mic-retry" onClick={mic.retry}>
      Réessayer
    </button>
  </div>
);

// ——— The character ———

const PARTS = Object.keys(DUB_LOOK_PARTS) as DubLookPart[];

export const LookEditor = ({ game, me, compact = false }: { game: GameView; me: string; compact?: boolean }) => {
  const [look, setLook] = useState<DubLook>(() => game.looks[me] ?? randomLook());
  const sent = useRef(JSON.stringify(game.looks[me] ?? null));
  // Sent a moment after the last click, so that clicking through the parts sends little.
  useEffect(() => {
    const text = JSON.stringify(look);
    if (text === sent.current) return;
    const timer = window.setTimeout(() => {
      sent.current = text;
      void window.liveChat.gameLook(game.id, look);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [look, game.id]);
  // Trying the microphone before the game: the character says it back, silently.
  const [testing, setTesting] = useState(false);
  const mic = useMicrophone(testing);
  const [heard, setHeard] = useState(false);
  useEffect(() => {
    if (mic.level > 0.12) setHeard(true);
  }, [mic.level]);
  useEffect(() => setHeard(false), [testing, mic.device]);
  const turn = (part: DubLookPart, step: number) =>
    setLook((old) => ({ ...old, [part]: (old[part] + step + DUB_LOOK_PARTS[part]) % DUB_LOOK_PARTS[part] }));
  return (
    <div className={compact ? "dub-editor is-compact" : "dub-editor"} data-testid="dub-editor">
      <div className="dub-editor-stage">
        <DubCharacter look={look} level={mic.level} className={compact ? "" : "is-big"} />
        <button type="button" className="pill primary small" data-testid="dub-random" onClick={() => setLook(randomLook())}>
          🎲 Au hasard
        </button>
      </div>
      <div className="dub-editor-side">
      <ul className="dub-parts">
        {PARTS.map((part) => (
          <li key={part}>
            <span className="dub-part-label">{LOOK_NAMES[part].label}</span>
            <button type="button" className="dub-arrow" aria-label={`${LOOK_NAMES[part].label} d’avant`} onClick={() => turn(part, -1)}>
              ‹
            </button>
            <span className="dub-part-name">{LOOK_NAMES[part].names[look[part]]}</span>
            <button type="button" className="dub-arrow" aria-label={`${LOOK_NAMES[part].label} d’après`} data-testid={`dub-next-${part}`} onClick={() => turn(part, 1)}>
              ›
            </button>
          </li>
        ))}
      </ul>
      <div className="dub-mic-test">
        <button type="button" className="pill quiet small" aria-pressed={testing} data-testid="dub-mic-test" onClick={() => setTesting(!testing)}>
          {testing ? "Arrêter le test" : "🎙️ Tester mon micro"}
        </button>
        {testing && <MicChoice mic={mic} />}
        {testing && !mic.refused && (
          <>
            <MicMeter level={mic.level} />
            <span className="hint" role="status">
              {heard ? "On t’entend ✓" : "Dis quelque chose…"}
            </span>
          </>
        )}
      </div>
      {testing && mic.refused && <MicRefused mic={mic} />}
      </div>
    </div>
  );
};

// In the lobby: how many videos (for whoever runs it), and your character.
const ROUND_CHOICES = [1, 2, 3, 0];
export const DubLobby = ({ game, me, joined }: { game: GameView; me: string; joined: boolean }) => (
  <div className="dub-lobby">
    <div className="dub-rounds" role="group" aria-label="Nombre de manches">
      <span className="hint">Manches :</span>
      {ROUND_CHOICES.map((rounds) =>
        game.chefId === me ? (
          <button
            key={rounds}
            type="button"
            className={game.chosenRounds === rounds ? "pill primary small" : "pill quiet small"}
            aria-pressed={game.chosenRounds === rounds}
            data-testid={`dub-rounds-${rounds}`}
            onClick={() => void window.liveChat.gameRounds(game.id, rounds)}
          >
            {rounds === 0 ? "Une par joueur" : rounds}
          </button>
        ) : (
          game.chosenRounds === rounds && (
            <span key={rounds} className="toy-tag" data-testid="dub-rounds-shown">
              {rounds === 0 ? "Une vidéo par joueur" : `${rounds} vidéo${rounds > 1 ? "s" : ""} au hasard`}
            </span>
          )
        ),
      )}
    </div>
    {joined && <LookEditor game={game} me={me} />}
  </div>
);

// ——— Choosing the video and its passage ———

type Chosen = { ref: string; url: string; name: string; size: number };
// Above this, sending may take most of the time there is.
const HEAVY_BYTES = 60 * 1024 * 1024;

const PassagePicker = ({ game, chosen, upload, onBack }: { game: GameView; chosen: Chosen; upload: UploadView | null; onBack: () => void }) => {
  const video = useRef<HTMLVideoElement>(null);
  const { volume } = useContext(GameSound);
  const [totalMs, setTotalMs] = useState(0);
  const [startMs, setStartMs] = useState(0);
  const [lengthMs, setLengthMs] = useState(MAX_DUB_CLIP_MS);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const length = Math.min(lengthMs, totalMs || lengthMs);
  const start = Math.min(startMs, Math.max(0, totalMs - length));
  const stopAt = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [broken, setBroken] = useState(false);

  // The picture follows the sliders: no need to play it to see where the passage starts.
  const show = (ms: number) => {
    stopAt.current = 0;
    video.current?.pause();
    if (video.current) video.current.currentTime = ms / 1_000;
  };
  const preview = async () => {
    const element = video.current;
    if (!element) return;
    if (playing) return element.pause();
    element.volume = 0.6 * volume;
    await seekTo(element, start);
    stopAt.current = (start + length) / 1_000;
    void element.play().catch(() => {});
  };
  const send = async () => {
    setSending(true);
    video.current?.pause();
    setError(sendError(await window.liveChat.sendDubVideo(game.id, chosen.ref, start, length)));
    setSending(false);
  };
  return (
    <div className="dub-passage" data-testid="dub-passage">
      <video
        ref={video}
        className="dub-video"
        src={chosen.url}
        playsInline
        onLoadedMetadata={(event) => {
          const total = Math.round(event.currentTarget.duration * 1_000);
          setTotalMs(Number.isFinite(total) ? total : MAX_DUB_CLIP_MS);
        }}
        onError={() => setBroken(true)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => {
          if (stopAt.current && event.currentTarget.currentTime >= stopAt.current) {
            event.currentTarget.pause();
            stopAt.current = 0;
          }
        }}
      />
      <div className="dub-sliders">
      <label className="dub-slider">
        <span>
          Début : <strong className="mono">{seconds(start)}</strong>
        </span>
        <input
          type="range"
          min={0}
          max={Math.max(0, totalMs - length)}
          step={100}
          value={start}
          aria-label="Début du passage"
          data-testid="dub-start"
          disabled={sending}
          onChange={(event) => {
            setStartMs(Number(event.target.value));
            show(Number(event.target.value));
          }}
        />
      </label>
      <label className="dub-slider">
        <span>
          Durée : <strong className="mono">{seconds(length)}</strong> (15 s max)
        </span>
        <input
          type="range"
          min={1_000}
          max={Math.min(MAX_DUB_CLIP_MS, totalMs || MAX_DUB_CLIP_MS)}
          step={500}
          value={length}
          aria-label="Durée du passage"
          disabled={sending}
          onChange={(event) => setLengthMs(Number(event.target.value))}
        />
      </label>
      </div>
      {broken ? (
        <p className="error" role="alert">
          Cette vidéo ne se lit pas ici. Prends-en une autre, en MP4 par exemple.
        </p>
      ) : (
        chosen.size > HEAVY_BYTES && <p className="hint">Grosse vidéo ({Math.round(chosen.size / 1_048_576)} Mo) : envoie-la vite, le trajet peut être long.</p>
      )}
      <div className="game-actions">
        <button type="button" className="pill quiet" disabled={sending || totalMs === 0} onClick={() => void preview()}>
          {playing ? "■︎ Stop" : "▶︎ Voir le passage"}
        </button>
        <button type="button" className="pill quiet" disabled={sending} onClick={onBack}>
          Autre vidéo
        </button>
        <button type="button" className="toy-button" data-testid="dub-send-video" disabled={sending || broken || totalMs === 0} onClick={() => void send()}>
          {sending ? `Envoi… ${upload ? `${Math.round(upload.percent)} %` : ""}` : "Envoyer ce passage"}
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

const DubCollect = ({ game, me, upload }: { game: GameView; me: string; upload: UploadView | null }) => {
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [library, setLibrary] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sent = game.mySent >= 1;
  const choose = async (from: "pc" | "library", id?: string) => {
    setError(null);
    const result = await window.liveChat.chooseDubVideo(from, id);
    if (result.ok) setChosen({ ref: result.ref, url: result.url, name: result.name, size: result.size });
    else setError(sendError(result));
  };
  return (
    <div className="game-step dub-collect">
      <div className="dub-collect-main">
        {sent ? (
          <p className="game-ask" data-testid="dub-video-sent">
            Ta vidéo est envoyée ✓ Fais ton perso en attendant les autres.
          </p>
        ) : chosen ? (
          <PassagePicker key={chosen.ref} game={game} chosen={chosen} upload={upload} onBack={() => setChosen(null)} />
        ) : (
          <>
            <p className="game-ask">
              Choisis une vidéo, puis le passage à doubler (15 s max).
              {game.chosenRounds > 0 && ` On en tirera ${game.chosenRounds} au hasard parmi celles de tout le monde.`}
            </p>
            <div className="game-actions">
              <button type="button" className="pill primary" onClick={() => setLibrary(true)}>
                Ma bibliothèque
              </button>
              <button type="button" className="pill quiet" data-testid="dub-pick-pc" onClick={() => void choose("pc")}>
                Depuis le PC
              </button>
            </div>
          </>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
      {/* One thing at a time: the character comes back once the video has left. */}
      {(sent || !chosen) && <LookEditor game={game} me={me} compact />}
      {library &&
        createPortal(
          <LibraryPicker
            shelf="video"
            onClose={() => setLibrary(false)}
            onPick={(file) => {
              setLibrary(false);
              void choose("library", file.id);
            }}
          />,
          document.body,
        )}
    </div>
  );
};

// ——— Dubbing ———

// The voice of the video, as tall as it is loud, with where the passage is now. Under it, yours, to see whether they match.
const RhythmBar = memo(
  ({ voice, mine, video, clipStartMs, durationMs }: { voice: VoiceStep[] | null; mine: VoiceStep[] | null; video: RefObject<HTMLVideoElement | null>; clipStartMs: number; durationMs: number }) => {
    const head = useRef<HTMLElement>(null);
    // Read from the video itself, so that the line is exactly where the picture is.
    useEffect(() => {
      let frame = 0;
      const tick = () => {
        const at = video.current ? (video.current.currentTime * 1_000 - clipStartMs) / durationMs : 0;
        if (head.current) head.current.style.left = `${Math.min(100, Math.max(0, at * 100))}%`;
        frame = requestAnimationFrame(tick);
      };
      tick();
      return () => cancelAnimationFrame(frame);
    }, [video, clipStartMs, durationMs]);
    const row = (steps: VoiceStep[] | null, className: string) => (
      <span className={`dub-voice ${className}`}>
        {steps?.map(({ level, talk }, index) => <i key={index} className={talk ? "is-talk" : ""} style={{ height: `${Math.max(6, Math.round(level * 100))}%` }} />)}
      </span>
    );
    return (
      <div className="dub-speech" data-testid="dub-speech" role="img" aria-label="Quand ça parle dans la vidéo">
        {voice?.some(({ talk }) => talk) ? row(voice, "is-theirs") : <span className="dub-voiceless">Pas de voix repérée ici : à toi d’inventer</span>}
        {mine && row(mine, "is-yours")}
        <b ref={head} className="dub-speech-head" />
      </div>
    );
  },
);

const TAKES_ALLOWED = 2;
const COUNTDOWN = 3;
// What was recorded leaves by itself when time is about to run out.
const AUTO_SEND_BEFORE_MS = 3_000;

const LISTEN_VOLUME = 0.8;

const DubRecord = ({ game, me, now }: { game: GameView; me: string; now: number }) => {
  const video = game.entries[0];
  const sent = game.mySent >= 1;
  const url = video?.files[0]?.url ?? null;
  const element = useRef<HTMLVideoElement>(null);
  const mic = useMicrophone(!sent);
  const { volume, active } = useContext(GameSound);
  const recorder = useRef(new TakeRecorder());
  const playback = useRef(new DubPlayback());
  const timers = useRef<number[]>([]);
  const [voice, setVoice] = useState<VoiceStep[] | null>(null);
  // « watch » is the video as it is, « listen » is one of your takes over it.
  const [step, setStep] = useState<"idle" | "watch" | "count" | "rec" | "listen">("idle");
  const [count, setCount] = useState(COUNTDOWN);
  const [takes, setTakes] = useState<Take[]>([]);
  const [picked, setPicked] = useState(0);
  const [unheard, setUnheard] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalMs, setTotalMs] = useState(Infinity);
  const clipStartMs = video?.clipStartMs ?? 0;
  // The passage a bot picked can be longer than its video.
  const durationMs = Math.max(1_000, Math.min(video?.durationMs || MAX_DUB_CLIP_MS, totalMs - clipStartMs));
  const take = takes[picked] ?? null;
  const busy = step === "count" || step === "rec";

  useEffect(() => {
    if (!url) return;
    let stopped = false;
    void findSpeech(url, clipStartMs, durationMs)
      .then((found) => !stopped && setVoice(found))
      .catch(() => !stopped && setVoice(null));
    return () => {
      stopped = true;
    };
  }, [url, clipStartMs, durationMs]);

  // Time ran out in the middle of something: nothing goes on behind the next step.
  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      playback.current.stop();
      recorder.current.cancel();
    },
    [],
  );

  const [level, setLevel] = useState(0);
  const watch = useCallback(() => {
    setStep("watch");
    void playback.current.play(element.current, clipStartMs, durationMs, null, () => {}, () => setStep("idle"), volume, LISTEN_VOLUME);
  }, [clipStartMs, durationMs, volume]);
  const pause = () => {
    playback.current.stop();
    setLevel(0);
    setStep("idle");
  };
  const listen = (index: number) => {
    const chosen = takes[index];
    if (!chosen) return;
    setPicked(index);
    setStep("listen");
    void playback.current.play(element.current, clipStartMs, durationMs, chosen.buffer, setLevel, () => {
      setLevel(0);
      setStep("idle");
    }, volume);
  };

  // The video plays once by itself, with its voice: nobody dubs what they have not seen.
  const loaded = totalMs !== Infinity;
  const shown = useRef(false);
  useEffect(() => {
    if (!loaded || sent || shown.current || !active) return;
    shown.current = true;
    watch();
  }, [loaded, sent, active, watch]);

  const later = (ms: number, then: () => void) => timers.current.push(window.setTimeout(then, ms));
  const record = () => {
    const target = element.current;
    if (!mic.stream || !target || busy) return;
    playback.current.stop();
    setLevel(0);
    setUnheard(false);
    setError(null);
    recorder.current.open(mic.stream);
    void seekTo(target, clipStartMs);
    setStep("count");
    setCount(COUNTDOWN);
    for (let second = 1; second < COUNTDOWN; second++) later(second * 1_000, () => setCount(COUNTDOWN - second));
    later(COUNTDOWN * 1_000, () => {
      target.volume = Math.min(1, ORIGINAL_VOLUME * volume);
      void target
        .play()
        .catch(() => {})
        .then(() => {
          recorder.current.begin();
          setStep("rec");
          later(durationMs, () => {
            target.pause();
            const made = recorder.current.stop();
            setStep("idle");
            // Nothing was heard: it doesn't count as a try.
            if (!made || made.silent) return setUnheard(true);
            setTakes((old) => {
              setPicked(old.length);
              return [...old, made];
            });
          });
        });
    });
  };

  const send = async () => {
    if (!take || sending) return;
    setSending(true);
    pause();
    setError(sendError(await window.liveChat.sendDubTake(game.id, take.wav)));
    setSending(false);
  };

  // Counting down, dubbing and sending must fit in what is left.
  const tooShort = game.endsAt - now < COUNTDOWN * 1_000 + durationMs + AUTO_SEND_BEFORE_MS;
  const late = game.endsAt - now <= AUTO_SEND_BEFORE_MS;
  useEffect(() => {
    if (late && take && !sent && !busy) void send();
    // Only once time is about to run out.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [late, take, busy]);

  const mine = useMemo(() => (take ? voiceSteps(take.buffer, 0, durationMs) : null), [take, durationMs]);
  const look = game.looks[me];
  const own = video?.mine ? " C’est ta vidéo." : "";
  const ask = sent
    ? `Ton doublage est envoyé ✓ On attend les autres (${game.doneCount} / ${game.players.length}).`
    : step === "watch"
      ? `Regarde bien, après c’est toi qui parles.${own}`
      : step === "count"
        ? "Prépare-toi…"
        : step === "rec"
          ? "À toi ! Parle quand la barre monte."
          : take
            ? "Garde la meilleure prise, puis envoie."
            : `Double ce passage : parle quand la barre monte.${own}`;

  return (
    <div className="game-step dub-record">
      <p className="game-ask">{ask}</p>
      <div className={step === "rec" ? "dub-screen is-live" : "dub-screen"}>
        {url ? (
          <video
            ref={element}
            className="dub-video"
            src={url}
            playsInline
            preload="auto"
            onLoadedMetadata={(event) => {
              const total = event.currentTarget.duration * 1_000;
              setTotalMs(Number.isFinite(total) ? total : clipStartMs + MAX_DUB_CLIP_MS);
            }}
          />
        ) : (
          <p className="hint">La vidéo arrive…</p>
        )}
        {step === "watch" && <span className="dub-original">Version originale</span>}
        {step === "count" && (
          <span className="dub-count" key={count} data-testid="dub-count">
            {count}
          </span>
        )}
        {step === "rec" && <span className="dub-rec">● REC</span>}
      </div>
      <RhythmBar voice={voice} mine={busy ? null : mine} video={element} clipStartMs={clipStartMs} durationMs={durationMs} />
      {!sent && (
        <div className="dub-controls">
          <div className="dub-me">
            <DubCharacter look={look} level={step === "rec" ? mic.level : level} />
            <MicMeter level={mic.level} />
          </div>
          <div className="dub-buttons">
            {takes.length > 0 && (
              <div className="game-actions" role="group" aria-label="Tes prises">
                {takes.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    className={picked === index ? "pill secondary small" : "pill quiet small"}
                    aria-pressed={picked === index}
                    data-testid="dub-take-choice"
                    disabled={busy || sending}
                    onClick={() => (step === "listen" && picked === index ? pause() : listen(index))}
                  >
                    {step === "listen" && picked === index ? "■︎" : "▶︎"} Prise {index + 1}
                    {picked === index ? " ✓" : ""}
                  </button>
                ))}
              </div>
            )}
            {mic.refused ? (
              <MicRefused mic={mic} />
            ) : (
              <div className="game-actions">
                {!busy && (
                  <button type="button" className="pill quiet" disabled={!url || sending} onClick={() => (step === "watch" ? pause() : watch())}>
                    {step === "watch" ? "■︎ Stop" : "▶︎ Voir l’original"}
                  </button>
                )}
                {takes.length < TAKES_ALLOWED && !(takes.length > 0 && tooShort) && (
                  <button
                    type="button"
                    className={takes.length === 0 ? "toy-button big" : "pill quiet"}
                    data-testid={takes.length === 0 ? "dub-record" : "dub-retry"}
                    disabled={!mic.stream || !url || busy || sending || tooShort}
                    onClick={record}
                  >
                    {takes.length === 0 ? "🎙️ Enregistrer" : "🔁 Refaire (1 fois)"}
                  </button>
                )}
                {take && (
                  <button type="button" className="toy-button" data-testid="dub-send-take" disabled={sending || busy} onClick={() => void send()}>
                    {sending ? "Envoi…" : takes.length > 1 ? `Envoyer la prise ${picked + 1}` : "Envoyer"}
                  </button>
                )}
              </div>
            )}
            <MicChoice mic={mic} disabled={busy} />
          </div>
          {unheard && !busy && (
            <p className="error" role="alert">
              On ne t’entend pas. Vérifie ton micro et recommence : cette prise ne compte pas.
            </p>
          )}
          {!take && !busy && tooShort && !mic.refused && <p className="hint">Plus assez de temps pour doubler ce passage.</p>}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

// ——— Watching the dubs ———

// The video with one dub over it, and the character of whoever dubbed it, talking with their voice.
const useDubPlayer = (element: React.RefObject<HTMLVideoElement | null>, video: Entry | undefined) => {
  const playback = useRef(new DubPlayback());
  const [level, setLevel] = useState(0);
  const [playing, setPlaying] = useState<string | null>(null);
  const { volume, active } = useContext(GameSound);
  const wanted = useRef<string | null>(null);
  useEffect(() => () => playback.current.stop(), []);
  // Nothing plays behind another tab.
  useEffect(() => {
    if (active) return;
    wanted.current = null;
    playback.current.stop();
    setLevel(0);
    setPlaying(null);
  }, [active]);
  const play = async (take: Entry) => {
    const url = take.files[0]?.url;
    if (!url || !video || !active) return;
    setPlaying(take.id);
    wanted.current = take.id;
    const buffer = await loadTake(url).catch(() => null);
    // Another one was asked for while this one was loading.
    if (wanted.current !== take.id) return;
    await playback.current.play(element.current, video.clipStartMs, video.durationMs || MAX_DUB_CLIP_MS, buffer, setLevel, () => {
      setLevel(0);
      setPlaying(null);
    }, volume);
  };
  const stop = () => {
    wanted.current = null;
    playback.current.stop();
    setLevel(0);
    setPlaying(null);
  };
  return { play, stop, level, playing };
};

const DubShow = ({ game, party }: { game: GameView; party: PartyView }) => {
  const [video, take] = game.entries;
  const element = useRef<HTMLVideoElement>(null);
  const { play, level } = useDubPlayer(element, video);
  const url = take?.files[0]?.url ?? null;
  const ready = Boolean(url && video?.files[0]?.url);
  useEffect(() => {
    if (ready && take) void play(take);
    // Once per dub, as soon as its files are here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, take?.id]);
  return (
    <div className="game-step dub-show" data-testid="dub-show">
      <p className="toy-tag">
        Doublage {game.showIndex} / {game.showTotal}
      </p>
      <div className="dub-stage">
        <div className="dub-screen">
          {video?.files[0]?.url ? <video ref={element} className="dub-video" src={video.files[0].url} playsInline preload="auto" /> : <p className="hint">La vidéo arrive…</p>}
        </div>
        {take && (
          <figure className="dub-speaker">
            <DubCharacter look={game.looks[take.ownerId ?? ""]} level={level} className="is-big" />
            <figcaption>{take.mine ? "Toi" : nameOf(party, game, take.ownerId)}</figcaption>
          </figure>
        )}
      </div>
    </div>
  );
};

const DubVote = ({ game, party }: { game: GameView; party: PartyView }) => {
  const [video, ...takes] = game.entries;
  const element = useRef<HTMLVideoElement>(null);
  const { play, stop, level, playing } = useDubPlayer(element, video);
  const shown = game.phase === "reveal";
  const best = Math.max(0, ...takes.map((take) => take.votes ?? 0));
  return (
    <div className="game-step dub-vote">
      <p className="game-ask">{shown ? (best > 0 ? "Et le meilleur doublage est…" : "Personne n’a voté !") : "Vote pour le meilleur doublage (pas le tien). Tu peux les réécouter."}</p>
      <div className="dub-stage">
        <div className="dub-screen">{video?.files[0]?.url && <video ref={element} className="dub-video" src={video.files[0].url} playsInline />}</div>
      </div>
      <ul className="dub-takes">
        {takes.map((take) => (
          <li
            key={take.id}
            className={["dub-take", playing === take.id ? "is-playing" : "", game.myChoice === take.ownerId ? "is-mine" : "", shown && best > 0 && take.votes === best ? "is-winner" : ""].filter(Boolean).join(" ")}
            data-testid="dub-take"
          >
            <DubCharacter look={game.looks[take.ownerId ?? ""]} level={playing === take.id ? level : 0} />
            <span className="dub-take-name">{take.mine ? "Toi" : nameOf(party, game, take.ownerId)}</span>
            {shown && (
              <span className="mono">
                {take.votes} vote{(take.votes ?? 0) > 1 ? "s" : ""}
              </span>
            )}
            <div className="dub-take-actions">
              <button type="button" className="pill quiet small" disabled={!take.files[0]?.url} onClick={() => (playing === take.id ? stop() : void play(take))}>
                {playing === take.id ? "■︎ Stop" : "▶︎ Écouter"}
              </button>
              {!shown && !take.mine && (
                <button
                  type="button"
                  className="pill primary small"
                  aria-pressed={game.myChoice === take.ownerId}
                  data-testid="dub-vote"
                  onClick={() => void window.liveChat.gameVote(game.id, take.ownerId ?? "")}
                >
                  {game.myChoice === take.ownerId ? "Voté ✓" : "Voter"}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const DubStep = ({ game, party, now, upload }: { game: GameView; party: PartyView; now: number; upload: UploadView | null }) => {
  const me = party.memberId;
  if (game.phase === "collect") return <DubCollect game={game} me={me} upload={upload} />;
  if (game.phase === "write") return <DubRecord key={game.entries[0]?.id} game={game} me={me} now={now} />;
  if (game.phase === "show") return <DubShow game={game} party={party} />;
  return <DubVote game={game} party={party} />;
};
