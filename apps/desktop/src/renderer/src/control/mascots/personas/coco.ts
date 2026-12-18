import type { Persona } from '../persona';
// Coco : la mascotte du Doublage (LiveChatSBCB).
// Un perroquet doubleur, casque de studio sur la tête, perché sur un tabouret dans une cabine
// d'enregistrement : mousse acoustique, voyant REC, vitre de la régie, micro et filtre anti-pop,
// pupitre avec le texte, et la bande rythmo qui défile en bas.

const DEFS = `<defs>
<pattern id="coco-foam" width="40" height="40" patternUnits="userSpaceOnUse">
  <rect width="40" height="40" fill="#2a1f3d"/>
  <path d="M0 0H40L20 20Z" fill="#35284d"/><path d="M0 0V40L20 20Z" fill="#30244a"/>
  <path d="M40 0V40L20 20Z" fill="#21182f"/><path d="M0 40H40L20 20Z" fill="#1b1327"/>
</pattern>
<radialGradient id="coco-spot" cx="330" cy="170" r="230" gradientUnits="userSpaceOnUse">
  <stop offset="0" stop-color="#ffcf7a" stop-opacity=".34"/><stop offset=".55" stop-color="#ff9f5a" stop-opacity=".08"/><stop offset="1" stop-color="#ff9f5a" stop-opacity="0"/>
</radialGradient>
<linearGradient id="coco-body" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#4fe07f"/><stop offset=".6" stop-color="#25b45a"/><stop offset="1" stop-color="#178a44"/>
</linearGradient>
<radialGradient id="coco-headg" cx=".42" cy=".35" r=".7">
  <stop offset="0" stop-color="#7ef09a"/><stop offset=".7" stop-color="#2cc062"/><stop offset="1" stop-color="#1c9a4c"/>
</radialGradient>
<linearGradient id="coco-beak" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#ffd36b"/><stop offset=".6" stop-color="#ffab1f"/><stop offset="1" stop-color="#e07a00"/>
</linearGradient>
<linearGradient id="coco-wood" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#7a4a28"/><stop offset="1" stop-color="#4a2a14"/>
</linearGradient>
<linearGradient id="coco-glass" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#16283a"/><stop offset="1" stop-color="#0a121c"/>
</linearGradient>
<linearGradient id="coco-metal" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#5d6472"/><stop offset=".45" stop-color="#d6dbe4"/><stop offset="1" stop-color="#4a505c"/>
</linearGradient>
<pattern id="coco-mesh" width="5" height="5" patternUnits="userSpaceOnUse">
  <path d="M0 0L5 5M5 0L0 5" stroke="#9aa3b5" stroke-width=".5" opacity=".55"/>
</pattern>
<clipPath id="coco-rythmo-clip"><rect x="0" y="352" width="640" height="34"/></clipPath>
</defs>`;

// The booth: foam everywhere, a warm spot on the performer, the floor.
const CABINE = `<g data-el="cabine" data-nom="Cabine">
<rect width="640" height="330" fill="url(#coco-foam)"/>
<rect width="640" height="330" fill="url(#coco-spot)"/>
<rect y="318" width="640" height="10" fill="#140e1d"/>
<rect y="328" width="640" height="72" fill="url(#coco-wood)"/>
<path d="M0 346H640M0 368H640M0 390H640" stroke="#2c180a" stroke-width="2" opacity=".6"/>
<path d="M90 328V346M250 346V368M430 328V346M560 346V368M160 368V390M480 368V390" stroke="#2c180a" stroke-width="2" opacity=".6"/>
</g>`;

const REC = `<g data-el="rec" data-nom="Voyant REC">
<rect x="34" y="28" width="138" height="38" rx="9" fill="#170b10" stroke="#5c1b26" stroke-width="3"/>
<circle class="c-rec" cx="56" cy="47" r="8" fill="#ff3048"/>
<text x="72" y="55" font-family="'Archivo Black', sans-serif" font-size="19" fill="#ff5466" class="c-rec-text">REC</text>
<text x="118" y="54" font-family="'Courier Prime', monospace" font-size="11" fill="#ff8a96" opacity=".8">ON AIR</text>
</g>`;

