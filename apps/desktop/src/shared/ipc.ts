import type {
  Account,
  ApiErrorCode,
  FileKind,
  GuildSummary,
  MediaKind,
  MediaLink,
  Member,
  DubLook,
  Game,
  GameKind,
  GameReaction,
  Poll,
  SceneLayer,
  TextPlace,
} from '@livechatsbcb/protocol';

// The pages have no process: they read it from the browser.
export const ON_MAC = typeof process !== 'undefined' && process.platform ? process.platform === 'darwin' : navigator.userAgent.includes('Macintosh');

export const isNewerVersion = (candidate: string, current: string): boolean => {
  const [a, b] = [candidate, current].map((version) => version.split('.').map(Number));
  for (let index = 0; index < 3; index++) {
    if (a![index] !== b![index]) return a![index]! > b![index]!;
  }
  return false;
};

export type ConnectionStatus = 'connecting' | 'online' | 'reconnecting' | 'replaced' | 'party_full' | 'update_required';

export type PartyView = {
  partyId: string;
  // Either a private party with its code, or the party of a Discord server.
  code: string | null;
  guild: GuildSummary | null;
  memberId: string;
  members: MemberView[];
  connection: ConnectionStatus;
};

// bannedUntil on this PC's clock. Ignored: this PC doesn't show what they send. No end means until the app closes.
export type MemberView = Omit<Member, 'bannedUntil'> & { bannedUntil: number | null; ignored: { until: number | null } | null };

export type UpdateStatus =
  | { state: 'idle' }
  | { state: 'downloading'; version: string; percent: number }
  | { state: 'ready'; version: string }
  // On a Mac, a copy that isn't in Applications can't replace itself.
  | { state: 'manual'; version: string };

export type IgnoreChoice = '10min' | '1h' | 'close' | 'stop';

export type UpdateCheckOutcome = 'latest' | 'found' | 'failed' | 'unavailable';

// In percent of the screen, so a layout survives a change of resolution.
export type Zone = { x: number; y: number; w: number; h: number };
export type OverlayLayout = { profile: Zone; media: Zone; text: Zone };

export type Settings = {
  overlayEnabled: boolean;
  displayId: number | null;
  volume: number;
  muted: boolean;
  layout: OverlayLayout;
  launchAtStartup: boolean;
  // Only this window: what shows in game moves the same for everyone.
  reduceMotion: boolean;
  // Closing the window keeps the app running, which is worth explaining the first time and only then.
  backgroundHintShown: boolean;
  // Nothing shows and nothing is heard on this PC until it is turned off again.
  clean: boolean;
  // Null when another action took the key, or it was removed.
  cleanKey: string | null;
  skipKey: string | null;
  skipMineKey: string | null;
  wheelKey: string | null;
  speechEnabled: boolean;
  // Null: the voice Windows uses by default.
  speechVoice: string | null;
  // In percent of the normal speed.
  speechRate: number;
  // Cut on this PC after this long, for everyone who keeps the limit. Null: no limit.
  maxDurationSec: number | null;
  // By member. A time on this PC's clock, or null for until the app closes.
  ignored: Record<string, number | null>;
  // The notes were offered for this version. Null for someone who never had the choice yet.
  seenVersion: string | null;
  // A few words the others see beside this member's name.
  note: string;
  // A LiveChat key pressed while another one plays: it waits its turn, or takes the place of the one playing.
  keyWhilePlaying: 'wait' | 'replace';
  // Apps, by their process name in lower case, over which LiveChats never show on this PC.
  excludedApps: string[];
  // The bubbles of the first launch were seen, or skipped. Settings can show them again.
  tutorialDone: boolean;
  // The others see the name of the game being played, not just "En jeu".
  showGame: boolean;
  // Rain, smoke, lightning and shakes around the mascots of the party games.
  gameEffects: boolean;
};

