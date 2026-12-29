import {
  GAME_ENTRIES_PER_PLAYER,
  GAME_MIN_ENTRIES,
  GAME_MIN_PLAYERS,
  DUB_LOOK_PARTS,
  MAX_DUB_CLIP_MS,
  MAX_GAME_BOTS,
  fileKindOf,
  isBotId,
  type DubLook,
  type Game,
  type GameEntry,
  type GameFile,
  type GameKind,
  type GamePhase,
  type SceneLayer,
  type TextPlace,
} from "@livechatsbcb/protocol";

// What a player sent at the start of a game: pictures, or a LiveChat.
export type StoredEntry = {
  id: string;
  ownerId: string;
  files: GameFile[];
  caption: string;
  scene?: SceneLayer[] | null;
  textPlace?: TextPlace | null;
  // Doublage: the passage of a video, and which video a dub is for.
  clipStartMs?: number;
  durationMs?: number;
  target?: string;
};

export type Bot = { id: string; name: string };

export type StoredGame = {
  id: string;
  kind: GameKind;
  starterName: string;
  players: string[];
  scores: Record<string, number>;
  phase: GamePhase;
  round: number;
  rounds: number;
  endsAt: number;
  prompt: string;
  asked: string[];
  pool: StoredEntry[];
  // Pictures already given out, so that a round brings new ones.
  used: string[];
  // What is still to be shown, one after the other.
  order: string[];
  // What is shown now.
  current: string[];
  // Which picture each player got.
  assign: Record<string, string>;
  // What each player wrote: a joke, or a word.
  said: Record<string, string>;
  votes: Record<string, string>;
  answer: string | null;
  reason: "few" | "stopped" | null;
  // Whoever runs the lobby: the opener, then the first one left.
  chefId: string;
  // Who clicked « Prêt » in the lobby.
  ready: string[];
  // Who joined while it was running: they play from the next round.
  waiting: string[];
  // When the lobby first had enough players, and when everyone was ready.
  enoughSince: number | null;
  readySince: number | null;
  bots: Bot[];
  // The vote waits for its first one, then lasts 30 s.
  voteStarted: boolean;
  // Undercover: who still has to write, in order, and whose turn it is.
  turnOrder: string[];
  turn: string | null;
  // The jokes: who clicked « Valider », which pictures each one writes on, and what they wrote on each.
  finished: string[];
  tasks: Record<string, string[]>;
  jokes: Record<string, Record<string, string>>;
  // When the bots play their part of this step, and which step that was.
  botDueAt: number | null;
  botStep: string;
  // Devine Vite: the words each one wrote, every word of the game, those left this round, and who speaks in turn.
  words: Record<string, string[]>;
  deck: string[];
  pile: string[];
  speakers: string[];
  // Undercover: pictures of the day the bots post, whether the words are the trash ones, and the two words (civilians first).
  stock: StoredEntry[];
  spicy: boolean;
  pair: string[];
  // Doublage: everyone's character, and whose dub plays now.
  looks: Record<string, DubLook>;
  showing: string | null;
  // Doublage: how many videos are played, chosen in the lobby. 0 is all of them.
  chosenRounds: number;
  // Devine Vite: turns in a row where nobody found anything, and when the last word was found.
  idleTurns: number;
  foundAt: number;
};

// A finished game still shows its ranking for a while.
export const GAME_KEPT_MS = 60_000;
// A vote waits at most this long for its first one, then lasts 30 s.
export const VOTE_WAIT_MS = 120_000;
export const VOTE_AFTER_FIRST_MS = 30_000;
// Undercover: each player has this long to post a picture for their word, in each of the laps.
export const IMAGE_TURN_MS = 30_000;
const UNDERCOVER_LAPS = 3;
// Question débile: each answer stays on screen this long, one after the other, like a LiveChat.
export const SHOW_EACH_MS = 7_000;
// Devine Vite: each one speaks this long, and the game has about this many words per player.
export const GUESS_TURN_MS = 30_000;
const GUESS_WORDS_EACH = 5;
const GUESS_MAX_WORDS = 40;

const SECONDS: Record<"collect" | "write" | "reveal", Record<GameKind, number>> = {
  collect: { joke: 90, question: 90, who: 60, undercover: 45, guess: 60, dub: 120 },
  // Doublage: plus the length of the passage, a few times over (see nextVideo).
  write: { joke: 90, question: 0, who: 0, undercover: 0, guess: 0, dub: 30 },
  // Plus a moment per answer, shown one after the other.
  reveal: { joke: 5, question: 4, who: 6, undercover: 5, guess: 4, dub: 5 },
};
// Doublage: each dub plays with this much room around it, the bots' passage, and at most this many videos.
// Watching the passage once, dubbing it, listening to it, and dubbing it again.
const DUB_PASSES = 4;
const DUB_SHOW_MARGIN_MS = 2_500;
const DUB_BOT_CLIP_MS = 10_000;
const DUB_MAX_VIDEOS = 8;
const REVEAL_EACH_S = 1.5;

export const QUESTIONS = [
  "Le pire cadeau d’anniversaire possible ?",
  "Ce que ton chat pense vraiment de toi ?",
  "La tête du prof quand tu rends une copie blanche ?",
  "Le prochain sport olympique ?",
  "Ce qu’il y a vraiment dans les nuggets ?",
  "Ta réaction quand le Wi-Fi coupe en pleine partie ?",
  "Le pire nom pour un bateau ?",
  "La vraie raison de la disparition des dinosaures ?",
  "Ton plat signature à 3 h du matin ?",
  "Le pire moment pour éternuer ?",
  "Ce que dit ton frigo quand tu l’ouvres pour la dixième fois ?",
  "Le slogan d’une marque de chaussettes ?",
  "La pire excuse pour arriver en retard ?",
  "Ton super-pouvoir complètement inutile ?",
  "Ce que les pigeons préparent en secret ?",
  "La tête de ta mère quand elle voit ta chambre ?",
  "L’emoji qui manque à tout le monde ?",
  "Le pire titre de film d’action ?",
  "Ce que tu cries en sautant en parachute ?",
  "Le métier de tes rêves à 5 ans ?",
  "Ce qui se passe vraiment dans le Triangle des Bermudes ?",
  "Le pire mot de passe possible ?",
  "Ton entrée sur scène au concours de talents ?",
  "Ce que tu fais quand personne ne regarde ?",
];

// Put in for whoever wrote nothing, as if they had: nobody is told.
export const HOUSE_JOKES = [
  "Moi quand on me dit « pose-toi deux minutes ».",
  "Le lundi matin, en vrai.",
  "Quand le prof dit « c’est facile ».",
  "Ma tête quand le Wi-Fi revient.",
  "POV : tu as dit « je fais une partie et je dors ».",
  "Le stagiaire le premier jour.",
  "Quand tu entends ton nom dans une autre pièce.",
  "Moi en train d’expliquer que c’était pas ma faute.",
  "Quand la pizza arrive enfin.",
  "Le groupe de travail le soir avant le rendu.",
  "Ma motivation à 8 h vs à 2 h du matin.",
  "Quand ta mère dit « on a à manger à la maison ».",
  "Le chat quand tu rentres de vacances.",
  "Moi qui fais semblant de comprendre.",
  "La dernière frite du paquet.",
  "Quand tu as raté le bus de 3 secondes.",
  "Mon compte en banque le 15 du mois.",
  "Quand tu lances la partie et que ton pote est AFK.",
  "Le mec qui dit « tkt je gère ».",
  "Moi au réveil, en HD.",
  "Quand le jeu dit « sauvegarde automatique » et que c’est faux.",
  "La tête du livreur quand c’est le 6e étage sans ascenseur.",
  "Moi quand quelqu’un mange mon reste dans le frigo.",
  "Le plan du week-end vs le week-end.",
  "Quand tu dis « dernière game » pour la 5e fois.",
  "Ce que voit mon chien quand je dis « promenade ».",
  "Quand ton pote dit « j’arrive dans 5 min ».",
  "Le boss final de la flemme.",
  "Moi qui range ma chambre : niveau 1.",
  "Quand tu trouves 10 € dans une vieille veste.",
  "Ma dignité après le karaoké.",
  "Le sandwich de la cantine, vu de près.",
  "Quand la musique de pub est plus forte que le film.",
  "Le stade final du « je regarde juste un épisode ».",
  "Quand tu réponds « toi aussi » au serveur qui dit bon appétit.",
  "Mon cerveau pendant un contrôle surprise.",
  "Le WiFi de mes grands-parents.",
  "Quand quelqu’un dit « on fait un tour de table ».",
  "Moi qui attends que l’autre raccroche en premier.",
  "Le cousin qui « s’y connaît en ordi ».",
];