// The control room window, with its desk, its meters and its lights.
const REGIE = `<g data-el="regie" data-nom="Vitre de la régie">
<rect x="440" y="34" width="172" height="124" rx="10" fill="#3a2c52"/>
<rect x="448" y="42" width="156" height="108" rx="6" fill="url(#coco-glass)"/>
<circle cx="500" cy="96" r="16" fill="#0e1a26"/><path d="M478 136Q500 104 522 136Z" fill="#0e1a26"/>
<rect x="456" y="118" width="140" height="28" rx="3" fill="#1d2b3a"/>
<g class="c-vu"><rect x="540" y="58" width="8" height="40" fill="#3ee27e"/></g>
<g class="c-vu is-late"><rect x="552" y="58" width="8" height="40" fill="#3ee27e"/></g>
<g class="c-vu is-later"><rect x="564" y="58" width="8" height="40" fill="#ffd451"/></g>
<rect x="538" y="56" width="38" height="44" rx="2" fill="none" stroke="#2c3e52" stroke-width="2"/>
<circle class="c-led" cx="466" cy="128" r="2.6" fill="#3ee27e"/><circle class="c-led is-late" cx="476" cy="128" r="2.6" fill="#ffd451"/>
<circle class="c-led is-later" cx="486" cy="128" r="2.6" fill="#ff5466"/><circle class="c-led" cx="566" cy="128" r="2.6" fill="#4cc9f0"/>
<path d="M504 124V142M516 124V142M528 124V142M540 124V142M552 124V142" stroke="#6b7d92" stroke-width="3" stroke-linecap="round"/>
<path d="M452 46L520 46L456 140Z" fill="#fff" opacity=".05"/>
</g>`;

// The microphone on its stand, and the pop filter in front of the beak.
const MICRO = `<g data-el="micro" data-nom="Micro et filtre">
<path d="M170 396L186 384L202 396" stroke="#3a3f4a" stroke-width="5" fill="none" stroke-linecap="round"/>
<rect x="183" y="214" width="6" height="172" rx="3" fill="#4a505c"/>
<path d="M186 218L214 196" stroke="#4a505c" stroke-width="6" stroke-linecap="round"/>
<g transform="rotate(-50 222 186)">
  <rect x="211" y="160" width="22" height="46" rx="11" fill="url(#coco-metal)"/>
  <rect x="211" y="160" width="22" height="24" rx="11" fill="url(#coco-mesh)"/>
  <rect x="209" y="182" width="26" height="5" rx="2" fill="#2b2f37"/>
</g>
<path d="M226 200Q236 198 240 192" stroke="#2b2f37" stroke-width="3" fill="none"/>
<circle cx="252" cy="182" r="19" fill="#151820" opacity=".3"/>
<circle cx="252" cy="182" r="19" fill="url(#coco-mesh)"/>
<circle cx="252" cy="182" r="19" fill="none" stroke="#2b2f37" stroke-width="4"/>
</g>`;

// The music stand with the script of the scene.
const PUPITRE = `<g data-el="pupitre" data-nom="Pupitre et texte">
<path d="M462 396L476 382L490 396" stroke="#3a3f4a" stroke-width="5" fill="none" stroke-linecap="round"/>
<rect x="473" y="262" width="6" height="124" rx="3" fill="#4a505c"/>
<path d="M418 210L530 200L536 266L424 274Z" fill="#23262e"/>
<g class="c-page">
  <path d="M428 206L522 198L526 258L432 265Z" fill="#f6f1e4"/>
  <text x="440" y="219" font-family="'Courier Prime', monospace" font-size="9" fill="#1d2a44" transform="rotate(-4 440 219)">SCÈNE 12 — PRISE 3</text>
  <path d="M440 232L506 226M441 242L512 236M442 252L494 248" stroke="#8a93a8" stroke-width="2.4" stroke-linecap="round" transform="rotate(-1 470 240)"/>
  <path d="M500 238L514 236" stroke="#ff5466" stroke-width="3" stroke-linecap="round"/>
</g>
</g>`;