export const DEFAULT_LAYOUT: OverlayLayout = {
  profile: { x: 2, y: 3, w: 34, h: 12 },
  media: { x: 20, y: 14, w: 60, h: 62 },
  text: { x: 5, y: 78, w: 90, h: 18 },
};

export const DEFAULT_SETTINGS: Settings = {
  overlayEnabled: true,
  displayId: null,
  volume: 100,
  muted: false,
  layout: DEFAULT_LAYOUT,
  launchAtStartup: true,
  reduceMotion: false,
  backgroundHintShown: false,
  clean: false,
  cleanKey: ON_MAC ? 'Ctrl+Alt+=' : 'Shift+F12',
  skipKey: ON_MAC ? 'Ctrl+Alt+-' : 'Shift+F11',
  skipMineKey: ON_MAC ? 'Ctrl+Alt+Shift+-' : 'Ctrl+Shift+F11',
  wheelKey: ON_MAC ? 'Ctrl+Alt+Space' : 'Ctrl+Shift+Space',
  tutorialDone: true,
  showGame: true,
  gameEffects: true,
  speechEnabled: true,
  speechVoice: null,
  speechRate: 100,
  maxDurationSec: 20,
  ignored: {},
  seenVersion: null,
  note: '',
  keyWhilePlaying: 'wait',
  excludedApps: [],
};

// The function keys of a Mac need fn as well, so it has its own keys.
export const WHEEL_SIZE = 8;
// A Mac keyboard says Option.
export const keyLabel = (key: string | null): string => {
  if (key === null) return 'Aucune';
  const named = key.replace('Space', 'Espace');
  return ON_MAC ? named.replace('Alt', 'Option') : named;
};
export type ShortcutView = { key: string; name: string };
export type ActionKey = 'cleanKey' | 'skipKey' | 'skipMineKey' | 'wheelKey';
// A key has one use: whatever had it gives it up, and is named so that nobody wonders.
export type KeyChange = { ok: true; took: string | null } | { ok: false };
export type WheelSlotView = { name: string } | null;
export type WheelView = { open: boolean; preview: boolean; slots: WheelSlotView[]; last: string | null };
export type WheelChoice = { kind: 'saved'; id: string } | { kind: 'file'; fileId: string; durationMs: number };
// Why this PC isn't showing what is playing for the others.
export type HiddenReason = 'clean' | 'ignored' | 'cut' | 'skipped';

export type DisplayView = { id: number; label: string };

export type PlaybackView = {
  hiddenForMe: HiddenReason | null;
  id: string;
  senderId: string;
  // Only for some of the party.
  whisper: boolean;
  senderName: string;
  senderAvatarUrl: string | null;
  kind: MediaKind;
  caption: string;
  // Where the sender moved the text. Null keeps it at this screen's usual place.
  textPlace: TextPlace | null;
  fileName: string | null;
  clipStartMs: number;
  durationMs: number;
  // On this PC's clock. Null while the party is still getting ready.
  startAt: number | null;
  // Null until the file has reached this PC.
  mediaUrl: string | null;
  // A sound played beside the picture. Beside a video it starts at 0, as the passage is the video's.
  hasSound: boolean;
  soundUrl: string | null;
  videoMuted: boolean;
  soundMuted: boolean;
  speak: boolean;
  // The advanced mode: what replaces the picture, each with its file. Null url until it has reached this PC.
  scene: SceneLayerView[] | null;
  // Played by the site's own player instead of a file.
  link: MediaLink | null;
};

export type BackdropView = { id: string; name: string; thumbnail: string };

export type SceneLayerView = Omit<SceneLayer, 'file'> & { kind: 'image' | 'video' | 'link'; url: string | null };

// Starred in the history, and kept on this PC for as long as the star stays.
export type FavoriteView = {
  id: string;
  name: string;
  kind: MediaKind;
  senderName: string;
  senderAvatarUrl: string | null;
  savedAt: number;
  thumbnailUrl: string | null;
};

export type UpcomingView = {
  id: string;
  senderName: string;
  kind: MediaKind;
  caption: string;
  fileName: string | null;
  replay: boolean;
  whisper: boolean;
};