// Devine Vite: what completes the words the players wrote.
export const HOUSE_WORDS = [
  "Pizza", "Girafe", "Tour Eiffel", "Astronaute", "Brosse à dents", "Pompier", "Volcan", "Licorne",
  "Football", "Sirène", "Chocolat", "Dinosaure", "Parapluie", "Vampire", "Trampoline", "Kangourou",
  "Croissant", "Pirate", "Arc-en-ciel", "Robot", "Château", "Fantôme", "Banane", "Ninja",
  "Moustache", "Papillon", "Requin", "Sapin de Noël", "Fusée", "Hamburger", "Pingouin", "Magicien",
  "Bowling", "Cactus", "Escargot", "Karaoké", "Momie", "Raclette", "Zombie", "Tondeuse",
  "Baguette", "Sumo", "Igloo", "Yoga", "Sous-marin", "Clown", "Hérisson", "Disco",
];

// Undercover: two close words. Most players get one, the undercover the other, and nobody knows which is which.
export const WORD_PAIRS: [string, string][] = [
  ["Pizza", "Tacos"], ["Chat", "Chien"], ["Plage", "Piscine"], ["Mcdo", "KFC"], ["Licorne", "Cheval"],
  ["Vampire", "Zombie"], ["Prof", "Surveillant"], ["Fusée", "Avion"], ["Pirate", "Viking"], ["Requin", "Dauphin"],
  ["Mamie", "Papi"], ["Raclette", "Fondue"], ["Ninja", "Samouraï"], ["Clown", "Mime"], ["Trottinette", "Skate"],
  ["Croissant", "Pain au chocolat"], ["Pompier", "Policier"], ["Fantôme", "Momie"], ["Karaoké", "Concert"], ["Pingouin", "Manchot"],
  ["Sirène", "Poisson"], ["Château", "Prison"], ["Banane", "Concombre"], ["Hamster", "Souris"], ["Mariage", "Anniversaire"],
  ["Dinosaure", "Dragon"], ["Robot", "Alien"], ["Café", "Thé"], ["Neige", "Pluie"], ["Rappeur", "Chanteur"],
  ["Barbe", "Moustache"], ["Lunettes", "Masque"], ["Bébé", "Vieillard"], ["Muscu", "Yoga"], ["Kebab", "Burger"],
  ["Cactus", "Sapin"], ["Escargot", "Limace"], ["Discothèque", "Fête foraine"], ["Taxi", "Bus"], ["Football", "Rugby"],
  ["Pet", "Rot"], ["Gueule de bois", "Mal de mer"], ["Chaussette", "Chausson"], ["Tondeuse", "Aspirateur"], ["Sumo", "Catcheur"],
];

// Only when whoever runs the lobby asks for them: trash words, between adults.
export const SPICY_PAIRS: [string, string][] = [
  ["Strip-tease", "Lap dance"], ["Préservatif", "Ballon de baudruche"], ["String", "Slip"], ["Plan cul", "Ex"], ["Fesses", "Seins"],
  ["Sextape", "Vlog"], ["Menottes", "Fouet"], ["Gueule de bois", "Lendemain de soirée"], ["Tinder", "Grindr"], ["Bisou", "Suçon"],
  ["Nudiste", "Naturiste"], ["Lingerie", "Maillot de bain"], ["Walk of shame", "Retour de soirée"], ["Plan à trois", "Couple"],
  ["Jacuzzi", "Sauna"], ["Shot de vodka", "Shot de tequila"], ["Vomi", "Diarrhée"], ["Pole dance", "Zumba"], ["Pyjama party", "Soirée mousse"],
  ["Coup d’un soir", "Rencard"], ["Body shot", "Beer pong"], ["Sexto", "Nude"], ["Poitrine", "Pectoraux"], ["Aubergine", "Pêche"],
  ["Club libertin", "Boîte de nuit"], ["Cougar", "Milf"], ["Gode", "Banane"], ["Kamasutra", "Yoga"], ["Chippendale", "Maître-nageur"],
  ["Lit qui grince", "Voisins bruyants"],
  ["Capote percée", "Test de grossesse"], ["Gâterie", "Massage"], ["Levrette", "Missionnaire"], ["Fellation", "Sucette"], ["Vibromasseur", "Brosse à dents électrique"],
  ["Pornhub", "OnlyFans"], ["Branlette", "Pouce levé"], ["Éjac précoce", "Panne"], ["Poils pubiens", "Barbe"], ["Mycose", "Herpès"],
  ["Morning glory", "Réveil"], ["Plan cul raté", "Rencard Tinder"], ["Sugar daddy", "Papy riche"], ["Strip poker", "Action ou vérité"], ["Sex-shop", "Pharmacie"],
  ["Pet foireux", "Caca nerveux"], ["Chiasse", "Gastro"], ["Crotte de nez", "Cérumen"], ["Pisse", "Bière tiède"], ["Toilettes bouchées", "Fosse septique"],
  ["Vomir dans le Uber", "Vomir dans le taxi"], ["Pipi au lit", "Sueur nocturne"], ["Haleine de chacal", "Pieds qui puent"], ["Slip sale", "Chaussette sale"], ["Gerbe", "Soupe"],
  ["Joint", "Chicha"], ["Bad trip", "Gueule de bois"], ["Rail de coke", "Sucre glace"], ["Champignons", "Truffes"], ["Dealer", "Livreur Uber Eats"],
  ["Cuite", "Coma éthylique"], ["Garde à vue", "Retenue"], ["Bracelet électronique", "Montre connectée"], ["Braquage", "Soldes"], ["Proxénète", "Agent immobilier"],
  ["Enterrement", "Mariage"], ["Testament", "Liste de courses"], ["Croque-mort", "Traiteur"], ["Cercueil", "Placard"], ["Urne funéraire", "Pot de fleurs"],
  ["Ex toxique", "Belle-mère"], ["Cocu", "Célibataire"], ["Tromperie", "Mensonge"], ["Dick pic", "Selfie"], ["Ghosting", "Vu à 3 h"],
];

export const BOT_NAMES =["Bot Gaston", "Bot Josiane", "Bot Kevin", "Bot Mamie Lulu", "Bot Fernand", "Bot Jessica"];

const BOT_ANSWERS = [
  "Parce que les pigeons ont voté.",
  "Une chaussette, mais en colère.",
  "Mon oncle, probablement.",
  "42, évidemment.",
  "Un raton laveur en costard.",
  "Le Wi-Fi de la mairie.",
  "Personne ne sait, et c’est mieux.",
  "Trois croissants et un rêve.",
];

