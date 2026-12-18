import { useId, type ReactNode } from "react";
import type { DubLook, DubLookPart } from "@livechatsbcb/protocol";

// Doublage: each player's little character, made of ready-made parts. Funny and a bit ugly on
// purpose, but drawn like the presenters: a thick ink outline, a shadow side, a light spot.
// Its mouth opens with the voice.

const INK = "#22172b";
const LINE = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

const SKINS = ["#f8d6bc", "#f2b7a2", "#eab07e", "#c98a58", "#8d5a3b", "#5b3824", "#a6e36f", "#7cc4ff"];
const SHIRTS = ["#ff5fa2", "#4cc9f0", "#ffb547", "#9b6bff", "#5fd68f", "#ff6b4a", "#f4f4f4", "#2b2d42"];
const HAIR_COLORS = ["#2b1d14", "#7a4520", "#f0c94f", "#d4462f", "#1c1c1c", "#ff5fa2", "#4cc9f0", "#e9e9e9", "#8a5cff"];

export const LOOK_NAMES: Record<DubLookPart, { label: string; names: string[] }> = {
  head: { label: "Tête", names: ["Ronde", "Patate", "Œuf", "Carrée", "Poire", "Cacahuète"] },
  skin: { label: "Peau", names: ["Clair", "Rosé", "Doré", "Caramel", "Brun", "Ébène", "Alien", "Bleu"] },
  hair: { label: "Cheveux", names: ["Chauve", "Court", "Piques", "Longs", "Afro", "Crête", "Chignon", "Bouclés", "Calvitie"] },
  eyes: { label: "Yeux", names: ["Points", "Globuleux", "Endormis", "Énervés", "Lunettes noires", "Étoiles", "Louche", "Cyclope"] },
  nose: { label: "Nez", names: ["Bouton", "Patate", "Cochon", "Long", "Clown", "Crochu"] },
  mouth: { label: "Bouche", names: ["Sourire", "Neutre", "Grand sourire", "Moustache", "Rouge à lèvres", "Dents de lapin", "Une dent"] },
  hat: { label: "Chapeau", names: ["Aucun", "Casquette", "Haut-de-forme", "Bonnet", "Couronne", "Casque audio", "Cowboy", "Cône de fête", "Casserole"] },
  shirt: { label: "Haut", names: ["Rose", "Bleu", "Orange", "Violet", "Vert", "Rouge", "Blanc", "Nuit"] },
};

/** Mixes a colour toward black (amount < 0) or white (amount > 0). */
const tint = (hex: string, amount: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const to = amount < 0 ? 0 : 255;
  const k = Math.abs(amount);
  const ch = (v: number) => Math.round(v + (to - v) * k);
  return `rgb(${ch((n >> 16) & 255)} ${ch((n >> 8) & 255)} ${ch(n & 255)})`;
};

// ---------- heads: the shape, where the hair and the hat sit, where the ears go ----------
type HeadShape = { d: string; top: number; sx: number; ears: [number, number, number] };
const HEADS: HeadShape[] = [
  { d: "M80 36 C104 36 122 54 122 78 C122 102 104 120 80 120 C56 120 38 102 38 78 C38 54 56 36 80 36 Z", top: 36, sx: 1, ears: [39, 121, 80] },
  { d: "M44 70 C40 44 60 32 84 34 C110 33 125 52 120 74 C127 98 110 124 82 120 C56 125 36 104 44 70 Z", top: 34, sx: 1.02, ears: [42, 122, 80] },
  { d: "M80 26 C102 26 117 48 117 76 C117 104 101 124 80 124 C59 124 43 104 43 76 C43 48 58 26 80 26 Z", top: 28, sx: 0.88, ears: [44, 116, 82] },
  { d: "M54 34 H106 C116 34 124 42 124 52 V104 C124 114 116 122 106 122 H54 C44 122 36 114 36 104 V52 C36 42 44 34 54 34 Z", top: 34, sx: 1.04, ears: [37, 123, 80] },
  { d: "M80 32 C98 32 108 44 110 60 C126 74 130 122 80 124 C30 122 34 74 50 60 C52 44 62 32 80 32 Z", top: 32, sx: 0.76, ears: [40, 120, 94] },
  { d: "M80 20 C104 20 114 38 110 56 C108 64 103 68 105 74 C128 84 126 126 80 126 C34 126 32 84 55 74 C57 68 52 64 50 56 C46 38 56 20 80 20 Z", top: 20, sx: 0.78, ears: [50, 110, 50] },
];