export type QueueView = { current: PlaybackView | null; upcoming: UpcomingView[] };

export type HistoryView = {
  id: string;
  senderId: string;
  whisper: boolean;
  senderName: string;
  senderAvatarUrl: string | null;
  kind: MediaKind;
  caption: string;
  fileName: string | null;
  // On this PC's clock.
  playedAt: number;
  // Null until it is starred. Keeping says its files are on their way to this PC.
  favoriteId: string | null;
  keeping: boolean;
  // Nothing to keep on this PC: only the site has it.
  isLink: boolean;
  // The picture or video sent, while it is still on this PC.
  preview: { url: string; video: boolean } | null;
};

// Played again on this PC alone. Null playback while the file is on its way.
// endsAt on this PC's clock.
export type PollView = Poll;

// A file of a game, once it is on this PC. Null url while it is on its way.
export type GameFileView = { id: string; name: string; kind: FileKind; url: string | null };
// endsAt on this PC's clock.
export type GameView = Omit<Game, 'entries' | 'myPicture'> & {
  entries: Array<Omit<Game['entries'][number], 'files'> & { files: GameFileView[] }>;
  myPicture: GameFileView[];
  // The files picked and still on their way to the game.
  sending: number;
};

// Undercover: « spicy » and « mild » switch the trash words on and off.
export type GameAction = 'join' | 'ready' | 'unready' | 'launch' | 'leave' | 'rematch' | 'done' | 'bot-add' | 'pass' | 'spicy' | 'mild';
// A reaction floating by for a few seconds.
export type GameReactionView = { id: number; memberId: string; emoji: GameReaction };
// A lobby someone opened, that this member has not joined: on screen, even in game, for a few seconds.
export type GameInviteView = { gameId: string; kind: GameKind; starterName: string };

export type LocalReplayView = { historyId: string; playback: PlaybackView | null };

export type DraftMedia = { name: string; size: number; kind: FileKind; previewUrl: string };
// A file of the advanced mode, which the window then points at.
export type SceneFile = DraftMedia & { id: string };
export type SceneResult = { ok: true; file: SceneFile } | { ok: false; error: 'cancelled' | 'unsupported' | 'empty' | 'not_found' };
export type EditedLayer = Omit<SceneLayer, 'file'> & { fileId: string };
export type SceneInput = {
  caption: string;
  clipStartMs: number;
  durationMs: number;
  videoMuted: boolean;
  soundMuted: boolean;
  speak: boolean;
  layers: EditedLayer[];
  soundId: string | null;
  // Where the text was moved to. Null where it usually is.
  textPlace: TextPlace | null;
  // Who it is whispered to. Empty for everybody.
  to: string[];
  link: MediaLink | null;
  // An answer to the question game, sent to it rather than to the party.
  game?: string | null;
};
export type LoadedScene = SceneInput & { files: SceneFile[] };
export type IncomingError = 'too_large' | 'empty' | 'unsupported' | 'too_many' | 'bad_link' | 'not_found' | 'link_waiting' | 'link_gone' | 'link_blocked';
// A video or a sound from a site, checked and ready to be prepared.
export type LinkDraft = Omit<MediaLink, 'volume'> & { startMs: number };
// What was pasted or came from Windows, ready in whichever editor is open.
export type IncomingResult = { ok: true; drafts: DraftMedia[] } | { ok: true; scene: SceneFile[] } | { ok: true; link: LinkDraft } | { ok: false; error: IncomingError };
export type ExternalFiles =
  | { mode: 'prepare'; result: IncomingResult }
  | { mode: 'send'; leader: { kind: DraftMedia['kind']; url: string } }
  | { mode: 'send'; error: IncomingError };
// What is being asked for: anything at first, then whichever of the two is still missing.
export type DraftSlot = 'picture' | 'sound';

export type ClipView = { id: string; url: string; path: string; starred: boolean; copiedAt: number; width: number; height: number };

