import type { DubLook, DubLookPart } from "@livechatsbcb/protocol";

// Doublage: each player's little character, made of ready-made parts. Its mouth opens with the voice.

const SKINS = ["#f6d2b4", "#e7b088", "#c68a5b", "#8d5a3b", "#5b3824", "#9fe08a"];
const SHIRTS = ["#ff5fa2", "#4cc9f0", "#ffb547", "#9b6bff", "#8ee6b4", "#ff6b4a", "#f4f4f4", "#2b2d42"];
const HAIR_COLORS = ["#2b1d14", "#6b3e1f", "#e8c15a", "#d4462f", "#1c1c1c", "#ff5fa2", "#4cc9f0", "#f4f4f4"];

export const LOOK_NAMES: Record<DubLookPart, { label: string; names: string[] }> = {
  skin: { label: "Peau", names: ["Clair", "Doré", "Caramel", "Brun", "Ébène", "Alien"] },
  hair: { label: "Cheveux", names: ["Chauve", "Court", "Piques", "Longs", "Afro", "Crête", "Chignon", "Bouclés"] },
  eyes: { label: "Yeux", names: ["Points", "Grands", "Endormis", "Énervés", "Lunettes noires", "Étoiles"] },
  mouth: { label: "Bouche", names: ["Sourire", "Neutre", "Dents", "Moustache", "Rouge à lèvres"] },
  hat: { label: "Chapeau", names: ["Aucun", "Casquette", "Haut-de-forme", "Bonnet", "Couronne", "Casque audio", "Cowboy", "Cône de fête"] },
  shirt: { label: "Haut", names: ["Rose", "Bleu", "Orange", "Violet", "Vert", "Rouge", "Blanc", "Nuit"] },
};

const Hair = ({ style, color }: { style: number; color: string }) => {
  switch (style) {
    case 1:
      return <path d="M42 62 q2 -30 38 -32 q36 2 38 32 q-10 -14 -38 -14 q-28 0 -38 14 z" fill={color} />;
    case 2:
      return <path d="M40 64 l6 -26 l10 14 l8 -22 l10 18 l8 -22 l8 20 l10 -16 l6 24 l8 -2 q-6 -6 -12 -6 q-20 -10 -66 4 z" fill={color} />;
    case 3:
      return <path d="M38 66 q0 -38 42 -38 q42 0 42 38 l4 56 l-14 0 l-6 -52 q-26 -14 -52 0 l-6 52 l-14 0 z" fill={color} />;
    case 4:
      return (
        <g fill={color}>
          <circle cx="80" cy="42" r="30" />
          <circle cx="50" cy="54" r="20" />
          <circle cx="110" cy="54" r="20" />
        </g>
      );
    case 5:
      return <path d="M72 46 l4 -28 l4 6 l4 -8 l4 30 z" fill={color} />;
    case 6:
      return (
        <g fill={color}>
          <circle cx="80" cy="22" r="13" />
          <path d="M40 62 q4 -32 40 -32 q36 0 40 32 q-14 -12 -40 -12 q-26 0 -40 12 z" />
        </g>
      );
    case 7:
      return (
        <g fill={color}>
          {[46, 58, 70, 82, 94, 106].map((x) => (
            <circle key={x} cx={x + 4} cy={40 + ((x / 12) % 2) * 4} r="10" />
          ))}
        </g>
      );
    default:
      return null;
  }
};

const Eyes = ({ style }: { style: number }) => {
  switch (style) {
    case 1:
      return (
        <g>
          <circle cx="66" cy="70" r="9" fill="#fff" />
          <circle cx="94" cy="70" r="9" fill="#fff" />
          <circle cx="68" cy="72" r="4.5" fill="#1b1b1f" />
          <circle cx="92" cy="72" r="4.5" fill="#1b1b1f" />
        </g>
      );
    case 2:
      return (
        <g stroke="#1b1b1f" strokeWidth="3.5" strokeLinecap="round" fill="none">
          <path d="M58 72 q8 5 16 0" />
          <path d="M86 72 q8 5 16 0" />
        </g>
      );
    case 3:
      return (
        <g>
          <path d="M56 60 l18 6" stroke="#1b1b1f" strokeWidth="4" strokeLinecap="round" />
          <path d="M104 60 l-18 6" stroke="#1b1b1f" strokeWidth="4" strokeLinecap="round" />
          <circle cx="66" cy="72" r="4" fill="#1b1b1f" />
          <circle cx="94" cy="72" r="4" fill="#1b1b1f" />
        </g>
      );
    case 4:
      return (
        <g fill="#111">
          <rect x="52" y="63" width="24" height="14" rx="5" />
          <rect x="84" y="63" width="24" height="14" rx="5" />
          <rect x="74" y="67" width="12" height="3" />
          <rect x="56" y="66" width="8" height="3" rx="1.5" fill="#fff" opacity="0.6" />
        </g>
      );
    case 5:
      return (
        <g fill="#ffd23f" stroke="#c48a00" strokeWidth="1">
          <path d="M66 61 l3 7 l7 1 l-5 5 l1.5 7 l-6.5 -3.5 l-6.5 3.5 l1.5 -7 l-5 -5 l7 -1 z" />
          <path d="M94 61 l3 7 l7 1 l-5 5 l1.5 7 l-6.5 -3.5 l-6.5 3.5 l1.5 -7 l-5 -5 l7 -1 z" />
        </g>
      );
    default:
      return (
        <g fill="#1b1b1f">
          <circle cx="66" cy="71" r="4.5" />
          <circle cx="94" cy="71" r="4.5" />
        </g>
      );
  }
};