const shuffle = <Item>(items: Item[]): Item[] => {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other]!, copy[index]!];
  }
  return copy;
};

const pickOne = <Item>(items: Item[]): Item => items[Math.floor(Math.random() * items.length)]!;

export const randomLook = (): DubLook => ({
  head: Math.floor(Math.random() * DUB_LOOK_PARTS.head),
  nose: Math.floor(Math.random() * DUB_LOOK_PARTS.nose),
  skin: Math.floor(Math.random() * DUB_LOOK_PARTS.skin),
  hair: Math.floor(Math.random() * DUB_LOOK_PARTS.hair),
  eyes: Math.floor(Math.random() * DUB_LOOK_PARTS.eyes),
  mouth: Math.floor(Math.random() * DUB_LOOK_PARTS.mouth),
  hat: Math.floor(Math.random() * DUB_LOOK_PARTS.hat),
  shirt: Math.floor(Math.random() * DUB_LOOK_PARTS.shirt),
});

const pickQuestion = (asked: string[]): string => {
  const left = QUESTIONS.filter((question) => !asked.includes(question));
  return shuffle(left.length > 0 ? left : QUESTIONS)[0]!;
};

const tally = (votes: Record<string, string>): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const choice of Object.values(votes))
    counts.set(choice, (counts.get(choice) ?? 0) + 1);
  return counts;
};

// What each one sent at the start: for the Doublage, their video and not their dubs.
const sentBy = (game: StoredGame, memberId: string): StoredEntry[] =>
  game.pool.filter(({ ownerId, target }) => ownerId === memberId && target === undefined);

// Doublage: the dubs of the video of this round, and the one this player made.
const takesOf = (game: StoredGame): StoredEntry[] => game.pool.filter(({ target }) => target !== undefined && target === game.current[0]);
const takeBy = (game: StoredGame, memberId: string): StoredEntry | undefined => takesOf(game).find(({ ownerId }) => ownerId === memberId);

const isPictureGame = (kind: GameKind): boolean =>
  kind === "joke" || kind === "undercover";

// Lobby: starts by itself a minute after there are enough players, or 5 s after everyone is ready.
export const LOBBY_AUTO_MS = 60_000;
export const LOBBY_READY_MS = 5_000;
// A lobby nobody joins closes by itself.
export const LOBBY_IDLE_MS = 10 * 60_000;

export const openLobby = (
  kind: GameKind,
  chefId: string,
  chefName: string,
  now: number,
  scale: number,
): StoredGame => {
  const game: StoredGame = {
    ...createGame(kind, chefName, [chefId], now, scale),
    phase: "lobby",
    chefId,
  };
  armLobby(game, now, scale);
  return game;
};

// When the lobby starts by itself, from who is in and who is ready.
export const armLobby = (game: StoredGame, now: number, scale: number): void => {
  // Clicking takes human time, even when tests speed the game up.
  scale = Math.max(scale, 0.5);
  const enough = game.players.length >= GAME_MIN_PLAYERS[game.kind];
  if (!enough) {
    game.enoughSince = null;
    game.readySince = null;
    game.endsAt = now + LOBBY_IDLE_MS;
    return;
  }
  game.enoughSince ??= now;
  const allReady = game.players.every((id) => game.ready.includes(id));
  game.readySince = allReady ? (game.readySince ?? now) : null;
  const auto = game.enoughSince + LOBBY_AUTO_MS * scale;
  game.endsAt =
    game.readySince === null
      ? auto
      : Math.min(auto, game.readySince + LOBBY_READY_MS * scale);
};

export const join = (
  game: StoredGame,
  memberId: string,
  now: number,
  scale: number,
): boolean => {
  if (game.players.includes(memberId) || game.waiting.includes(memberId))
    return false;
  if (game.phase === "done") return false;
  if (game.phase !== "lobby") {
    game.waiting.push(memberId);
    return true;
  }
  game.players.push(memberId);
  game.scores[memberId] = 0;
  armLobby(game, now, scale);
  return true;
};

// Anyone in the lobby adds one. It is ready at once and never holds anything up.
export const addBot = (game: StoredGame, memberId: string, now: number, scale: number): boolean => {
  if (game.phase !== "lobby" || !game.players.includes(memberId) || game.bots.length >= MAX_GAME_BOTS) return false;
  const taken = new Set(game.bots.map(({ name }) => name));
  const name = BOT_NAMES.find((candidate) => !taken.has(candidate))!;
  const id = `bot:${BOT_NAMES.indexOf(name) + 1}`;
  game.bots.push({ id, name });
  game.players.push(id);
  game.ready.push(id);
  game.scores[id] = 0;
  if (game.kind === "dub") game.looks[id] = randomLook();
  armLobby(game, now, scale);
  return true;
};

export const removeBot = (game: StoredGame, memberId: string, botId: string, now: number, scale: number): boolean => {
  if (game.phase !== "lobby" || !game.players.includes(memberId) || !game.bots.some(({ id }) => id === botId)) return false;
  game.bots = game.bots.filter(({ id }) => id !== botId);
  game.players = game.players.filter((id) => id !== botId);
  game.ready = game.ready.filter((id) => id !== botId);
  delete game.scores[botId];
  armLobby(game, now, scale);
  return true;
};

export const setReady = (
  game: StoredGame,
  memberId: string,
  ready: boolean,
  now: number,
  scale: number,
): boolean => {
  if (game.phase !== "lobby" || !game.players.includes(memberId) || game.ready.includes(memberId) === ready) return false;
  game.ready = game.ready.filter((id) => id !== memberId);
  if (ready) game.ready.push(memberId);
  armLobby(game, now, scale);
  return true;
};

// Returns false when nobody is left, so the lobby can close.
export const leave = (
  game: StoredGame,
  memberId: string,
  now: number,
  scale: number,
): boolean => {
  game.waiting = game.waiting.filter((id) => id !== memberId);
  if (!game.players.includes(memberId)) return true;
  game.players = game.players.filter((id) => id !== memberId);
  game.ready = game.ready.filter((id) => id !== memberId);
  delete game.scores[memberId];
  const humans = game.players.filter((id) => !isBotId(id));
  if (game.chefId === memberId) game.chefId = humans[0] ?? "";
  if (game.phase === "lobby") {
    if (humans.length === 0) return false;
    armLobby(game, now, scale);
    return true;
  }
  if (game.phase !== "done" && (game.players.length < 2 || humans.length === 0)) {
    finish(game, now, "stopped");
    return true;
  }
  // What they voted goes with them, and so do the votes against them.
  game.votes = Object.fromEntries(Object.entries(game.votes).filter(([voter, choice]) => voter !== memberId && choice !== memberId));
  // Undercover: the one to find is gone, so there is nothing left to look for. Straight to the reveal.
  if (game.kind === "undercover" && game.answer === memberId && (game.phase === "write" || game.phase === "vote")) {
    game.votes = {};
    game.turn = null;
    game.turnOrder = [];
    game.phase = "vote";
    game.endsAt = now;
    return true;
  }
  // Qui l'a envoyé: what they sent can't be guessed any more.
  if (game.kind === "who") {
    game.order = game.order.filter((id) => ownerOf(game, id) !== memberId);
    if (game.phase === "collect") game.pool = game.pool.filter(({ ownerId }) => ownerId !== memberId);
    if (game.phase === "vote" && ownerOf(game, game.current[0] ?? "") === memberId) {
      game.votes = {};
      game.endsAt = now;
    }
  }
  // Their turn to write goes to the next one at once.
  if (game.turn === memberId) {
    if (game.kind === "guess") nextSpeaker(game, now, scale);
    else nextTurn(game, now, scale);
  }
  game.turnOrder = game.turnOrder.filter((id) => id !== memberId);
  if (game.kind === "undercover") game.speakers = game.speakers.filter((id) => id !== memberId);
  return true;
};