export type LibraryFileView = {
  shortcut: string | null;
  id: string;
  url: string;
  name: string;
  size: number;
  kind: FileKind;
  modifiedAt: number;
  favorite: boolean;
  tags: string[];
  sentCount: number;
};

export type SavedView = {
  shortcut: string | null;
  id: string;
  name: string;
  caption: string;
  favorite: boolean;
  savedAt: number;
  kind: MediaKind;
  tags: string[];
  sentCount: number;
  files: Array<{ name: string; kind: FileKind; missing: boolean }>;
  thumbnailUrl: string | null;
};

export type LibraryView = {
  folders: Array<{ path: string; missing: boolean }>;
  files: LibraryFileView[];
  // Too many files in the folders: only the first ones are listed.
  truncated: boolean;
  saved: SavedView[];
};

// What a line of a right-click menu leaves to the window. The other lines are done by the app itself.
export type FileMenuAction = 'use' | 'send' | 'listen' | 'favorite' | 'rename' | 'trash' | 'shortcut';
export type SavedMenuAction = 'send' | 'edit' | 'relocate' | 'favorite' | 'shortcut';
export type RenameOutcome = 'renamed' | 'invalid' | 'exists' | 'not_found' | 'busy';

// A saved LiveChat put back in the editor.
export type LoadedDraft = {
  picture: DraftMedia | null;
  sound: DraftMedia | null;
  caption: string;
  clipStartMs: number;
  durationMs: number;
  videoMuted: boolean;
  soundMuted: boolean;
  speak: boolean;
};
// Paused: no connection for now, and it carries on by itself when it comes back.
export type UploadView = { name: string; percent: number; paused: boolean };

export type EditResult = { ok: true; draft: LoadedDraft } | { ok: true; scene: LoadedScene } | { ok: false };

export type AppState = {
  version: string;
  // Who just skipped for everybody. Not said to the one who did.
  skippedBy: string | null;
  wheel: WheelView;
  // While keys are only being tried: what was last heard, and nothing leaves.
  keyTest: { heard: string | null } | null;
  update: UpdateStatus;
  shortcuts: ShortcutView[];
  // Another app has these keys.
  unavailableKeys: string[];
  // Seconds before the app restarts to install an update. Null when it isn't about to.
  restartIn: number | null;
  // The last restart did not install the update: only the button tries again.
  updateFailed: boolean;
  whatsNew: boolean;
  account: Account | null;
  // Waiting for the browser to come back from Discord.
  loggingIn: boolean;
  // All the person's Discord servers. Null until the service has answered.
  guilds: GuildSummary[] | null;
  // Discord didn't answer, so the list may be short.
  guildsPartial: boolean;
  // The ones the person chose to use the app with, shown as round pictures on the side.
  addedGuilds: GuildSummary[];
  // A private party can be gone back to without typing its code again.
  hasPrivateParty: boolean;
  party: PartyView | null;
  // Why the last attempt at entering a server's party failed.
  joinError: ActionError | null;
  // Set when the service dropped this member, so the home screen can say why they are back on it.
  notice: 'session_expired' | 'guild_lost' | 'account_expired' | null;
  settings: Settings;
  displays: DisplayView[];
  overlayTest: boolean;
  queue: QueueView;
  history: HistoryView[];
  poll: PollView | null;
  game: GameView | null;
  gameReactions: GameReactionView[];
  gameInvite: GameInviteView | null;
  // Question débile: the answer on screen now, like a LiveChat, only for the players of the game.
  gameShow: PlaybackView | null;
  // Undercover or Devine Vite: it is this player's turn. On screen for a few seconds, even in game.
  turnNudge: { gameId: string; kind: GameKind } | null;
  // One of the excluded apps is in front: nothing shows or plays here until it isn't.
  excludedNow: boolean;
  favorites: FavoriteView[];
  localReplay: LocalReplayView | null;
  upload: UploadView | null;
};