// Closed, the mouth keeps its style. Open, it follows the voice.
const Mouth = ({ style, open }: { style: number; open: number }) => {
  const lips = style === 4 ? "#d81b60" : "#7a2430";
  const talking = open > 0.06;
  return (
    <g>
      {style === 3 && <path d="M60 92 q10 -8 20 -2 q10 -6 20 2 q-10 6 -20 0 q-10 6 -20 0 z" fill="#2b1d14" />}
      {talking ? (
        <g>
          <ellipse cx="80" cy="100" rx={9 + open * 6} ry={2 + open * 12} fill={lips} />
          <ellipse cx="80" cy={101 + open * 6} rx={5 + open * 3} ry={1 + open * 4} fill="#ff7a8a" />
          {style === 2 && <rect x={72} y={100 - 2 - open * 12} width="16" height="5" rx="1" fill="#fff" />}
        </g>
      ) : style === 1 ? (
        <path d="M70 100 h20" stroke={lips} strokeWidth="4" strokeLinecap="round" />
      ) : style === 2 ? (
        <g>
          <path d="M66 96 q14 14 28 0 z" fill={lips} />
          <rect x="70" y="96" width="20" height="4" fill="#fff" />
        </g>
      ) : (
        <path d="M68 97 q12 10 24 0" stroke={lips} strokeWidth="4" strokeLinecap="round" fill="none" />
      )}
    </g>
  );
};

const Hat = ({ style }: { style: number }) => {
  switch (style) {
    case 1:
      return (
        <g fill="#e63946">
          <path d="M44 50 q4 -30 36 -30 q32 0 36 30 z" />
          <path d="M100 48 q26 -2 30 6 q-14 4 -34 2 z" />
          <circle cx="80" cy="20" r="4" />
        </g>
      );
    case 2:
      return (
        <g fill="#1c1c22">
          <rect x="54" y="0" width="52" height="40" rx="4" />
          <rect x="40" y="38" width="80" height="9" rx="4" />
          <rect x="54" y="28" width="52" height="8" fill="#e63946" />
        </g>
      );
    case 3:
      return (
        <g>
          <path d="M42 52 q2 -36 38 -36 q36 0 38 36 z" fill="#4361ee" />
          <rect x="40" y="46" width="80" height="12" rx="6" fill="#3a0ca3" />
          <circle cx="80" cy="14" r="8" fill="#f4f4f4" />
        </g>
      );
    case 4:
      return <path d="M50 44 l6 -26 l12 14 l12 -20 l12 20 l12 -14 l6 26 z" fill="#ffd23f" stroke="#c48a00" strokeWidth="2" />;
    case 5:
      return (
        <g>
          <path d="M40 72 q0 -50 40 -50 q40 0 40 50" stroke="#2b2d42" strokeWidth="7" fill="none" />
          <rect x="30" y="60" width="16" height="26" rx="7" fill="#ff5fa2" />
          <rect x="114" y="60" width="16" height="26" rx="7" fill="#ff5fa2" />
        </g>
      );
    case 6:
      return (
        <g fill="#8d5a3b">
          <path d="M56 42 q2 -26 24 -26 q22 0 24 26 z" />
          <path d="M24 44 q56 -12 112 0 q-8 10 -56 8 q-48 2 -56 -8 z" />
        </g>
      );
    case 7:
      return (
        <g>
          <path d="M62 40 l18 -40 l18 40 z" fill="#9b6bff" />
          <circle cx="80" cy="2" r="5" fill="#ffd23f" />
          <circle cx="74" cy="26" r="3" fill="#ffd23f" />
          <circle cx="86" cy="16" r="3" fill="#8ee6b4" />
        </g>
      );
    default:
      return null;
  }
};

export const DubCharacter = ({ look, level = 0, className = "" }: { look: DubLook | undefined; level?: number; className?: string }) => {
  const shown = look ?? { skin: 0, hair: 1, eyes: 0, mouth: 0, hat: 0, shirt: 0 };
  const skin = SKINS[shown.skin] ?? SKINS[0]!;
  const shirt = SHIRTS[shown.shirt] ?? SHIRTS[0]!;
  const hairColor = HAIR_COLORS[(shown.hair + shown.skin) % HAIR_COLORS.length]!;
  const open = Math.max(0, Math.min(1, level));
  return (
    <svg className={`dub-character ${className}`} viewBox="0 0 160 180" aria-hidden="true" data-talking={open > 0.06}>
      <g style={{ transform: `translateY(${-open * 5}px) rotate(${open * 3}deg)`, transformOrigin: "80px 120px", transition: "transform 60ms linear" }}>
        <path d="M30 180 q0 -50 50 -50 q50 0 50 50 z" fill={shirt} />
        <path d="M66 132 l14 14 l14 -14" fill="none" stroke="rgb(0 0 0 / 18%)" strokeWidth="4" />
        <rect x="70" y="112" width="20" height="22" rx="8" fill={skin} />
        {shown.hair === 3 && <Hair style={3} color={hairColor} />}
        <circle cx="80" cy="78" r="42" fill={skin} />
        <circle cx="38" cy="80" r="8" fill={skin} />
        <circle cx="122" cy="80" r="8" fill={skin} />
        <circle cx="58" cy="90" r="6" fill="#ff7a8a" opacity="0.35" />
        <circle cx="102" cy="90" r="6" fill="#ff7a8a" opacity="0.35" />
        {shown.hair !== 3 && <Hair style={shown.hair} color={hairColor} />}
        <Eyes style={shown.eyes} />
        <Mouth style={shown.mouth} open={open} />
        <Hat style={shown.hat} />
      </g>
    </svg>
  );
};