// Doublage: each one makes their character in the lobby, or while choosing their video.
export const setLook = (game: StoredGame, memberId: string, look: DubLook): boolean => {
  if (game.kind !== "dub" || !["lobby", "collect"].includes(game.phase) || !game.players.includes(memberId)) return false;
  const fitted = Object.fromEntries(
    Object.entries(DUB_LOOK_PARTS).map(([part, count]) => [part, Math.min(count - 1, Math.max(0, look[part as keyof DubLook]))]),
  ) as DubLook;
  if (JSON.stringify(game.looks[memberId]) === JSON.stringify(fitted)) return false;
  game.looks[memberId] = fitted;
  return true;
};

// Doublage: whoever runs the lobby picks how many videos are played.
export const setRounds = (game: StoredGame, memberId: string, rounds: number): boolean => {
  if (game.phase !== "lobby" || game.kind !== "dub" || game.chefId !== memberId || game.chosenRounds === rounds) return false;
  game.chosenRounds = Math.max(0, Math.min(DUB_MAX_VIDEOS, rounds));
  return true;
};

// Undercover: whoever runs the lobby picks the trash words only.
export const setSpicy = (game: StoredGame, memberId: string, on: boolean): boolean => {
  if (game.phase !== "lobby" || game.kind !== "undercover" || game.chefId !== memberId || game.spicy === on) return false;
  game.spicy = on;
  return true;
};

// The lobby becomes the game, with whoever is in it.
export const launch = (game: StoredGame, now: number, scale: number, history: StoredEntry[]): void => {
  const fresh = createGame(game.kind, game.starterName, game.players, now, scale);
  Object.assign(game, { ...fresh, id: game.id, chefId: game.chefId, bots: game.bots, spicy: game.spicy, looks: game.looks, chosenRounds: game.chosenRounds });
  startCollect(game, now, scale, history);
};

// Same lobby again: everyone who played, plus whoever was waiting, bots included.
export const rematch = (
  game: StoredGame,
  memberId: string,
  online: Set<string>,
  now: number,
  scale: number,
): StoredGame => {
  const players = [
    ...new Set([...game.players, ...game.waiting, memberId]),
  ].filter((id) => online.has(id) || isBotId(id));
  const chefId = players.includes(game.chefId) ? game.chefId : memberId;
  const bots = game.bots.filter(({ id }) => players.includes(id));
  const next: StoredGame = {
    ...createGame(game.kind, game.starterName, players, now, scale),
    phase: "lobby",
    chefId,
    bots,
    spicy: game.spicy,
    looks: game.looks,
    chosenRounds: game.chosenRounds,
    ready: [memberId, ...bots.map(({ id }) => id)],
  };
  armLobby(next, now, scale);
  return next;
};

// Late arrivals come in at the start of a round.
const admit = (game: StoredGame): void => {
  for (const id of game.waiting) {
    if (game.players.includes(id)) continue;
    game.players.push(id);
    game.scores[id] = 0;
  }
  game.waiting = [];
};

export const createGame = (
  kind: GameKind,
  starterName: string,
  players: string[],
  now: number,
  scale: number,
): StoredGame => {
  const prompt = kind === "question" ? pickQuestion([]) : "";
  return {
    id: crypto.randomUUID(),
    kind,
    starterName,
    players,
    scores: Object.fromEntries(players.map((id) => [id, 0])),
    phase: "collect",
    round: 1,
    rounds: kind === "joke" || kind === "who" ? 1 : 3,
    endsAt: now + SECONDS.collect[kind] * 1_000 * scale,
    prompt,
    asked: prompt ? [prompt] : [],
    pool: [],
    used: [],
    order: [],
    current: [],
    assign: {},
    said: {},
    votes: {},
    answer: null,
    reason: null,
    chefId: "",
    ready: [],
    waiting: [],
    enoughSince: null,
    readySince: null,
    bots: [],
    voteStarted: false,
    turnOrder: [],
    turn: null,
    finished: [],
    tasks: {},
    jokes: {},
    botDueAt: null,
    botStep: "",
    words: {},
    deck: [],
    pile: [],
    speakers: [],
    stock: [],
    spicy: false,
    pair: [],
    looks: {},
    showing: null,
    chosenRounds: 0,
    idleTurns: 0,
    foundAt: 0,
  };
};

const botIds = (game: StoredGame): string[] => game.bots.map(({ id }) => id).filter((id) => game.players.includes(id));

// What the bots send comes at once: pictures of the day for the picture games, a silly answer for the question.
// Undercover sends nothing at the start: the pictures come turn by turn, and the bots take theirs from the day.
const startCollect = (game: StoredGame, now: number, scale: number, history: StoredEntry[]): void => {
  // Doublage: everyone has a character, and the bots bring a video of the day, if there is one.
  if (game.kind === "dub") {
    for (const id of game.players) game.looks[id] ??= randomLook();
    const videos = shuffle(history.filter(({ files }) => files.length === 1 && fileKindOf(files[0]!.contentType) === "video"));
    for (const bot of botIds(game)) {
      const video = videos.shift();
      if (video) game.pool.push({ ...video, id: `${video.id}:${bot}`, ownerId: bot, caption: "", clipStartMs: 0, durationMs: DUB_BOT_CLIP_MS });
    }
    return;
  }
  if (game.kind === "undercover") {
    game.stock = shuffle(history);
    return startUndercover(game, now, scale);
  }
  for (const bot of botIds(game)) {
    if (game.kind === "joke") {
      for (const picture of shuffle(history).slice(0, GAME_MIN_ENTRIES.joke))
        game.pool.push({ ...picture, id: `${picture.id}:${bot}`, ownerId: bot });
      game.finished.push(bot);
    }
    if (game.kind === "question") game.pool.push({ id: `${bot}:${game.round}`, ownerId: bot, files: [], caption: pickOne(BOT_ANSWERS) });
  }
};

// Whether this is something the game still waits for from this player.
export const acceptsEntry = (
  game: StoredGame,
  memberId: string,
  files: { contentType: GameFile["contentType"] }[],
  caption: string,
  scene: SceneLayer[] | null = null,
): boolean => {
  // Devine Vite, round 3: whoever speaks shows a picture, a GIF or a sound, without writing.
  if (game.kind === "guess")
    return game.phase === "write" && game.round === 3 && game.turn === memberId && files.length === 1 && caption === "" && scene === null;
  // Doublage: a video and its passage at the start, then one dub of each video, a sound.
  if (game.kind === "dub") {
    if (!game.players.includes(memberId) || files.length !== 1 || caption !== "" || scene !== null) return false;
    if (game.phase === "collect") return sentBy(game, memberId).length < 1 && fileKindOf(files[0]!.contentType) === "video";
    return game.phase === "write" && fileKindOf(files[0]!.contentType) === "audio" && takeBy(game, memberId) === undefined;
  }
  // Undercover: whoever's turn it is posts one picture (or a GIF, a video) for their word.
  if (game.kind === "undercover")
    return (
      game.phase === "write" && game.turn === memberId && files.length === 1 && ["image", "video"].includes(fileKindOf(files[0]!.contentType)) && caption === "" && scene === null
    );
  if (game.phase !== "collect" || !game.players.includes(memberId))
    return false;
  if (sentBy(game, memberId).length >= GAME_ENTRIES_PER_PLAYER[game.kind])
    return false;
  if (game.finished.includes(memberId)) return false;
  // Only the question takes a LiveChat made in the advanced mode.
  if (scene !== null && game.kind !== "question") return false;
  if (isPictureGame(game.kind))
    return files.length === 1 && fileKindOf(files[0]!.contentType) === "image";
  return files.length > 0 || caption.length > 0;
};