export type ActionError = ApiErrorCode | 'network' | 'gave_up' | 'cancelled' | 'login_denied' | 'login_timeout';
export type ActionResult = { ok: true } | { ok: false; error: ActionError };

// Melody Tycoon: the server's answer is passed through as it is, the screen knows its shape.
export type MelodyRoute = 'view' | 'act' | 'preview' | 'covers';
export type MelodyCallResult = { ok: true; data: unknown } | { ok: false; error: ActionError };

export type GameSendResult = ActionResult | { ok: false; error: 'too_large' | 'empty' | 'unsupported' };
export type DubVideoChoice = { ok: true; ref: string; url: string; name: string; size: number } | { ok: false; error: 'cancelled' | 'not_found' | 'unsupported' | 'too_large' | 'empty' };

export type PickResult =
  | { ok: true; draft: DraftMedia }
  | { ok: false; error: 'cancelled' | 'too_large' | 'empty' | 'unsupported' };

export type SendMediaInput = {
  caption: string;
  clipStartMs: number;
  durationMs: number;
  videoMuted: boolean;
  soundMuted: boolean;
  speak: boolean;
  withPicture: boolean;
  withSound: boolean;
  link: MediaLink | null;
  to: string[];
};

export type SaveLiveChatInput = SendMediaInput & { name: string };