const TABOURET = `<g data-el="tabouret" data-nom="Tabouret">
<path d="M298 326L280 396M362 326L380 396M330 330V396" stroke="#2c180a" stroke-width="7" stroke-linecap="round"/>
<path d="M290 368H370" stroke="#2c180a" stroke-width="5"/>
<ellipse cx="330" cy="324" rx="64" ry="11" fill="#7a4a28"/>
<ellipse cx="330" cy="321" rx="64" ry="9" fill="#9a6236"/>
</g>`;

// The parrot itself.
const QUEUE = `<g data-el="queue" data-nom="Queue"><g class="c-tail">
<path d="M318 300Q300 350 292 384Q306 380 318 352Q322 330 330 306Z" fill="#e8384f"/>
<path d="M330 304Q330 352 334 392Q346 384 344 350Q342 326 340 304Z" fill="#2f7bff"/>
<path d="M340 300Q362 346 372 380Q358 378 348 350Q342 330 336 306Z" fill="#ffd23f"/>
</g></g>`;

const AILE_G = `<g data-el="aile-g" data-nom="Aile gauche"><g class="c-wing-l">
<path d="M286 206Q258 232 262 280Q266 306 282 318Q292 298 296 270Q300 236 296 208Z" fill="#1fa653"/>
<path d="M266 268Q264 296 282 318Q288 302 292 284Q280 286 266 268Z" fill="#2f7bff"/>
<path d="M262 252Q262 262 266 270Q280 284 292 282L294 262Q278 266 262 252Z" fill="#ffd23f"/>
<path d="M278 296L288 312M272 286L284 304" stroke="#1d4fb8" stroke-width="2" stroke-linecap="round"/>
</g></g>`;

const AILE_D = `<g data-el="aile-d" data-nom="Aile droite"><g class="c-wing-r">
<path d="M374 206Q402 232 398 280Q394 306 378 318Q368 298 364 270Q360 236 364 208Z" fill="#1fa653"/>
<path d="M394 268Q396 296 378 318Q372 302 368 284Q380 286 394 268Z" fill="#2f7bff"/>
<path d="M398 252Q398 262 394 270Q380 284 368 282L366 262Q382 266 398 252Z" fill="#ffd23f"/>
<path d="M382 296L372 312M388 286L376 304" stroke="#1d4fb8" stroke-width="2" stroke-linecap="round"/>
</g></g>`;

const CORPS = `<g data-el="corps" data-nom="Corps"><g class="c-puff">
<path d="M330 172C382 176 400 230 394 270C388 308 362 324 330 324C298 324 272 308 266 270C260 230 278 176 330 172Z" fill="url(#coco-body)"/>
<ellipse cx="330" cy="268" rx="40" ry="50" fill="#c6f27a" opacity=".92"/>
<path d="M304 246q6 6 12 0q6 6 12 0q6 6 12 0q6 6 12 0M300 266q6 6 12 0q6 6 12 0q6 6 12 0q6 6 12 0q6 6 12 0M304 286q6 6 12 0q6 6 12 0q6 6 12 0q6 6 12 0" stroke="#8fd457" stroke-width="2" fill="none" opacity=".8"/>
<path d="M314 322q-4 6 -10 6M322 322q-2 6 -6 8M346 322q4 6 10 6M338 322q2 6 6 8" stroke="#7d8494" stroke-width="4" stroke-linecap="round" fill="none"/>
</g></g>`;

const NOEUD = `<g data-el="noeud" data-nom="Nœud papillon"><g data-var="noeud" data-variante="noeud">
<path d="M330 196L306 184Q302 196 306 208Z" fill="#e8384f"/><path d="M330 196L354 184Q358 196 354 208Z" fill="#e8384f"/>
<circle cx="330" cy="196" r="6" fill="#b81f37"/>
<path d="M310 190L318 200M350 190L342 200" stroke="#ff7a8a" stroke-width="2" opacity=".7"/>
</g><g data-var="noeud" data-variante="rien"></g></g>`;