export const addEntry = (game: StoredGame, entry: StoredEntry, now = Date.now(), scale = 1): boolean => {
  if (!acceptsEntry(game, entry.ownerId, entry.files, entry.caption, entry.scene ?? null))
    return false;
  if (game.kind === "dub") {
    const durationMs = Math.min(MAX_DUB_CLIP_MS, Math.max(1_000, entry.durationMs ?? MAX_DUB_CLIP_MS));
    game.pool.push(game.phase === "write" ? { ...entry, target: game.current[0] } : { ...entry, clipStartMs: Math.max(0, entry.clipStartMs ?? 0), durationMs });
    return true;
  }
  game.pool.push(entry);
  // What is shown now: a new one replaces the last.
  if (game.kind === "guess") game.current = [entry.id];
  // Undercover: posted, the next one plays.
  if (game.kind === "undercover") nextTurn(game, now, scale);
  return true;
};

// The jokes: « Valider » once enough pictures are in.
export const markDone = (game: StoredGame, memberId: string): boolean => {
  if (game.phase !== "collect" || !game.players.includes(memberId) || game.finished.includes(memberId)) return false;
  if (sentBy(game, memberId).length < GAME_MIN_ENTRIES[game.kind]) return false;
  game.finished.push(memberId);
  return true;
};

export const say = (
  game: StoredGame,
  memberId: string,
  text: string,
  now: number,
  scale: number,
  entryId?: string,
): boolean => {
  // Devine Vite: the words of the game, written at the start.
  if (game.kind === "guess") {
    const mine = game.words[memberId] ?? [];
    const word = text.slice(0, 40);
    if (game.phase !== "collect" || !game.players.includes(memberId) || mine.length >= GAME_ENTRIES_PER_PLAYER.guess) return false;
    if (mine.some((one) => one.toLowerCase() === word.toLowerCase())) return false;
    game.words[memberId] = [...mine, word];
    return true;
  }
  if (game.phase !== "write") return false;
  if (game.kind === "joke") {
    if (!entryId || !game.tasks[memberId]?.includes(entryId)) return false;
    game.jokes[entryId] = { ...game.jokes[entryId], [memberId]: text };
    return true;
  }
  if (game.kind !== "question") return false;
  if (!game.assign[memberId]) return false;
  game.said[memberId] = text;
  return true;
};

// Devine Vite: the next one speaks, with what is left of the pile.
const nextSpeaker = (game: StoredGame, now: number, scale: number): void => {
  game.speakers = game.speakers.filter((id) => game.players.includes(id));
  const speaker = game.speakers.shift();
  if (!speaker) return finish(game, now, "few");
  game.speakers.push(speaker);
  game.turn = speaker;
  game.current = [];
  game.phase = "write";
  game.endsAt = now + GUESS_TURN_MS * scale;
};

// Every word is back in the pile, in a new order.
const startGuessRound = (game: StoredGame, now: number, scale: number): void => {
  admit(game);
  for (const id of game.players) if (!game.speakers.includes(id)) game.speakers.push(id);
  game.pile = shuffle(game.deck);
  nextSpeaker(game, now, scale);
};

// The words written, then words of the house up to about five each.
const buildDeck = (game: StoredGame): string[] => {
  const deck: string[] = [];
  const known = new Set<string>();
  const add = (word: string) => {
    const key = word.trim().toLowerCase();
    if (!key || known.has(key) || deck.length >= GUESS_MAX_WORDS) return;
    known.add(key);
    deck.push(word.trim());
  };
  for (const words of Object.values(game.words)) for (const word of words) add(word);
  const wanted = Math.min(GUESS_MAX_WORDS, GUESS_WORDS_EACH * game.players.length);
  for (const word of shuffle(HOUSE_WORDS)) if (deck.length < wanted) add(word);
  return shuffle(deck);
};

const FOUND_GAP_MS = 700;
export const found = (game: StoredGame, memberId: string, finderId: string, now: number, scale: number): boolean => {
  if (game.kind !== "guess" || game.phase !== "write" || game.turn !== memberId) return false;
  if (finderId === memberId || !game.players.includes(finderId) || game.pile.length === 0) return false;
  // The second half of a double click would count a word nobody has seen.
  if (now - game.foundAt < FOUND_GAP_MS * scale) return false;
  game.foundAt = now;
  game.idleTurns = 0;
  // A point for whoever found it, and one for whoever made them find it.
  for (const id of [memberId, finderId]) game.scores[id] = (game.scores[id] ?? 0) + 1;
  game.pile.shift();
  game.current = [];
  if (game.pile.length === 0) {
    game.turn = null;
    enter(game, "reveal", now, scale);
  }
  return true;
};

// A passed word goes to the bottom of the pile and comes back later.
export const pass = (game: StoredGame, memberId: string): boolean => {
  if (game.kind !== "guess" || game.phase !== "write" || game.turn !== memberId || game.pile.length === 0) return false;
  game.pile.push(game.pile.shift()!);
  game.current = [];
  return true;
};

const ownerOf = (game: StoredGame, entryId: string): string | undefined =>
  game.pool.find(({ id }) => id === entryId)?.ownerId;

// The two who wrote on the picture of the duel.
const authorsOf = (game: StoredGame, entryId: string | undefined): string[] =>
  entryId ? Object.keys(game.jokes[entryId] ?? {}) : [];

// Who has nothing to choose: whoever wrote in the duel, or has only their own answer to look at.
// Qui l'a envoyé: whoever sent it votes too, for show, so that nobody spots them.
const sitsOut = (game: StoredGame, memberId: string): boolean => {
  if (game.kind === "question" || game.kind === "dub") return choices(game, memberId).length === 0;
  if (game.kind === "joke") return authorsOf(game, game.current[0]).includes(memberId);
  return false;
};

const choices = (game: StoredGame, memberId: string): string[] => {
  if (game.kind === "joke") return authorsOf(game, game.current[0]);
  // Doublage: whoever dubbed this video, not yourself.
  if (game.kind === "dub") return takesOf(game).map(({ ownerId }) => ownerId).filter((id) => id !== memberId && game.players.includes(id));
  if (game.kind === "question") return game.current.filter((id) => ownerOf(game, id) !== memberId);
  return game.players.filter((id) => id !== memberId);
};

export const vote = (
  game: StoredGame,
  memberId: string,
  choice: string,
  now: number,
  scale: number,
): boolean => {
  if (
    game.phase !== "vote" ||
    !game.players.includes(memberId) ||
    game.votes[memberId] === choice ||
    sitsOut(game, memberId) ||
    choice === memberId ||
    !choices(game, memberId).includes(choice)
  )
    return false;
  game.votes[memberId] = choice;
  if (!game.voteStarted) {
    game.voteStarted = true;
    game.endsAt = Math.min(game.endsAt, now + VOTE_AFTER_FIRST_MS * scale);
  }
  return true;
};

const jokeTasksDone = (game: StoredGame, id: string): boolean =>
  (game.tasks[id] ?? []).every((entryId) => id in (game.jokes[entryId] ?? {}));