/** A shape with its shadow side (bottom right) and anything else drawn inside it, then its outline. */
const Shaded = ({ id, d, fill, children }: { id: string; d: string; fill: string; children?: ReactNode }) => (
  <g>
    <clipPath id={id}>
      <path d={d} />
    </clipPath>
    <path d={d} fill={tint(fill, -0.2)} />
    <g clipPath={`url(#${id})`}>
      <path d={d} fill={fill} transform="translate(-6 -5)" />
      {children}
    </g>
    <path d={d} fill="none" {...LINE} />
  </g>
);

// ---------- hair (drawn for a round head, moved and squeezed onto the others) ----------
const Hair = ({ style, color, back = false }: { style: number; color: string; back?: boolean }) => {
  const dark = tint(color, -0.3);
  const shine = tint(color, 0.35);
  const p = { fill: color, ...LINE };
  if (back) {
    return style === 3 ? <path d="M38 66 C38 32 122 32 122 66 L128 124 C120 130 108 128 104 120 L100 70 C86 60 74 60 60 70 L56 120 C52 128 40 130 32 124 Z" {...p} /> : null;
  }
  switch (style) {
    case 1:
      return (
        <g>
          <path d="M40 66 C38 36 60 26 82 28 C106 28 124 42 120 66 C112 54 100 50 92 56 C84 46 64 46 56 56 C50 52 44 56 40 66 Z" {...p} />
          <path d="M58 38 C66 34 76 33 84 34" stroke={shine} strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    case 2:
      return (
        <g>
          <path d="M40 66 L42 36 L54 48 L58 20 L70 42 L80 14 L90 42 L102 20 L106 48 L118 36 L120 66 C104 52 56 52 40 66 Z" {...p} />
          <path d="M60 44 L62 32 M80 40 L80 26 M100 44 L98 32" stroke={shine} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case 3:
      return (
        <g>
          <path d="M40 70 C36 40 56 28 80 28 C104 28 124 40 120 70 C108 54 92 50 80 58 C68 50 52 54 40 70 Z" {...p} />
          <path d="M80 30 V56" stroke={dark} strokeWidth="2.5" />
        </g>
      );
    case 4:
      return (
        <g>
          <path d="M34 72 C20 60 26 38 42 36 C44 18 66 10 80 18 C94 10 116 18 118 36 C134 38 140 60 126 72 C118 58 104 52 80 52 C56 52 42 58 34 72 Z" {...p} />
          <circle cx="58" cy="30" r="3" fill={shine} />
          <circle cx="98" cy="28" r="3" fill={shine} />
          <circle cx="120" cy="50" r="2.5" fill={dark} />
          <circle cx="40" cy="52" r="2.5" fill={dark} />
        </g>
      );
    case 5:
      return (
        <g>
          <path d="M68 44 L64 6 L76 18 L80 0 L86 18 L98 8 L92 46 C84 42 76 42 68 44 Z" {...p} />
          <path d="M78 36 L80 12" stroke={shine} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case 6:
      return (
        <g>
          <circle cx="80" cy="20" r="14" {...p} />
          <path d="M70 16 C74 12 80 11 86 14" stroke={shine} strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M40 64 C42 36 60 30 80 30 C100 30 118 36 120 64 C108 50 96 46 80 46 C64 46 52 50 40 64 Z" {...p} />
        </g>
      );
    case 7:
      return (
        <g>
          {[
            [46, 56, 13],
            [58, 40, 13],
            [74, 32, 14],
            [90, 32, 14],
            [104, 40, 13],
            [114, 56, 13],
          ].map(([x, y, r]) => (
            <circle key={x} cx={x} cy={y} r={r} {...p} />
          ))}
          <path d="M60 36 C64 32 68 32 72 34 M86 28 C90 26 94 27 96 30" stroke={shine} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      );
    case 8:
      return (
        <g>
          <path d="M38 88 C30 74 34 58 44 54 C50 62 50 74 46 88 Z" {...p} />
          <path d="M122 88 C130 74 126 58 116 54 C110 62 110 74 114 88 Z" {...p} />
          <path d="M72 38 C70 28 76 22 80 20 M80 38 C82 28 90 24 94 24 M86 38 C88 32 94 30 98 32" stroke={INK} strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <path d="M72 38 C70 28 76 22 80 20 M80 38 C82 28 90 24 94 24 M86 38 C88 32 94 30 98 32" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      );
    default:
      return null;
  }
};

// ---------- eyes ----------
const Eyes = ({ style, skin }: { style: number; skin: string }) => {
  const white = { fill: "#fff", ...LINE };
  const pupil = (x: number, y: number, r = 4.5) => (
    <g key={`${x}-${y}`}>
      <circle cx={x} cy={y} r={r} fill={INK} />
      <circle cx={x + r * 0.35} cy={y - r * 0.4} r={r * 0.33} fill="#fff" />
    </g>
  );
  switch (style) {
    case 1:
      return (
        <g>
          <circle cx="64" cy="68" r="12" {...white} />
          <circle cx="96" cy="70" r="14" {...white} />
          {pupil(60, 64, 4)}
          {pupil(102, 76, 4.5)}
        </g>
      );
    case 2:
      return (
        <g>
          <circle cx="66" cy="72" r="8" {...white} />
          <circle cx="94" cy="72" r="8" {...white} />
          {pupil(66, 75, 3.5)}
          {pupil(94, 75, 3.5)}
          <path d="M57 72 A9 9 0 0 1 75 72 Z" fill={skin} {...LINE} />
          <path d="M85 72 A9 9 0 0 1 103 72 Z" fill={skin} {...LINE} />
          <path d="M60 80 L57 84 M72 80 L75 84 M88 80 L85 84 M100 80 L103 84" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 3:
      return (
        <g>
          <circle cx="66" cy="72" r="8" {...white} />
          <circle cx="94" cy="72" r="8" {...white} />
          {pupil(67, 73, 3)}
          {pupil(93, 73, 3)}
          <path d="M66 72 L60 70 M94 72 L100 70" stroke="#ff4d6d" strokeWidth="1.2" />
          <path d="M52 58 L76 66" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <path d="M108 58 L84 66" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        </g>
      );
    case 4:
      return (
        <g>
          <path d="M48 64 H112 V68 H48 Z" fill={INK} />
          <path d="M50 64 H76 C76 76 72 82 62 82 C52 82 50 74 50 64 Z" fill="#14101a" {...LINE} />
          <path d="M84 64 H110 C110 74 108 82 98 82 C88 82 84 76 84 64 Z" fill="#14101a" {...LINE} />
          <path d="M55 69 L64 69 M89 69 L98 69" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
        </g>
      );
    case 5:
      return (
        <g fill="#ffd23f" {...LINE} strokeWidth={2.2}>
          <path d="M66 58 L70 67 L80 68 L72.5 74.5 L75 84 L66 79 L57 84 L59.5 74.5 L52 68 L62 67 Z" />
          <path d="M94 58 L98 67 L108 68 L100.5 74.5 L103 84 L94 79 L85 84 L87.5 74.5 L80 68 L90 67 Z" />
        </g>
      );
    case 6:
      return (
        <g>
          <circle cx="66" cy="71" r="9" {...white} />
          <circle cx="94" cy="71" r="9" {...white} />
          {pupil(71, 73, 4)}
          {pupil(89, 73, 4)}
        </g>
      );
    case 7:
      return (
        <g>
          <circle cx="80" cy="68" r="16" {...white} />
          <circle cx="80" cy="69" r="8" fill="#5fd68f" stroke={INK} strokeWidth="2" />
          {pupil(80, 69, 4)}
          <path d="M62 50 C72 44 88 44 98 50" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      );
    default:
      return (
        <g>
          {pupil(66, 71, 5)}
          {pupil(94, 71, 5)}
        </g>
      );
  }
};

// ---------- noses ----------
const Nose = ({ style, skin }: { style: number; skin: string }) => {
  const s = { fill: tint(skin, -0.12), ...LINE };
  switch (style) {
    case 1:
      return (
        <g>
          <path d="M70 86 C66 76 74 72 80 76 C88 70 96 78 90 88 C88 96 72 96 70 86 Z" {...s} />
          <path d="M76 90 Q78 92 80 90 M84 90 Q86 92 88 90" stroke={INK} strokeWidth="2" fill="none" />
        </g>
      );
    case 2:
      return (
        <g>
          <ellipse cx="80" cy="87" rx="11" ry="8" fill="#ff9fb0" {...LINE} />
          <ellipse cx="76" cy="87" rx="2.2" ry="3.2" fill={INK} />
          <ellipse cx="84" cy="87" rx="2.2" ry="3.2" fill={INK} />
        </g>
      );
    case 3:
      return <path d="M77 74 C88 84 104 92 108 98 C106 102 94 100 78 94 Z" {...s} />;
    case 4:
      return (
        <g>
          <circle cx="80" cy="87" r="9" fill="#ff3048" {...LINE} />
          <circle cx="77" cy="84" r="2.6" fill="#fff" opacity="0.8" />
        </g>
      );
    case 5:
      return <path d="M78 72 C90 76 98 88 92 98 C88 102 84 98 86 94 C88 90 84 84 76 82 Z" {...s} />;
    default:
      return (
        <g>
          <circle cx="80" cy="86" r="5" fill={tint(skin, -0.15)} {...LINE} strokeWidth={2.4} />
          <circle cx="78.5" cy="84.5" r="1.3" fill="#fff" opacity="0.7" />
        </g>
      );
  }
};

// ---------- mouths: closed, each keeps its style; open, it follows the voice ----------
const Mouth = ({ style, open, skin }: { style: number; open: number; skin: string }) => {
  const talking = open > 0.06;
  const moustache = style === 3 && (
    <path d="M58 98 C62 90 74 90 80 95 C86 90 98 90 102 98 C96 100 88 98 80 99 C72 98 64 100 58 98 Z" fill="#3a2516" {...LINE} strokeWidth={2.4} />
  );
  if (talking) {
    const rx = 9 + open * 7;
    const ry = 3 + open * 12;
    const cy = 106 + open * 2;
    return (
      <g>
        <ellipse cx="80" cy={cy} rx={rx} ry={ry} fill="#5a1626" stroke={style === 4 ? "#e0245e" : INK} strokeWidth={style === 4 ? 4.5 : 3} />
        <ellipse cx="80" cy={cy + ry * 0.5} rx={rx * 0.55} ry={ry * 0.35} fill="#ff7a8a" />
        {style === 2 && <rect x={70} y={cy - ry + 1} width={20} height={5} rx="1.5" fill="#fff" stroke={INK} strokeWidth="1.5" />}
        {style === 5 && <rect x={73} y={cy - ry + 1} width={14} height={8} rx="1.5" fill="#fff" stroke={INK} strokeWidth="1.5" />}
        {style === 6 && <rect x="82" y={cy - ry + 1} width="6" height="7" rx="1.5" fill="#fff6d6" stroke={INK} strokeWidth="1.5" />}
        {moustache}
      </g>
    );
  }
  switch (style) {
    case 1:
      return <path d="M70 106 H90" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />;
    case 2:
      return (
        <g>
          <path d="M62 100 C66 118 94 118 98 100 Z" fill="#5a1626" {...LINE} />
          <path d="M64 101 H96 V106 C88 108 72 108 64 106 Z" fill="#fff" stroke={INK} strokeWidth="1.5" />
        </g>
      );
    case 3:
      return (
        <g>
          <path d="M70 106 C74 110 86 110 90 106" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
          {moustache}
        </g>
      );
    case 4:
      return (
        <g>
          <path d="M68 104 C72 98 78 100 80 102 C82 100 88 98 92 104 C88 112 72 112 68 104 Z" fill="#e0245e" {...LINE} strokeWidth={2.4} />
          <path d="M72 103 C76 102 78 103 80 104" stroke="#ff8fb0" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
      );
    case 5:
      return (
        <g>
          <path d="M66 102 C70 108 90 108 94 102" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M74 105 H86 V114 C86 116 74 116 74 114 Z" fill="#fff" {...LINE} strokeWidth={2.2} />
          <path d="M80 105 V115" stroke={INK} strokeWidth="1.6" />
        </g>
      );
    case 6:
      return (
        <g>
          <path d="M64 102 C70 112 90 112 96 102" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M83 107 H89 V113 C89 115 83 115 83 113 Z" fill="#fff6d6" {...LINE} strokeWidth={2} />
        </g>
      );
    default:
      return (
        <g>
          <path d="M66 102 C72 112 88 112 94 102" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M64 100 L67 104 M96 100 L93 104" stroke={tint(skin, -0.35)} strokeWidth="2" strokeLinecap="round" />
        </g>
      );
  }
};

// ---------- hats (drawn for a round head too) ----------
const Hat = ({ style }: { style: number }) => {
  switch (style) {
    case 1:
      return (
        <g {...LINE}>
          <path d="M100 50 C118 46 136 50 138 56 C124 62 108 60 98 56 Z" fill="#b8202e" />
          <path d="M42 54 C42 28 58 18 80 18 C102 18 118 28 118 54 Z" fill="#e63946" />
          <path d="M80 18 V54" stroke="#b8202e" strokeWidth="2.5" />
          <circle cx="80" cy="18" r="4" fill="#b8202e" />
          <path d="M54 30 C60 24 68 22 74 22" stroke="#ff8a94" strokeWidth="3" fill="none" />
        </g>
      );
    case 2:
      return (
        <g {...LINE}>
          <path d="M56 0 H104 V42 H56 Z" fill="#1c1c22" />
          <path d="M56 28 H104 V38 H56 Z" fill="#e63946" />
          <path d="M36 42 C60 36 100 36 124 42 C124 50 36 50 36 42 Z" fill="#1c1c22" />
          <path d="M62 6 V24" stroke="#4a4a58" strokeWidth="3" />
        </g>
      );
    case 3:
      return (
        <g {...LINE}>
          <path d="M42 56 C40 24 58 14 80 14 C102 14 120 24 118 56 Z" fill="#4361ee" />
          <path d="M38 50 C64 44 96 44 122 50 V62 C96 56 64 56 38 62 Z" fill="#3a0ca3" />
          <path d="M60 22 C58 34 58 42 60 48 M80 16 V46 M100 22 C102 34 102 42 100 48" stroke="#3a0ca3" strokeWidth="2" fill="none" />
          <circle cx="80" cy="12" r="9" fill="#f4f4f4" />
        </g>
      );
    case 4:
      return (
        <g {...LINE}>
          <path d="M50 48 L54 16 L67 32 L80 8 L93 32 L106 16 L110 48 Z" fill="#ffd23f" />
          <path d="M50 40 H110" stroke="#c48a00" strokeWidth="2.5" />
          <circle cx="80" cy="30" r="4" fill="#e63946" stroke={INK} strokeWidth="2" />
          <circle cx="62" cy="38" r="3" fill="#4cc9f0" stroke={INK} strokeWidth="1.8" />
          <circle cx="98" cy="38" r="3" fill="#5fd68f" stroke={INK} strokeWidth="1.8" />
        </g>
      );
    case 5:
      return (
        <g {...LINE}>
          <path d="M38 74 C36 36 56 22 80 22 C104 22 124 36 122 74" stroke={INK} strokeWidth="9" fill="none" />
          <path d="M38 74 C36 36 56 22 80 22 C104 22 124 36 122 74" stroke="#4a4a58" strokeWidth="4" fill="none" />
          <rect x="26" y="62" width="18" height="30" rx="8" fill="#ff5fa2" />
          <rect x="116" y="62" width="18" height="30" rx="8" fill="#ff5fa2" />
          <path d="M31 68 V86 M129 68 V86" stroke="#ffb3d1" strokeWidth="2.5" />
        </g>
      );
    case 6:
      return (
        <g {...LINE}>
          <path d="M56 44 C54 26 62 14 70 18 C74 12 86 12 90 18 C98 14 106 26 104 44 Z" fill="#a0673c" />
          <path d="M56 36 H104 V44 H56 Z" fill="#5b3824" />
          <path d="M20 42 C40 56 120 56 140 42 C136 54 120 60 80 60 C40 60 24 54 20 42 Z" fill="#8d5a3b" />
        </g>
      );
    case 7:
      return (
        <g {...LINE}>
          <path d="M62 44 L80 0 L98 44 C88 48 72 48 62 44 Z" fill="#9b6bff" />
          <path d="M70 26 L76 30 M84 18 L88 22 M86 36 L92 34" stroke="#ffd23f" strokeWidth="3" />
          <circle cx="80" cy="0" r="6" fill="#ffd23f" />
        </g>
      );
    case 8:
      return (
        <g {...LINE}>
          <path d="M116 30 L150 22 C154 22 154 28 150 30 L118 40 Z" fill="#2b2d42" />
          <path d="M40 46 C40 30 58 22 80 22 C102 22 120 30 120 46 C120 52 40 52 40 46 Z" fill="#b7bcc8" />
          <path d="M44 40 C60 34 100 34 116 40" stroke="#8a90a0" strokeWidth="2.5" fill="none" />
          <path d="M56 30 C62 27 70 26 76 26" stroke="#fff" strokeWidth="3" fill="none" opacity="0.7" />
        </g>
      );
    default:
      return null;
  }
};

export const DubCharacter = ({ look, level = 0, className = "" }: { look: DubLook | undefined; level?: number; className?: string }) => {
  const uid = useId().replace(/\W/g, "");
  const shown = { head: 0, nose: 0, ...(look ?? { skin: 0, hair: 1, eyes: 0, mouth: 0, hat: 0, shirt: 0 }) };
  const head = HEADS[shown.head] ?? HEADS[0]!;
  const skin = SKINS[shown.skin] ?? SKINS[0]!;
  const shirt = SHIRTS[shown.shirt] ?? SHIRTS[0]!;
  const hairColor = HAIR_COLORS[(shown.hair * 3 + shown.skin) % HAIR_COLORS.length]!;
  const open = Math.max(0, Math.min(1, level));
  // Hair and hats are drawn for the round head: moved up or down and squeezed onto this one.
  const onTop = `translate(${80 * (1 - head.sx)} ${head.top - 36}) scale(${head.sx} 1)`;
  const [earL, earR, earY] = head.ears;
  const body = "M24 182 C24 148 46 134 80 134 C114 134 136 148 136 182 Z";
  return (
    <svg className={`dub-character ${className}`} viewBox="0 -4 160 186" aria-hidden="true" data-talking={open > 0.06}>
      <g style={{ transform: `translateY(${-open * 5}px) rotate(${open * 3}deg)`, transformOrigin: "80px 130px", transition: "transform 60ms linear" }}>
        <Shaded id={`${uid}-body`} d={body} fill={shirt}>
          <path d="M66 134 L80 152 L94 134 Z" fill={tint(shirt, -0.25)} />
        </Shaded>
        <path d="M66 134 L80 152 L94 134" fill="none" {...LINE} />
        <path d="M70 108 H90 V138 C86 142 74 142 70 138 Z" fill={tint(skin, -0.18)} {...LINE} />
        <g transform={onTop}>
          <Hair style={shown.hair} color={hairColor} back />
        </g>
        <circle cx={earL} cy={earY} r="9" fill={skin} {...LINE} />
        <circle cx={earR} cy={earY} r="9" fill={skin} {...LINE} />
        <path d={`M${earL - 2} ${earY - 3} q3 3 0 6 M${earR + 2} ${earY - 3} q-3 3 0 6`} stroke={tint(skin, -0.35)} strokeWidth="2" fill="none" />
        <Shaded id={`${uid}-head`} d={head.d} fill={skin}>
          <ellipse cx="60" cy="50" rx="11" ry="6" fill="#fff" opacity="0.3" transform="rotate(-25 60 50)" />
        </Shaded>
        <circle cx="56" cy="92" r="7" fill="#ff5f7a" opacity="0.32" />
        <circle cx="104" cy="92" r="7" fill="#ff5f7a" opacity="0.32" />
        <g transform={onTop}>
          <Hair style={shown.hair} color={hairColor} />
        </g>
        <Eyes style={shown.eyes} skin={skin} />
        <Mouth style={shown.mouth} open={open} skin={skin} />
        <Nose style={shown.nose} skin={skin} />
        <g transform={onTop}>
          <Hat style={shown.hat} />
        </g>
      </g>
    </svg>
  );
};