const CRETE = `<g data-el="crete" data-nom="Crête"><g class="c-crest">
<path class="c-f1" d="M318 84Q296 50 300 28Q316 46 326 80Z" fill="#e8384f"/>
<path class="c-f2" d="M326 80Q326 40 340 20Q346 50 336 82Z" fill="#ff8a1f"/>
<path class="c-f3" d="M336 82Q350 50 372 40Q364 66 344 88Z" fill="#ffd23f"/>
</g></g>`;

const TETE = `<g data-el="tete" data-nom="Tête">
<circle cx="330" cy="136" r="58" fill="url(#coco-headg)"/>
<ellipse cx="330" cy="168" rx="34" ry="18" fill="#ffd23f" opacity=".55"/>
<ellipse cx="306" cy="128" rx="20" ry="22" fill="#fff6ea"/>
<ellipse cx="354" cy="128" rx="20" ry="22" fill="#fff6ea"/>
<path d="M296 112q4 -3 8 0M302 106q4 -3 8 0M346 106q4 -3 8 0M352 112q4 -3 8 0" stroke="#d9cdb8" stroke-width="1.6" fill="none"/>
<circle cx="292" cy="152" r="7" fill="#ff7a8a" opacity=".4"/><circle cx="368" cy="152" r="7" fill="#ff7a8a" opacity=".4"/>
</g>`;

const YEUX = `<g data-el="yeux" data-nom="Yeux">
<g class="c-eyes-open">
  <circle cx="306" cy="128" r="13" fill="#fff"/><circle cx="354" cy="128" r="13" fill="#fff"/>
  <g class="c-pupils">
    <circle cx="307" cy="129" r="7.5" fill="#1b1b1f"/><circle cx="353" cy="129" r="7.5" fill="#1b1b1f"/>
    <circle cx="310" cy="125" r="2.6" fill="#fff"/><circle cx="356" cy="125" r="2.6" fill="#fff"/>
  </g>
  <g class="c-lids">
    <path d="M292 128A14 14 0 0 1 320 128Z" fill="#2cc062"/><path d="M340 128A14 14 0 0 1 368 128Z" fill="#2cc062"/>
  </g>
</g>
<g class="c-eyes-happy">
  <path d="M296 132Q306 116 316 132M344 132Q354 116 364 132" stroke="#1b1b1f" stroke-width="4.5" stroke-linecap="round" fill="none"/>
</g>
<g class="c-brows">
  <path class="c-brow-l" d="M294 106L318 112" stroke="#155f33" stroke-width="5" stroke-linecap="round"/>
  <path class="c-brow-r" d="M366 106L342 112" stroke="#155f33" stroke-width="5" stroke-linecap="round"/>
</g>
</g>`;

const BEC = `<g data-el="bec" data-nom="Bec">
<g class="c-beak-low">
  <path d="M316 152Q330 146 344 152Q342 174 330 180Q318 174 316 152Z" fill="#3a2a2a"/>
  <ellipse cx="330" cy="166" rx="7" ry="5" fill="#ff7a8a"/>
</g>
<path d="M312 140Q330 124 348 140Q352 160 336 178Q333 168 326 160Q314 152 312 140Z" fill="url(#coco-beak)"/>
<path d="M318 140Q330 132 342 140" stroke="#fff3c2" stroke-width="2.4" fill="none" opacity=".8"/>
<circle cx="324" cy="142" r="1.8" fill="#8a4a00"/><circle cx="336" cy="142" r="1.8" fill="#8a4a00"/>
</g>`;