export const acted = (game: StoredGame): string[] => {
  switch (game.phase) {
    case "collect":
      return game.players.filter(
        (id) =>
          isBotId(id) ||
          (game.kind === "guess" && (game.words[id]?.length ?? 0) >= GAME_ENTRIES_PER_PLAYER.guess) ||
          game.finished.includes(id) ||
          sentBy(game, id).length >= GAME_ENTRIES_PER_PLAYER[game.kind],
      );
    case "write":
      // Devine Vite: only time ends a turn.
      if (game.kind === "guess" || game.kind === "question") return [];
      // Doublage: whoever sent their dub. The bots don't dub.
      if (game.kind === "dub") return game.players.filter((id) => isBotId(id) || takeBy(game, id) !== undefined);
      if (game.kind === "joke") return game.players.filter((id) => jokeTasksDone(game, id));
      if (game.kind === "undercover") return game.players.filter((id) => !game.turnOrder.includes(id) && game.turn !== id);
      return game.players.filter((id) => !game.assign[id] || id in game.said);
    case "vote":
      return game.players.filter((id) => id in game.votes || sitsOut(game, id));
    default:
      return [];
  }
};

// What the reveal shows, one after the other.
const revealCount = (game: StoredGame): number => {
  if (game.kind === "undercover") return game.players.length;
  if (game.kind === "dub") return takesOf(game).length;
  if (game.kind === "joke") return 2;
  if (game.kind === "guess") return 0;
  return Math.max(1, game.current.length);
};

const enter = (
  game: StoredGame,
  phase: GamePhase,
  now: number,
  scale: number,
): void => {
  game.phase = phase;
  if (phase === "done") {
    game.endsAt = now + GAME_KEPT_MS;
    return;
  }
  if (phase === "lobby") return;
  if (phase === "vote") {
    game.votes = {};
    game.voteStarted = false;
    game.endsAt = now + VOTE_WAIT_MS * scale;
    return;
  }
  if (phase === "reveal") {
    game.endsAt = now + (SECONDS.reveal[game.kind] + REVEAL_EACH_S * revealCount(game)) * 1_000 * scale;
    return;
  }
  // « show » times itself, dub by dub.
  if (phase === "show") return;
  game.endsAt = now + SECONDS[phase][game.kind] * 1_000 * scale;
  if (phase === "write") game.said = {};
};

const finish = (
  game: StoredGame,
  now: number,
  reason: StoredGame["reason"] = null,
): void => {
  game.reason = reason;
  game.current = [];
  game.turn = null;
  game.showing = null;
  enter(game, "done", now, 1);
};

// Each picture goes to two players, and each player writes on two: duels, everyone in two of them.
const startJokeRound = (game: StoredGame, now: number, scale: number): void => {
  const free = shuffle(game.pool.filter(({ id }) => !game.used.includes(id)));
  const players = shuffle(game.players);
  const pictures = free.slice(0, players.length);
  if (pictures.length < 1 || players.length < 2) return finish(game, now);
  // Nobody on their own picture when a turn of the table avoids it.
  for (let tries = 0; tries < players.length; tries += 1) {
    const clash = pictures.some((picture, index) =>
      [players[index], players[(index + 1) % players.length]].includes(picture.ownerId),
    );
    if (!clash) break;
    players.push(players.shift()!);
  }
  game.tasks = Object.fromEntries(players.map((id) => [id, []]));
  game.jokes = {};
  pictures.forEach((picture, index) => {
    for (const author of [players[index]!, players[(index + 1) % players.length]!]) game.tasks[author]!.push(picture.id);
  });
  game.order = pictures.map(({ id }) => id);
  game.used.push(...game.order);
  game.current = [];
  enter(game, "write", now, scale);
};

// Whoever wrote nothing gets a ready-made joke, without anyone being told.
const fillJokes = (game: StoredGame): void => {
  for (const [author, entryIds] of Object.entries(game.tasks)) {
    if (!game.players.includes(author)) continue;
    for (const entryId of entryIds) {
      game.jokes[entryId] ??= {};
      game.jokes[entryId][author] ??= pickOne(HOUSE_JOKES);
    }
  }
};

// The next duel of the round, or the next round.
const nextDuel = (game: StoredGame, now: number, scale: number): void => {
  let next = game.order.shift();
  // Someone who left before writing leaves no duel to vote on.
  while (next && authorsOf(game, next).filter((id) => game.players.includes(id)).length < 2) next = game.order.shift();
  if (next) {
    game.current = [next];
    return enter(game, "vote", now, scale);
  }
  const left = game.pool.filter(({ id }) => !game.used.includes(id)).length;
  if (game.round >= game.rounds || left < 1) return finish(game, now);
  game.round += 1;
  admit(game);
  return startJokeRound(game, now, scale);
};

// Undercover: the next one posts a picture, the next lap once everybody has, then the vote after the last lap.
const nextTurn = (game: StoredGame, now: number, scale: number): void => {
  game.turn = game.turnOrder.shift() ?? null;
  if (game.turn === null) {
    if (game.round >= game.rounds) return enter(game, "vote", now, scale);
    game.round += 1;
    game.turnOrder = game.speakers.filter((id) => game.players.includes(id));
    return nextTurn(game, now, scale);
  }
  game.endsAt = now + IMAGE_TURN_MS * scale;
};

// Everyone gets the same word, except the undercover who gets a close one. Nobody is told which is which.
const startUndercover = (game: StoredGame, now: number, scale: number): void => {
  const pair = shuffle(pickOne(game.spicy ? SPICY_PAIRS : WORD_PAIRS));
  const impostor = pickOne(game.players);
  game.pair = pair;
  game.answer = impostor;
  game.assign = Object.fromEntries(game.players.map((id) => [id, id === impostor ? pair[1]! : pair[0]!]));
  game.pool = [];
  game.current = [];
  game.round = 1;
  game.rounds = UNDERCOVER_LAPS;
  enter(game, "write", now, scale);
  game.speakers = shuffle(game.players);
  game.turnOrder = [...game.speakers];
  nextTurn(game, now, scale);
};

// Doublage: the next video, everyone dubs it at the same time.
const nextVideo = (game: StoredGame, now: number, scale: number): void => {
  const next = game.order.shift();
  if (!next) return finish(game, now);
  game.round += 1;
  admit(game);
  game.current = [next];
  game.showing = null;
  game.pile = [];
  enter(game, "write", now, scale);
  const video = game.pool.find(({ id }) => id === next);
  game.endsAt += DUB_PASSES * (video?.durationMs ?? MAX_DUB_CLIP_MS) * scale;
};

// Doublage: the next dub plays for everyone, then the vote, 30 s.
const showNextTake = (game: StoredGame, now: number, scale: number): void => {
  const next = game.pile.shift();
  if (next) {
    const video = game.pool.find(({ id }) => id === game.current[0]);
    game.showing = next;
    game.phase = "show";
    game.endsAt = now + ((video?.durationMs ?? MAX_DUB_CLIP_MS) + DUB_SHOW_MARGIN_MS) * scale;
    return;
  }
  game.showing = null;
  enter(game, "vote", now, scale);
  game.voteStarted = true;
  game.endsAt = now + VOTE_AFTER_FIRST_MS * scale;
};

// Question débile: the next answer on screen, then the vote on all of them.
const showNext = (game: StoredGame, now: number, scale: number): void => {
  const next = game.order.shift();
  if (next) {
    game.current = [next];
    game.phase = "write";
    game.endsAt = now + SHOW_EACH_MS * scale;
    return;
  }
  game.current = shuffle(game.pool.map(({ id }) => id));
  enter(game, "vote", now, scale);
};

// Question débile: a new question, or the end.
const nextQuestion = (game: StoredGame, now: number, scale: number, history: StoredEntry[]): void => {
  if (game.round >= game.rounds) return finish(game, now);
  game.round += 1;
  admit(game);
  game.prompt = pickQuestion(game.asked);
  game.asked.push(game.prompt);
  game.pool = [];
  game.order = [];
  game.current = [];
  enter(game, "collect", now, scale);
  startCollect(game, now, scale, history);
};

