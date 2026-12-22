import { useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { DUB_LOOK_PARTS, MAX_DUB_CLIP_MS, type DubLook, type DubLookPart } from "@livechatsbcb/protocol";
import type { GameSendResult, GameView, PartyView } from "../../../shared/ipc";
import { DubCharacter, LOOK_NAMES } from "./DubCharacter";
import { DubPlayback, findSpeech, loadTake, ORIGINAL_VOLUME, randomLook, SPEECH_STEP_MS, TakeRecorder } from "./dub";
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
  const turn = (part: DubLookPart, step: number) =>
    setLook((old) => ({ ...old, [part]: (old[part] + step + DUB_LOOK_PARTS[part]) % DUB_LOOK_PARTS[part] }));
  return (
    <div className={compact ? "dub-editor is-compact" : "dub-editor"} data-testid="dub-editor">
      <div className="dub-editor-stage">
        <DubCharacter look={look} className={compact ? "" : "is-big"} />
        <button type="button" className="pill primary small" data-testid="dub-random" onClick={() => setLook(randomLook())}>
          🎲 Au hasard
        </button>
      </div>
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

type Chosen = { ref: string; url: string; name: string };

const PassagePicker = ({ game, chosen, onBack }: { game: GameView; chosen: Chosen; onBack: () => void }) => {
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

  const preview = () => {
    const element = video.current;
    if (!element) return;
    element.currentTime = start / 1_000;
    element.volume = 0.6 * volume;
    stopAt.current = (start + length) / 1_000;
    void element.play();
  };
  const send = async () => {
    setSending(true);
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
        onTimeUpdate={(event) => {
          if (stopAt.current && event.currentTarget.currentTime >= stopAt.current) {
            event.currentTarget.pause();
            stopAt.current = 0;
          }
        }}
      />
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
          onChange={(event) => setStartMs(Number(event.target.value))}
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
          onChange={(event) => setLengthMs(Number(event.target.value))}
        />
      </label>
      <div className="game-actions">
        <button type="button" className="pill quiet" onClick={preview}>
          ▶ Voir le passage
        </button>
        <button type="button" className="pill quiet" onClick={onBack}>
          Autre vidéo
        </button>
        <button type="button" className="toy-button" data-testid="dub-send-video" disabled={sending || totalMs === 0} onClick={() => void send()}>
          {sending ? "Envoi…" : "Envoyer ce passage"}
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

const DubCollect = ({ game, me }: { game: GameView; me: string }) => {
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [library, setLibrary] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sent = game.mySent >= 1;
  const choose = async (from: "pc" | "library", id?: string) => {
    setError(null);
    const result = await window.liveChat.chooseDubVideo(from, id);
    if (result.ok) setChosen({ ref: result.ref, url: result.url, name: result.name });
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
          <PassagePicker game={game} chosen={chosen} onBack={() => setChosen(null)} />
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
      <LookEditor game={game} me={me} compact />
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

// When people talk in the video: a line under it, with where the passage is now.
const SpeechBar = ({ speech, progress }: { speech: boolean[] | null; progress: number }) => (
  <div className="dub-speech" data-testid="dub-speech" aria-label="Quand ça parle dans la vidéo">
    {speech?.map((on, index) => <i key={index} className={on ? "is-talk" : ""} />)}
    <b className="dub-speech-head" style={{ left: `${Math.min(100, progress * 100)}%` }} />
  </div>
);

// Only while it is needed: once the dub is sent, the microphone is let go.
const useMicrophone = (on: boolean) => {
  const [attempt, setAttempt] = useState(0);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [level, setLevel] = useState(0);
  const [refused, setRefused] = useState(false);
  useEffect(() => {
    if (!on) return;
    let stopped = false;
    setRefused(false);
    let context: AudioContext | null = null;
    let frame = 0;
    let got: MediaStream | null = null;
    void (async () => {
      if (!(await window.liveChat.askMicrophone())) return setRefused(true);
      got = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      if (stopped) return got.getTracks().forEach((track) => track.stop());
      setStream(got);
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
    })().catch(() => setRefused(true));
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      void context?.close().catch(() => {});
      got?.getTracks().forEach((track) => track.stop());
      setStream(null);
      setLevel(0);
    };
  }, [on, attempt]);
  return { stream, level, refused, retry: () => setAttempt((count) => count + 1) };
};

type Take = { wav: Uint8Array; buffer: AudioBuffer };
const TAKES_ALLOWED = 2;
const COUNTDOWN = 3;
// What was recorded leaves by itself when time is about to run out.
const AUTO_SEND_BEFORE_MS = 3_000;

const DubRecord = ({ game, me, now }: { game: GameView; me: string; now: number }) => {
  const video = game.entries[0];
  const sent = game.mySent >= 1;
  const url = video?.files[0]?.url ?? null;
  const element = useRef<HTMLVideoElement>(null);
  const mic = useMicrophone(!sent);
  const { volume } = useContext(GameSound);
  const recorder = useRef(new TakeRecorder());
  const playback = useRef(new DubPlayback());
  const [speech, setSpeech] = useState<boolean[] | null>(null);
  const [step, setStep] = useState<"idle" | "count" | "rec" | "done">("idle");
  const [count, setCount] = useState(COUNTDOWN);
  const [tries, setTries] = useState(0);
  const [take, setTake] = useState<Take | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const durationMs = video?.durationMs || MAX_DUB_CLIP_MS;
  const clipStartMs = video?.clipStartMs ?? 0;

  useEffect(() => {
    if (!url) return;
    let stopped = false;
    void findSpeech(url, clipStartMs, durationMs)
      .then((found) => !stopped && setSpeech(found))
      .catch(() => !stopped && setSpeech(Array.from({ length: Math.ceil(durationMs / SPEECH_STEP_MS) }, () => false)));
    return () => {
      stopped = true;
    };
  }, [url, clipStartMs, durationMs]);

  useEffect(() => () => playback.current.stop(), []);

  const record = () => {
    if (!mic.stream || !element.current) return;
    playback.current.stop();
    setTake(null);
    setStep("count");
    setCount(COUNTDOWN);
    let left = COUNTDOWN;
    const tick = window.setInterval(() => {
      left -= 1;
      setCount(left);
      if (left > 0) return;
      window.clearInterval(tick);
      const target = element.current!;
      target.currentTime = clipStartMs / 1_000;
      target.volume = ORIGINAL_VOLUME * volume;
      recorder.current.start(mic.stream!);
      void target.play();
      setStartedAt(Date.now());
      setStep("rec");
      setTries((done) => done + 1);
      window.setTimeout(() => {
        target.pause();
        void recorder.current.stop().then((made) => {
          setTake(made);
          setStep("done");
        });
      }, durationMs);
    }, 1_000);
  };

  const send = async () => {
    if (!take || sending) return;
    setSending(true);
    playback.current.stop();
    setError(sendError(await window.liveChat.sendDubTake(game.id, take.wav)));
    setSending(false);
  };

  // Counting down, dubbing and sending must fit in what is left.
  const tooShort = game.endsAt - now < COUNTDOWN * 1_000 + durationMs + 1_000;
  const late = game.endsAt - now <= AUTO_SEND_BEFORE_MS;
  useEffect(() => {
    if (late && take && !sent) void send();
    // Only once time is about to run out.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [late, take]);

  const [level, setLevel] = useState(0);
  const progress = step === "rec" ? (now - startedAt) / durationMs : 0;
  const look = game.looks[me];

  return (
    <div className="game-step dub-record">
      <p className="game-ask">
        {sent ? "Ton doublage est envoyé ✓ On attend les autres." : `Double ce passage${game.entries[0]?.mine ? " (c’est ta vidéo)" : ""} ! Parle quand la barre est allumée.`}
      </p>
      <div className="dub-screen">
        {url ? <video ref={element} className="dub-video" src={url} playsInline /> : <p className="hint">La vidéo arrive…</p>}
        {step === "count" && (
          <span className="dub-count" key={count} data-testid="dub-count">
            {count}
          </span>
        )}
        {step === "rec" && <span className="dub-rec">● REC</span>}
      </div>
      <SpeechBar speech={speech} progress={progress} />
      {!sent && (
        <div className="dub-controls">
          <div className="dub-me">
            <DubCharacter look={look} level={step === "rec" ? mic.level : level} />
            <span className="dub-mic" style={{ "--level": mic.level } as CSSProperties} title="Ton micro">
              🎙️ <i />
            </span>
          </div>
          {mic.refused ? (
            <div className="game-actions">
              <p className="error" role="alert">
                Pas de micro. Vérifie qu’il est branché et autorisé.
              </p>
              <button type="button" className="pill secondary" data-testid="dub-mic-retry" onClick={mic.retry}>
                Réessayer
              </button>
            </div>
          ) : (
            <div className="game-actions">
              {step !== "done" && (
                <button
                  type="button"
                  className="toy-button big"
                  data-testid="dub-record"
                  disabled={!mic.stream || !url || step !== "idle" || tooShort}
                  onClick={record}
                >
                  🎙️ Enregistrer
                </button>
              )}
              {step === "done" && take && (
                <>
                  <button
                    type="button"
                    className="pill quiet"
                    onClick={() => void playback.current.play(element.current, clipStartMs, durationMs, take.buffer, setLevel, () => setLevel(0), volume)}
                  >
                    ▶ Réécouter
                  </button>
                  {tries < TAKES_ALLOWED && !tooShort && (
                    <button type="button" className="pill quiet" data-testid="dub-retry" onClick={record}>
                      🔁 Refaire (1 fois)
                    </button>
                  )}
                  <button type="button" className="toy-button" data-testid="dub-send-take" disabled={sending} onClick={() => void send()}>
                    {sending ? "Envoi…" : "Envoyer"}
                  </button>
                </>
              )}
            </div>
          )}
          {step === "idle" && tooShort && !mic.refused && <p className="hint">Plus assez de temps pour doubler ce passage.</p>}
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
  return { play, level, playing };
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
        <div className="dub-screen">{video?.files[0]?.url && <video ref={element} className="dub-video" src={video.files[0].url} playsInline />}</div>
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
  const { play, level, playing } = useDubPlayer(element, video);
  const shown = game.phase === "reveal";
  const best = Math.max(0, ...takes.map((take) => take.votes ?? 0));
  const speaking = takes.find((take) => take.id === playing);
  return (
    <div className="game-step dub-vote">
      <p className="game-ask">{shown ? "Résultat" : "Vote pour le meilleur doublage (pas le tien). Tu peux les réécouter."}</p>
      <div className="dub-stage">
        <div className="dub-screen">{video?.files[0]?.url && <video ref={element} className="dub-video" src={video.files[0].url} playsInline />}</div>
        {speaking && (
          <figure className="dub-speaker">
            <DubCharacter look={game.looks[speaking.ownerId ?? ""]} level={level} className="is-big" />
            <figcaption>{speaking.mine ? "Toi" : nameOf(party, game, speaking.ownerId)}</figcaption>
          </figure>
        )}
      </div>
      <ul className="dub-takes">
        {takes.map((take) => (
          <li
            key={take.id}
            className={["dub-take", game.myChoice === take.ownerId ? "is-mine" : "", shown && best > 0 && take.votes === best ? "is-winner" : ""].filter(Boolean).join(" ")}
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
              <button type="button" className="pill quiet small" disabled={!take.files[0]?.url} onClick={() => void play(take)}>
                Écouter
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

export const DubStep = ({ game, party, now }: { game: GameView; party: PartyView; now: number }) => {
  const me = party.memberId;
  if (game.phase === "collect") return <DubCollect game={game} me={me} />;
  if (game.phase === "write") return <DubRecord key={game.entries[0]?.id} game={game} me={me} now={now} />;
  if (game.phase === "show") return <DubShow game={game} party={party} />;
  return <DubVote game={game} party={party} />;
};