const CASQUE = `<g data-el="casque" data-nom="Casque de studio">
<g data-var="casque" data-variante="studio">
  <path d="M272 138A58 58 0 0 1 388 138" stroke="#1d1f26" stroke-width="11" fill="none" stroke-linecap="round"/>
  <path d="M276 130A54 54 0 0 1 384 130" stroke="#3a3f4a" stroke-width="3" fill="none"/>
  <rect x="258" y="116" width="24" height="50" rx="11" fill="#e8384f" stroke="#1d1f26" stroke-width="4"/>
  <rect x="378" y="116" width="24" height="50" rx="11" fill="#e8384f" stroke="#1d1f26" stroke-width="4"/>
  <path d="M264 126V156M396 126V156" stroke="#ff8a96" stroke-width="3" stroke-linecap="round" opacity=".7"/>
  <path d="M270 166Q262 210 286 236" stroke="#1d1f26" stroke-width="3" fill="none"/>
</g>
<g data-var="casque" data-variante="rien"></g>
</g>`;

// The dubbing strip: the words go by, and are said when they reach the red line.
const RYTHMO_TEXT = 'Coco veut un doublage !   Répète après moi…   Bonjouuur !   Moteur… action !   Prise 3 !   ';
const RYTHMO = `<g data-el="rythmo" data-nom="Bande rythmo">
<rect x="0" y="348" width="640" height="42" fill="#0d0a14"/>
<rect x="0" y="352" width="640" height="34" fill="#f4efe2"/>
<g clip-path="url(#coco-rythmo-clip)"><g class="c-rythmo">
  <text x="10" y="377" font-family="'Permanent Marker', cursive" font-size="20" fill="#2a2f7a">${RYTHMO_TEXT}${RYTHMO_TEXT}</text>
  <path d="M120 356v26M380 356v26M720 356v26M980 356v26" stroke="#c9bfa6" stroke-width="2"/>
</g></g>
<rect class="c-sync" x="198" y="348" width="4" height="42" fill="#ff3048"/>
</g>`;

const PERROQUET =
  `<g class="c-jump"><g class="c-bob">` +
  QUEUE + AILE_G + AILE_D + CORPS + NOEUD +
  `<g class="c-head">` + CRETE + TETE + YEUX + BEC + CASQUE + `</g>` +
  `</g></g>`;