const score = (game: StoredGame): void => {
  const add = (id: string, points: number) => {
    if (!game.players.includes(id)) return;
    game.scores[id] = (game.scores[id] ?? 0) + points;
  };
  const counts = tally(game.votes);
  switch (game.kind) {
    case "joke": {
      // A point per vote, and one more for whoever wins the duel.
      for (const [id, total] of counts) add(id, total);
      const [first, second] = [...counts].sort((a, b) => b[1] - a[1]);
      if (first && (!second || first[1] > second[1])) add(first[0], 1);
      break;
    }
    case "dub": {
      // A point per vote, and one more for the best dub of the video.
      for (const [id, total] of counts) add(id, total);
      const [first, second] = [...counts].sort((a, b) => b[1] - a[1]);
      if (first && (!second || first[1] > second[1])) add(first[0], 1);
      break;
    }
    case "question":
      for (const [id, total] of counts) {
        const owner = ownerOf(game, id);
        if (owner) add(owner, total);
      }
      break;
    case "who": {
      const owner = ownerOf(game, game.current[0]!) ?? null;
      game.answer = owner;
      for (const [voter, choice] of Object.entries(game.votes)) {
        // Whoever sent it only voted for show.
        if (voter === owner) continue;
        if (choice === owner) add(voter, 1);
        else if (owner) add(owner, 1);
      }
      break;
    }
    case "undercover": {
      const top = Math.max(0, ...counts.values());
      const leaders = [...counts]
        .filter(([, total]) => total === top)
        .map(([id]) => id);
      const caught =
        top > 0 && leaders.length === 1 && leaders[0] === game.answer;
      if (caught) {
        for (const [voter, choice] of Object.entries(game.votes))
          if (choice === game.answer) add(voter, 1);
      } else if (game.answer) add(game.answer, 2);
      break;
    }
  }
};

// One step forward, once time is up or everyone has done their part.
export const advance = (game: StoredGame, now: number, scale: number, history: StoredEntry[] = []): void => {
  switch (game.phase) {
    case "collect":
      if (game.kind === "dub") {
        if (game.pool.length === 0) return finish(game, now, "few");
        game.order = shuffle(game.pool.map(({ id }) => id)).slice(0, game.chosenRounds > 0 ? game.chosenRounds : DUB_MAX_VIDEOS);
        game.rounds = game.order.length;
        game.round = 0;
        return nextVideo(game, now, scale);
      }
      if (game.kind === "guess") {
        game.deck = buildDeck(game);
        return startGuessRound(game, now, scale);
      }
      if (game.kind === "joke") {
        if (game.pool.length < 2) return finish(game, now, "few");
        game.rounds = Math.max(1, Math.min(3, Math.floor(game.pool.length / game.players.length)));
        return startJokeRound(game, now, scale);
      }
      if (game.kind === "undercover") return startUndercover(game, now, scale);
      if (game.kind === "who") {
        if (game.pool.length === 0) return finish(game, now, "few");
        game.order = shuffle(game.pool.map(({ id }) => id));
        game.current = [game.order.shift()!];
        return enter(game, "vote", now, scale);
      }
      // Question débile: the answers on screen one by one, then everyone votes.
      if (game.pool.length < 2) return game.round === 1 ? finish(game, now, "few") : nextQuestion(game, now, scale, history);
      game.order = shuffle(game.pool.map(({ id }) => id));
      return showNext(game, now, scale);
    case "write":
      if (game.kind === "dub") {
        game.pile = shuffle(takesOf(game).map(({ id }) => id));
        // Nobody dubbed it: the next video.
        if (game.pile.length === 0) return nextVideo(game, now, scale);
        return showNextTake(game, now, scale);
      }
      if (game.kind === "question") return showNext(game, now, scale);
      // Undercover: time ran out on this turn, the next one posts.
      if (game.kind === "undercover") return nextTurn(game, now, scale);
      if (game.kind === "guess") {
        // Two laps where nobody found anything: everybody is away, so it stops instead of turning forever.
        game.idleTurns += 1;
        if (game.idleTurns >= 2 * game.players.length) return finish(game, now, "stopped");
        return nextSpeaker(game, now, scale);
      }
      if (game.kind === "joke") {
        fillJokes(game);
        return nextDuel(game, now, scale);
      }
      return enter(game, "vote", now, scale);
    case "show":
      return showNextTake(game, now, scale);
    case "vote":
      score(game);
      return enter(game, "reveal", now, scale);
    case "reveal":
      if (game.kind === "guess") {
        if (game.round >= game.rounds) return finish(game, now);
        game.round += 1;
        return startGuessRound(game, now, scale);
      }
      if (game.kind === "question") return nextQuestion(game, now, scale, history);
      if (game.kind === "joke") return nextDuel(game, now, scale);
      if (game.kind === "dub") return nextVideo(game, now, scale);
      if (game.kind === "who") {
        if (game.order.length === 0) return finish(game, now);
        game.current = [game.order.shift()!];
        game.answer = null;
        return enter(game, "vote", now, scale);
      }
      // Undercover: one vote after the three laps, then it is over.
      return finish(game, now);
    case "done":
    case "lobby":
      return;
  }
};

export const stop = (game: StoredGame, now: number): void =>
  finish(game, now, "stopped");

// Which step the bots answer to: a new one gets them to play again, a moment later.
const botStepOf = (game: StoredGame): string =>
  `${game.phase}:${game.round}:${game.current.join(",")}:${game.turn ?? ""}:${game.pile.length}:${game.pile[0] ?? ""}:${game.showing ?? ""}`;

// Sets when the bots play, once something new asks them to.
export const planBots = (game: StoredGame, now: number, scale: number): void => {
  const step = botStepOf(game);
  if (step === game.botStep) return;
  game.botStep = step;
  const wanted =
    botIds(game).length > 0 &&
    ((game.phase === "write" && (game.kind === "joke" || (["undercover", "guess"].includes(game.kind) && isBotId(game.turn ?? "")))) ||
      game.phase === "vote");
  game.botDueAt = wanted ? now + (1_500 + Math.random() * 3_500) * scale : null;
};

// The bots write silly things and vote at random.
export const botsPlay = (game: StoredGame, now: number, scale: number): void => {
  game.botDueAt = null;
  for (const bot of botIds(game)) {
    if (game.phase === "write" && game.kind === "joke")
      for (const entryId of game.tasks[bot] ?? []) say(game, bot, pickOne(HOUSE_JOKES), now, scale, entryId);
    // Undercover: a picture of the day, whatever the word. Without one, the turn passes.
    if (game.phase === "write" && game.kind === "undercover" && game.turn === bot) {
      const picture = game.stock.shift();
      const posted =
        picture !== undefined &&
        addEntry(game, { ...picture, id: `${picture.id}:${bot}:${game.round}`, ownerId: bot, caption: "", scene: null, textPlace: null }, now, scale);
      if (!posted) nextTurn(game, now, scale);
    }
    // Devine Vite: someone at random finds it, or the bot passes.
    if (game.phase === "write" && game.kind === "guess" && game.turn === bot) {
      const others = game.players.filter((id) => id !== bot);
      if (Math.random() < 0.25 || others.length === 0) pass(game, bot);
      else found(game, bot, pickOne(others), now, scale);
    }
    if (game.phase === "vote" && !sitsOut(game, bot) && !(bot in game.votes)) {
      const options = choices(game, bot);
      if (options.length > 0) vote(game, bot, pickOne(options), now, scale);
    }
  }
};