export const IpcChannel = {
  GetState: 'state:get',
  StateChanged: 'state:changed',
  Login: 'account:login',
  CancelLogin: 'account:cancel-login',
  Logout: 'account:logout',
  RefreshGuilds: 'guilds:refresh',
  SetGuilds: 'guilds:set',
  JoinGuild: 'guilds:join',
  ReturnToPrivateParty: 'party:return-private',
  CreateParty: 'party:create',
  JoinParty: 'party:join',
  RotateCode: 'party:rotate-code',
  LeaveParty: 'party:leave',
  Reconnect: 'party:reconnect',
  CopyCode: 'party:copy-code',
  PickMedia: 'media:pick',
  ClearDraft: 'media:clear-draft',
  SendMedia: 'media:send',
  CancelUpload: 'media:cancel-upload',
  PasteFiles: 'paste:files',
  PasteImage: 'paste:image',
  PasteLink: 'paste:link',
  SearchSoundCloud: 'links:search-soundcloud',
  LinkPicked: 'links:picked',
  ExternalFilesWaiting: 'external:waiting',
  TakeExternalFiles: 'external:take',
  SendExternalFiles: 'external:send',
  ShortcutFeedback: 'shortcut:feedback',
  SetClean: 'clean:set',
  SetActionKey: 'keys:set',
  ShowMemberMenu: 'member:menu',
  MelodyCall: 'melody:call',
  IgnoreMember: 'member:ignore',
  AssignFileShortcut: 'shortcut:assign-file',
  AssignSavedShortcut: 'shortcut:assign-saved',
  ClearShortcut: 'shortcut:clear',
  ChangeShortcutKey: 'shortcut:change-key',
  TestKeys: 'keys:test',
  ResetKeys: 'keys:reset',
  SetWheelSlot: 'wheel:set-slot',
  PreviewWheel: 'wheel:preview',
  PickWheel: 'wheel:pick',
  CloseWheel: 'wheel:close',
  WheelActivity: 'wheel:activity',
  SkipMedia: 'media:skip',
  SkipMediaForMe: 'media:skip-for-me',
  ScanLibrary: 'library:scan',
  AddLibraryFolder: 'library:add-folder',
  RemoveLibraryFolder: 'library:remove-folder',
  SetLibraryFavorite: 'library:set-favorite',
  SetLibraryTags: 'library:set-tags',
  UseLibraryFile: 'library:use-file',
  ClipboardList: 'clipboard:list',
  ClipboardUse: 'clipboard:use',
  ClipboardStar: 'clipboard:star',
  ClipboardRemove: 'clipboard:remove',
  ClipboardClear: 'clipboard:clear',
  ClipboardPause: 'clipboard:pause',
  ClipboardChanged: 'clipboard:changed',
  ShowLibraryFileMenu: 'library:file-menu',
  StartScene: 'scene:start',
  PickSceneFile: 'scene:pick-file',
  UseLibraryFileInScene: 'scene:use-library-file',
  ForgetSceneFile: 'scene:forget-file',
  SendScene: 'scene:send',
  SaveScene: 'scene:save',
  ShowSavedMenu: 'library:saved-menu',
  SendLibraryFile: 'library:send-file',
  RenameLibraryFile: 'library:rename-file',
  TrashLibraryFile: 'library:trash-file',
  SaveLiveChat: 'library:save',
  SendSaved: 'library:send-saved',
  EditSaved: 'library:edit-saved',
  EditHistory: 'history:edit',
  RelocateSaved: 'library:relocate-saved',
  SetSavedFavorite: 'library:set-saved-favorite',
  DeleteSaved: 'library:delete-saved',
  ReplayForAll: 'history:replay-for-all',
  ReplayForMe: 'history:replay-for-me',
  KeepHistory: 'history:keep',
  ReplayFavoriteForMe: 'history:replay-favorite-for-me',
  StopLocalReplay: 'history:stop-local-replay',
  SetSettings: 'settings:set',
  TestOverlay: 'overlay:test',
  CheckForUpdates: 'update:check',
  InstallUpdate: 'update:install',
  MarkNotesSeen: 'update:notes-seen',
  StashView: 'restart:stash-view',
  StashDraft: 'restart:stash-draft',
  TakeRestartStash: 'restart:take-stash',
  StartPoll: 'poll:start',
  ListApps: 'apps:list',
  VotePoll: 'poll:vote',
  StartGame: 'game:start',
  GameSay: 'game:say',
  GameRemoveBot: 'game:remove-bot',
  GameFound: 'game:found',
  SendGameKept: 'game:send-kept',
  GameVote: 'game:vote',
  StopGame: 'game:stop',
  GameAction: 'game:action',
  GameReact: 'game:react',
  ListBackdrops: 'backdrop:list',
  ChooseBackdrop: 'backdrop:choose',
  SendGameFiles: 'game:send-files',
  SendGamePaste: 'game:send-paste',
  SendGameText: 'game:send-text',
  GameLook: 'game:look',
  GameRounds: 'game:rounds',
  ChooseDubVideo: 'game:choose-dub-video',
  SendDubVideo: 'game:send-dub-video',
  SendDubTake: 'game:send-dub-take',
  AskMicrophone: 'game:ask-microphone',
  SoundLevel: 'stage:sound-level',
  LiveLevel: 'live:level',
} as const;