const CSS = `
.p-coco .c-bob, .p-coco .c-head, .p-coco .c-jump, .p-coco .c-crest, .p-coco .c-crest path, .p-coco .c-wing-l, .p-coco .c-wing-r,
.p-coco .c-tail, .p-coco .c-puff, .p-coco .c-lids, .p-coco .c-beak-low, .p-coco .c-pupils, .p-coco .c-vu, .p-coco .c-brows path { transform-box: fill-box; }
.p-coco .c-bob { transform-origin: 50% 100%; animation: coco-bob 2.6s ease-in-out infinite; }
@keyframes coco-bob { 50% { translate: 0 -3px; } }
.p-coco .c-head { transform-origin: 50% 85%; animation: coco-tilt 6s ease-in-out infinite; transition: translate .35s cubic-bezier(.2,0,0,1); }
@keyframes coco-tilt { 0%, 55%, 100% { rotate: 0deg; } 64% { rotate: -9deg; } 80% { rotate: 6deg; } }
.p-coco .c-crest { transform-origin: 50% 100%; animation: coco-crest 3.2s ease-in-out infinite; }
@keyframes coco-crest { 50% { rotate: 5deg; } }
.p-coco .c-crest path { transform-origin: 50% 100%; transition: rotate .3s cubic-bezier(.175,.885,.32,1.275), scale .3s; }
.p-coco .c-tail { transform-origin: 50% 0%; animation: coco-tail 3.4s ease-in-out infinite; }
@keyframes coco-tail { 50% { rotate: 4deg; } }
.p-coco .c-wing-l { transform-origin: 70% 6%; transition: rotate .35s cubic-bezier(.175,.885,.32,1.275); }
.p-coco .c-wing-r { transform-origin: 30% 6%; transition: rotate .35s cubic-bezier(.175,.885,.32,1.275); }
.p-coco .c-puff { transform-origin: 50% 100%; transition: scale .25s cubic-bezier(.175,.885,.32,1.275); }
.p-coco .c-lids { transform-origin: 50% 0%; scale: 1 0; animation: coco-blink 4.6s infinite; }
@keyframes coco-blink { 0%, 93%, 100% { scale: 1 0; } 96% { scale: 1 1; } }
.p-coco .c-pupils { translate: calc(var(--look, 0) * 4px) 0; }
.p-coco .c-beak-low { transform-origin: 50% 0%; transition: translate .2s; }
.p-coco .c-eyes-happy, .p-coco .c-brows { display: none; }
.p-coco .c-brows path { transform-origin: 50% 50%; }
.p-coco .c-rec { animation: coco-rec 1.2s steps(2) infinite; }
@keyframes coco-rec { 50% { opacity: .25; } }
.p-coco .c-led { animation: coco-led 1.7s ease-in-out infinite; }
.p-coco .c-led.is-late { animation-delay: -.6s; } .p-coco .c-led.is-later { animation-delay: -1.1s; }
@keyframes coco-led { 50% { opacity: .3; } }
.p-coco .c-vu { transform-origin: 50% 100%; animation: coco-vu .9s ease-in-out infinite alternate; }
.p-coco .c-vu.is-late { animation-duration: .7s; animation-delay: -.3s; } .p-coco .c-vu.is-later { animation-duration: 1.1s; animation-delay: -.5s; }
@keyframes coco-vu { from { scale: 1 .25; } to { scale: 1 1; } }
.p-coco .c-rythmo { animation: coco-rythmo 16s linear infinite; }
@keyframes coco-rythmo { to { translate: -760px 0; } }
.p-coco .c-sync { animation: coco-sync 1.6s ease-in-out infinite; }
@keyframes coco-sync { 50% { opacity: .55; } }

/* Louche : un œil plissé, le sourcil qui descend, la tête penchée. */
.p-coco.mood-louche .c-lids { animation: none; scale: 1 .55; }
.p-coco.mood-louche .c-brows { display: inline; }
.p-coco.mood-louche .c-brow-l { rotate: 12deg; translate: 0 4px; }
.p-coco.mood-louche .c-brow-r { rotate: -4deg; translate: 0 -2px; }
.p-coco.mood-louche .c-head { animation: none; rotate: -10deg; }
.p-coco.mood-louche .c-pupils { translate: 4px 1px; }

/* Rire : les yeux en accent, le bec qui claque, tout le corps qui tremble. */
.p-coco.mood-rire .c-eyes-open { display: none; }
.p-coco.mood-rire .c-eyes-happy { display: inline; }
.p-coco.mood-rire .c-beak-low { animation: coco-laugh .22s ease-in-out infinite alternate; }
@keyframes coco-laugh { from { translate: 0 2px; } to { translate: 0 11px; } }
.p-coco.mood-rire .c-bob { animation: coco-shake .18s ease-in-out infinite alternate; }
@keyframes coco-shake { from { translate: -2px 0; rotate: -1.5deg; } to { translate: 2px -2px; rotate: 1.5deg; } }
.p-coco.mood-rire .c-wing-l { animation: coco-flap-l .3s ease-in-out infinite alternate; }
.p-coco.mood-rire .c-wing-r { animation: coco-flap-r .3s ease-in-out infinite alternate; }
@keyframes coco-flap-l { to { rotate: 22deg; } }
@keyframes coco-flap-r { to { rotate: -22deg; } }

/* Victoire : les ailes en l'air, la crête en éventail, un saut. */
.p-coco.mood-victoire .c-eyes-open { display: none; }
.p-coco.mood-victoire .c-eyes-happy { display: inline; }
.p-coco.mood-victoire .c-wing-l { rotate: 62deg; }
.p-coco.mood-victoire .c-wing-r { rotate: -62deg; }
.p-coco.mood-victoire .c-f1 { rotate: -22deg; scale: 1.15; }
.p-coco.mood-victoire .c-f2 { scale: 1.2; }
.p-coco.mood-victoire .c-f3 { rotate: 22deg; scale: 1.15; }
.p-coco.mood-victoire .c-beak-low { translate: 0 9px; }
.p-coco.mood-victoire .c-jump { animation: coco-jump .55s cubic-bezier(.2,.8,.3,1.25) 2; }
@keyframes coco-jump { 40% { translate: 0 -22px; } 70% { translate: 0 2px; } }

/* Déçu : la tête basse, la crête qui tombe, les ailes pendantes. */
.p-coco.mood-decu .c-head { animation: none; translate: 0 8px; rotate: 7deg; }
.p-coco.mood-decu .c-crest { animation: none; rotate: 28deg; scale: .9; }
.p-coco.mood-decu .c-lids { animation: none; scale: 1 .5; }
.p-coco.mood-decu .c-pupils { translate: 0 4px; }
.p-coco.mood-decu .c-brows { display: inline; }
.p-coco.mood-decu .c-brow-l { rotate: -14deg; }
.p-coco.mood-decu .c-brow-r { rotate: 14deg; }
.p-coco.mood-decu .c-wing-l { rotate: -6deg; }
.p-coco.mood-decu .c-wing-r { rotate: 6deg; }
.p-coco.mood-decu .c-bob { animation-duration: 4s; }

/* Surprise : les plumes gonflées, les yeux ronds, la crête toute droite, le bec ouvert. */
.p-coco.mood-surprise .c-puff { scale: 1.07; }
.p-coco.mood-surprise .c-crest { animation: none; }
.p-coco.mood-surprise .c-f1, .p-coco.mood-surprise .c-f2, .p-coco.mood-surprise .c-f3 { scale: 1 1.3; }
.p-coco.mood-surprise .c-pupils { scale: .7; transform-origin: 50% 50%; }
.p-coco.mood-surprise .c-beak-low { translate: 0 10px; }
.p-coco.mood-surprise .c-head { animation: none; translate: 0 -6px; }
.p-coco.mood-surprise .c-wing-l { rotate: 18deg; }
.p-coco.mood-surprise .c-wing-r { rotate: -18deg; }
`;