// Each player sees only what is theirs to see: nothing tells who sent what before the reveal.
export const gameView = (game: StoredGame, memberId: string): Game => {
  const byId = new Map(game.pool.map((entry) => [entry.id, entry]));
  const shown = game.phase === "reveal";
  const counts = tally(game.votes);
  const picture = (entryId: string | undefined): GameFile[] =>
    entryId ? (byId.get(entryId)?.files ?? []) : [];
  const plain = { scene: null, textPlace: null };
  // The passage only matters for the Doublage: the others leave it out.
  let entries: (Omit<GameEntry, "clipStartMs" | "durationMs"> & Partial<Pick<GameEntry, "clipStartMs" | "durationMs">>)[] = [];
  let myPicture: GameFile[] = [];

  const clip = (entry: StoredEntry) => ({ clipStartMs: entry.clipStartMs ?? 0, durationMs: entry.durationMs ?? 0 });

  if (game.kind === "dub" && game.phase !== "collect" && game.phase !== "lobby" && game.phase !== "done") {
    // The video of the round, then the dubs: only yours while recording, the one playing, then all of them.
    const video = byId.get(game.current[0] ?? "");
    const takes = takesOf(game).filter(
      (take) =>
        (game.phase === "write" && take.ownerId === memberId) ||
        (game.phase === "show" && take.id === game.showing) ||
        game.phase === "vote" ||
        game.phase === "reveal",
    );
    entries = [
      ...(video ? [{ id: video.id, ownerId: video.ownerId, files: video.files, caption: "", ...plain, votes: null, mine: video.ownerId === memberId, ...clip(video) }] : []),
      ...takes.map((take) => ({
        id: take.id,
        ownerId: take.ownerId,
        files: take.files,
        caption: "",
        ...plain,
        votes: shown ? (counts.get(take.ownerId) ?? 0) : null,
        mine: take.ownerId === memberId,
        ...(video ? clip(video) : { clipStartMs: 0, durationMs: 0 }),
      })),
    ];
  } else if (game.kind === "guess") {
    // The words written at the start, then what whoever speaks shows in round 3.
    if (game.phase === "collect")
      entries = (game.words[memberId] ?? []).map((word, index) => ({
        id: `${memberId}:${index}`,
        ownerId: memberId,
        files: [],
        caption: word,
        ...plain,
        votes: null,
        mine: true,
      }));
    else if (game.phase === "write")
      entries = game.current.flatMap((id) => {
        const entry = byId.get(id);
        return entry ? [{ id, ownerId: entry.ownerId, files: entry.files, caption: "", ...plain, votes: null, mine: entry.ownerId === memberId }] : [];
      });
  } else if (game.phase === "collect") {
    entries = sentBy(game, memberId).map((entry) => ({
      id: entry.id,
      ownerId: memberId,
      files: entry.files,
      caption: entry.caption,
      scene: entry.scene ?? null,
      textPlace: entry.textPlace ?? null,
      votes: null,
      mine: true,
      ...clip(entry),
    }));
  } else if (game.phase !== "done" && game.phase !== "lobby") {
    if (game.kind === "joke" && game.phase === "write") {
      // The pictures this player writes on, with what they wrote so far.
      entries = (game.tasks[memberId] ?? []).map((entryId) => ({
        id: entryId,
        ownerId: memberId,
        files: picture(entryId),
        caption: game.jokes[entryId]?.[memberId] ?? "",
        ...plain,
        votes: null,
        mine: true,
      }));
    }
    if (game.kind === "joke" && game.phase !== "write") {
      // The duel: the two jokes on the same picture.
      const entryId = game.current[0];
      entries = Object.entries(game.jokes[entryId ?? ""] ?? {}).map(([id, caption]) => ({
        id,
        ownerId: shown ? id : null,
        files: picture(entryId),
        caption,
        ...plain,
        votes: shown ? (counts.get(id) ?? 0) : null,
        mine: id === memberId,
      }));
    }
    if (game.kind === "undercover") {
      // Each picture as it comes, with who posted it. At the reveal, one more line per player with their votes.
      entries = game.pool.map(({ id, ownerId, files }) => ({
        id,
        ownerId,
        files,
        caption: "",
        ...plain,
        votes: null,
        mine: ownerId === memberId,
      }));
      if (shown)
        entries.push(
          ...game.players.map((id) => ({
            id,
            ownerId: id,
            files: [],
            caption: game.assign[id] ?? "",
            ...plain,
            votes: counts.get(id) ?? 0,
            mine: id === memberId,
          })),
        );
    }
    if (game.kind === "question" || game.kind === "who") {
      entries = game.current.flatMap((id) => {
        const entry = byId.get(id);
        if (!entry) return [];
        const right = Object.values(game.votes).filter(
          (choice) => choice === entry.ownerId,
        ).length;
        return [
          {
            id,
            ownerId: shown ? entry.ownerId : null,
            files: entry.files,
            caption: entry.caption,
            scene: entry.scene ?? null,
            textPlace: entry.textPlace ?? null,
            votes: shown
              ? game.kind === "who"
                ? right
                : (counts.get(id) ?? 0)
              : null,
            mine: entry.ownerId === memberId,
          },
        ];
      });
    }
  }

  return {
    id: game.id,
    kind: game.kind,
    starterName: game.starterName,
    players: game.players,
    scores: game.scores,
    phase: game.phase,
    round: game.round,
    rounds: game.rounds,
    endsAt: game.endsAt,
    prompt: game.prompt,
    entries: entries.map((entry) => ({ clipStartMs: 0, durationMs: 0, ...entry })),
    myPicture,
    mySent:
      game.kind === "guess"
        ? (game.words[memberId]?.length ?? 0)
        : game.kind === "dub" && game.phase === "write"
          ? takeBy(game, memberId) ? 1 : 0
          : sentBy(game, memberId).length,
    // Qui l'a envoyé: nobody sees who is done, only how many.
    // Meilleure blague: the two who don't vote are the authors, so only real votes show.
    acted: game.kind === "who" ? [] : game.kind === "joke" && game.phase === "vote" ? acted(game).filter((id) => id in game.votes) : acted(game),
    doneCount: acted(game).length,
    myChoice: game.votes[memberId] ?? null,
    answer: shown ? game.answer : null,
    reason: game.reason,
    chefId: game.chefId,
    ready: game.ready,
    waiting: game.waiting,
    bots: game.bots,
    voteStarted: game.voteStarted,
    turn: game.turn,
    // Undercover: nobody knows whether they are the one.
    iAmImpostor: false,
    myWord: game.kind === "undercover" && game.phase !== "lobby" ? (game.assign[memberId] ?? null) : null,
    wordPair: game.kind === "undercover" && (shown || game.phase === "done") && game.pair.length === 2 ? game.pair : null,
    spicy: game.spicy,
    showIndex:
      game.kind === "question" && game.phase === "write"
        ? game.pool.length - game.order.length
        : game.kind === "dub" && game.phase === "show"
          ? takesOf(game).length - game.pile.length
          : 0,
    showTotal: game.kind === "question" && game.phase === "write" ? game.pool.length : game.kind === "dub" && game.phase === "show" ? takesOf(game).length : 0,
    looks: game.kind === "dub" ? game.looks : {},
    chosenRounds: game.chosenRounds,
    preload: game.kind === "dub" && (game.phase === "write" || game.phase === "show") ? takesOf(game).flatMap(({ files }) => files) : [],
    iAmDone: game.finished.includes(memberId),
    secret: game.kind === "guess" && game.phase === "write" && game.turn === memberId ? (game.pile[0] ?? null) : null,
  };
};