export type LiveChatApi = {
  getState(): Promise<AppState>;
  onState(listener: (state: AppState) => void): () => void;
  login(): Promise<ActionResult>;
  cancelLogin(): Promise<void>;
  logout(): Promise<void>;
  refreshGuilds(): Promise<void>;
  setGuilds(guildIds: string[]): Promise<ActionResult>;
  joinGuild(guildId: string): Promise<ActionResult>;
  returnToPrivateParty(): Promise<ActionResult>;
  createParty(): Promise<ActionResult>;
  joinParty(code: string): Promise<ActionResult>;
  rotateCode(): Promise<ActionResult>;
  leaveParty(): Promise<ActionResult>;
  reconnect(): Promise<void>;
  copyCode(): Promise<void>;
  pickMedia(slot?: DraftSlot): Promise<PickResult>;
  clearDraft(slot: DraftSlot): Promise<void>;
  sendMedia(input: SendMediaInput): Promise<ActionResult>;
  cancelUpload(): Promise<void>;
  skipMedia(mediaId: string): Promise<void>;
  skipMediaForMe(mediaId: string): Promise<void>;
  scanLibrary(): Promise<LibraryView>;
  // Null when the person changed their mind.
  addLibraryFolder(): Promise<LibraryView | null>;
  removeLibraryFolder(path: string): Promise<LibraryView>;
  setLibraryFavorite(fileId: string, favorite: boolean): Promise<LibraryView>;
  // A file of the folders, or a saved LiveChat.
  setLibraryTags(target: { fileId: string } | { savedId: string }, tags: string[]): Promise<LibraryView>;
  useLibraryFile(fileId: string): Promise<{ ok: true; draft: DraftMedia } | { ok: false }>;
  // The pictures copied while the app ran. They stay on this PC.
  listClipboard(): Promise<{ items: ClipView[]; paused: boolean }>;
  // Into the LiveChat being prepared, as if it had just been pasted.
  useClipboardImage(id: string, advanced: boolean): Promise<IncomingResult>;
  starClipboardImage(id: string, starred: boolean): Promise<void>;
  removeClipboardImage(id: string): Promise<void>;
  clearClipboard(): Promise<void>;
  pauseClipboard(paused: boolean): Promise<void>;
  onClipboardChanged(listener: () => void): () => void;
  startScene(): Promise<SceneFile[]>;
  pickSceneFile(wanted?: 'picture' | 'sound'): Promise<SceneResult>;
  useLibraryFileInScene(fileId: string): Promise<SceneResult>;
  forgetSceneFile(id: string): Promise<void>;
  sendScene(input: SceneInput): Promise<ActionResult>;
  saveScene(input: SceneInput & { name: string }): Promise<ActionResult>;
  showLibraryFileMenu(fileId: string, canSend: boolean): Promise<{ action: FileMenuAction | null; library?: LibraryView; missing?: true }>;
  showSavedMenu(savedId: string, canSend: boolean): Promise<{ action: SavedMenuAction | null; library?: LibraryView }>;
  sendLibraryFile(fileId: string, durationMs: number): Promise<ActionResult>;
  renameLibraryFile(fileId: string, name: string): Promise<{ outcome: RenameOutcome; library: LibraryView }>;
  trashLibraryFile(fileId: string): Promise<{ outcome: 'trashed' | 'cancelled' | 'busy'; library: LibraryView }>;
  saveLiveChat(input: SaveLiveChatInput): Promise<ActionResult>;
  sendSaved(savedId: string): Promise<ActionResult>;
  editSaved(savedId: string): Promise<EditResult>;
  editHistory(historyId: string): Promise<EditResult>;
  relocateSaved(savedId: string): Promise<{ outcome: 'found' | 'cancelled' | 'wrong_file'; library: LibraryView }>;
  setSavedFavorite(savedId: string, favorite: boolean): Promise<LibraryView>;
  deleteSaved(savedId: string): Promise<LibraryView>;
  replayForAll(historyId: string): Promise<ActionResult>;
  replayForMe(historyId: string): Promise<ActionResult>;
  keepHistory(historyId: string): Promise<ActionResult>;
  replayFavoriteForMe(savedId: string): Promise<ActionResult>;
  stopLocalReplay(): Promise<void>;
  setSettings(change: Partial<Settings>): Promise<void>;
  testOverlay(): Promise<void>;
  pathForFile(file: File): string;
  pasteFiles(paths: string[], advanced: boolean): Promise<IncomingResult>;
  pasteImage(bytes: Uint8Array, contentType: string, name: string, advanced: boolean): Promise<IncomingResult>;
  pasteLink(url: string, advanced: boolean): Promise<IncomingResult>;
  searchSoundCloud(query: string): Promise<void>;
  onLinkPicked(listener: (result: IncomingResult) => void): () => void;
  onExternalFiles(listener: () => void): () => void;
  takeExternalFiles(advanced: boolean): Promise<ExternalFiles | null>;
  sendExternalFiles(durationMs: number): Promise<ActionResult>;
  onShortcutFeedback(listener: (sent: boolean) => void): () => void;
  setClean(clean: boolean): Promise<void>;
  setActionKey(which: ActionKey, key: string | null): Promise<KeyChange>;
  showMemberMenu(memberId: string): Promise<IgnoreChoice | null>;
  melody(guildId: string, route: MelodyRoute, body?: unknown): Promise<MelodyCallResult>;
  ignoreMember(memberId: string, choice: IgnoreChoice): Promise<void>;
  assignFileShortcut(fileId: string, key: string, durationMs: number): Promise<{ library: LibraryView; change: KeyChange }>;
  assignSavedShortcut(savedId: string, key: string): Promise<{ library: LibraryView; change: KeyChange }>;
  changeShortcutKey(key: string, next: string): Promise<KeyChange>;
  testKeys(on: boolean): Promise<void>;
  resetKeys(): Promise<void>;
  setWheelSlot(index: number, choice: WheelChoice | null): Promise<void>;
  previewWheel(): Promise<void>;
  pickWheel(index: number): Promise<void>;
  closeWheel(): Promise<void>;
  wheelActivity(): Promise<void>;
  clearShortcut(key: string): Promise<void>;
  checkForUpdates(): Promise<UpdateCheckOutcome>;
  installUpdate(): Promise<void>;
  markNotesSeen(): Promise<void>;
  stashView(view: string): Promise<void>;
  stashDraft(advanced: boolean, input: unknown): Promise<void>;
  startPoll(question: string, options: string[]): Promise<boolean>;
  listApps(): Promise<Array<{ name: string; title: string }>>;
  votePoll(pollId: string, choice: number): Promise<void>;
  startGame(kind: GameKind): Promise<void>;
  // On the jokes, which picture it is written on.
  gameSay(gameId: string, text: string, entryId?: string): Promise<boolean>;
  removeGameBot(gameId: string, botId: string): Promise<void>;
  // Devine Vite: whoever speaks says who found the word.
  gameFound(gameId: string, finderId: string): Promise<void>;
  // A picture of the library, or one copied earlier, sent to the game.
  sendGameKept(gameId: string, from: 'library' | 'clipboard', id: string): Promise<GameSendResult>;
  gameVote(gameId: string, choice: string): Promise<void>;
  stopGame(gameId: string): Promise<void>;
  gameAction(gameId: string, action: GameAction): Promise<void>;
  gameReact(gameId: string, emoji: GameReaction): Promise<void>;
  // The open windows that can sit behind the advanced editor, then the one about to be captured.
  listBackdrops(): Promise<BackdropView[]>;
  chooseBackdrop(id: string): Promise<void>;
  // Opens the file picker: pictures for the jokes and the impostor, any LiveChat otherwise.
  sendGameFiles(gameId: string): Promise<GameSendResult>;
  // Files with a place on disk, or a picture copied from somewhere.
  sendGamePaste(gameId: string, paths: string[] | null, bytes: Uint8Array | null, contentType: string, name: string): Promise<GameSendResult>;
  sendGameText(gameId: string, text: string): Promise<ActionResult>;
  // Doublage: the player's character, the video chosen (seen here first, to pick the passage), then sent with it, and a dub.
  gameLook(gameId: string, look: DubLook): Promise<void>;
  // Doublage: how many videos are played, 0 for all of them.
  gameRounds(gameId: string, rounds: number): Promise<void>;
  chooseDubVideo(from: 'pc' | 'library', id?: string): Promise<DubVideoChoice>;
  sendDubVideo(gameId: string, ref: string, clipStartMs: number, durationMs: number): Promise<GameSendResult>;
  sendDubTake(gameId: string, bytes: Uint8Array): Promise<GameSendResult>;
  // A Mac asks once whether the app may use the microphone.
  askMicrophone(): Promise<boolean>;
  // From the overlay: how loud what is playing is, from 0 to 1.
  reportLevel(level: number): void;
  onLiveLevel(listener: (level: number) => void): () => void;
  takeRestartStash(): Promise<{ view: string | null; loaded: { draft: LoadedDraft } | { scene: LoadedScene } | null }>;
};