export const coco: Persona = {
  id: 'coco',
  name: 'Coco',
  svg: DEFS + CABINE + REC + REGIE + PUPITRE + TABOURET + PERROQUET + MICRO + RYTHMO,
  css: CSS,
  variants: [
    { famille: 'casque', nom: 'Sur la tête', choix: [['studio', 'Casque de studio'], ['rien', 'Rien']] },
    { famille: 'noeud', nom: 'Au cou', choix: [['noeud', 'Nœud papillon'], ['rien', 'Rien']] },
  ],
  moodLabels: { repos: 'Répète son texte', louche: 'Fausse note ?', rire: 'Mort de rire', victoire: 'Coupez, c’est dans la boîte !', decu: 'On la refait…', surprise: 'Gloups' },
  react: 'rire',
  moments: [
    ['Moteur !', 'surprise'],
    ['Doublage envoyé', 'rire'],
    ['Meilleur doublage', 'victoire', [{ type: 'confetti', n: 140, colors: ['#3ee27e', '#ffd23f', '#e8384f', '#2f7bff', '#ffffff'] }, { type: 'flash' }]],
  ],
  ambient: [
    { type: 'dust', box: [240, 40, 200, 260], density: 1.4, color: '255,226,170' },
  ],
  bursts: {
    rire: [{ type: 'stars', at: [330, 100], n: 8, color: '255,236,170' }],
    victoire: [
      { type: 'lines', at: [330, 150], n: 24, color: '255,250,225', delay: 160 },
      { type: 'flash', delay: 180 },
      { type: 'confetti', n: 140, colors: ['#3ee27e', '#ffd23f', '#e8384f', '#2f7bff', '#ffffff'], delay: 220 },
    ],
    decu: [{ type: 'smoke', at: [330, 90], n: 6, alpha: 0.16, color: '220,215,230', delay: 300 }],
    surprise: [{ type: 'lines', at: [330, 120], n: 18, delay: 80 }, { type: 'stars', at: [336, 40], n: 10, delay: 220 }],
  },
  moodMs: 3200,
  worldCss: '',
};
