import { release } from 'node:os';
import { join } from 'node:path';
import { BrowserWindow, desktopCapturer, nativeImage, nativeTheme, screen, session, shell, type NativeImage } from 'electron';
import { APP_ORIGIN } from './app-protocol';
import { findLink } from '../shared/links';
import iconPath from '../renderer/src/assets/logo.png?asset';

const TIKTOK_ORIGIN = 'https://www.tiktok.com/';
const APP_IDENTITY = 'https://livechatsbcb-party.livechatsbcb-party.workers.dev/';
const SEARCH_TITLE = 'SoundCloud : clique sur le titre d’un son pour le choisir';

const devServerUrl = process.env['ELECTRON_RENDERER_URL'];

const pageUrl = (page: 'control' | 'stage'): string =>
  devServerUrl ? `${devServerUrl}/${page}.html` : `${APP_ORIGIN}/${page}.html`;

export const isOwnPage = (url: string): boolean => {
  try {
    const { origin, protocol, host } = new URL(url);
    if (devServerUrl) return origin === new URL(devServerUrl).origin;
    return `${protocol}//${host}` === APP_ORIGIN;
  } catch {
    return false;
  }
};

export const openInBrowser = (url: string): void => {
  try {
    const { protocol } = new URL(url);
    if (protocol === 'https:' || protocol === 'http:') void shell.openExternal(url);
  } catch {
    // Not a URL: nothing to open.
  }
};

const RELOAD_AFTER_CRASH_MS = 1_000;

const lockDown = (window: BrowserWindow): void => {
  // The page can be taken down by the graphics driver or by Windows short of memory: it comes back by itself.
  window.webContents.on('render-process-gone', (_event, { reason }) => {
    if (reason === 'clean-exit') return;
    console.error('A page stopped:', reason);
    setTimeout(() => {
      if (!window.isDestroyed()) window.webContents.reload();
    }, RELOAD_AFTER_CRASH_MS);
  });
  window.removeMenu();
  window.webContents.setWindowOpenHandler(({ url }) => {
    openInBrowser(url);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (!isOwnPage(url)) event.preventDefault();
  });
  window.webContents.on('will-attach-webview', (event) => event.preventDefault());
};

// The app's own page may capture a window, and only the one just chosen in it: see allowBackdropCapture.
const ownCapture = (permission: string, url: string): boolean => permission === 'display-capture' && isOwnPage(url);

// The Doublage records a voice: the app's own page may use the microphone, never the camera.
const ownMicrophone = (permission: string, url: string, mediaTypes: string[] | undefined): boolean =>
  permission === 'media' && isOwnPage(url) && (mediaTypes === undefined || mediaTypes.every((type) => type === 'audio'));

export const denyAllPermissions = (): void => {
  session.defaultSession.setPermissionRequestHandler((contents, permission, callback, details) => {
    const url = contents.getURL();
    const mediaTypes = 'mediaTypes' in details ? (details.mediaTypes as string[] | undefined) : undefined;
    callback(ownCapture(permission, url) || ownMicrophone(permission, url, mediaTypes));
  });
  // TikTok's player breaks when it is told everything is refused. Being asked for anything real still goes above.
  session.defaultSession.setPermissionCheckHandler(
    (contents, permission, origin, details) =>
      origin === TIKTOK_ORIGIN ||
      ownCapture(permission, contents?.getURL() ?? '') ||
      (permission === 'media' && details.mediaType !== 'video' && isOwnPage(contents?.getURL() ?? '')),
  );
};

// A window chosen to sit behind the advanced editor. Only shown on this PC, never sent.
let backdropSource: string | null = null;

// A game in true full screen comes out black: it is better left out of the list than shown as nothing.
const looksBlack = (image: NativeImage): boolean => {
  if (image.isEmpty()) return true;
  const pixels = image.toBitmap();
  let lit = 0;
  let seen = 0;
  for (let index = 0; index < pixels.length; index += 4 * 37) {
    seen += 1;
    if (Math.max(pixels[index]!, pixels[index + 1]!, pixels[index + 2]!) > 24) lit += 1;
  }
  return seen === 0 || lit / seen < 0.02;
};

export const listBackdropWindows = async (own: BrowserWindow[]): Promise<Array<{ id: string; name: string; thumbnail: string }>> => {
  const ownIds = new Set(own.filter((window) => !window.isDestroyed()).map((window) => window.getMediaSourceId()));
  const sources = await desktopCapturer.getSources({ types: ['window'], thumbnailSize: { width: 320, height: 180 } });
  return sources
    .filter(({ id, name, thumbnail }) => !ownIds.has(id) && name.trim() !== '' && !looksBlack(thumbnail))
    .map(({ id, name, thumbnail }) => ({ id, name, thumbnail: thumbnail.toDataURL() }));
};

export const chooseBackdrop = (id: string): void => {
  backdropSource = id;
};

// Only the window just chosen in the app, once: no page can ask for the screen by itself.
export const allowBackdropCapture = (): void => {
  session.defaultSession.setDisplayMediaRequestHandler(
    (request, callback) => {
      const id = backdropSource;
      backdropSource = null;
      if (!id || !isOwnPage(request.frame?.url ?? '')) {
        callback({});
        return;
      }
      void desktopCapturer
        .getSources({ types: ['window'], thumbnailSize: { width: 0, height: 0 } })
        .then((sources) => {
          const source = sources.find((one) => one.id === id);
          callback(source ? { video: source } : {});
        })
        .catch(() => callback({}));
    },
    { useSystemPicker: false },
  );
};

// YouTube's player refuses to work unless it is told who it is playing for, and a page of the app sends nothing.
export const introduceToPlayers = (): void => {
  session.defaultSession.webRequest.onBeforeSendHeaders({ urls: ['https://www.youtube.com/embed/*'] }, ({ requestHeaders }, callback) =>
    callback({ requestHeaders: { ...requestHeaders, Referer: APP_IDENTITY } }),
  );
};

const SOUNDCLOUD_HOST = /(^|\.)soundcloud\.com$/;
let searchWindow: BrowserWindow | null = null;

// The site's own search, in a window of its own, as its results can only be had with a paid account otherwise.
export const openSoundCloudSearch = (query: string, onSound: (url: string) => void): void => {
  searchWindow?.destroy();
  const window = new BrowserWindow({
    width: 960,
    height: 720,
    title: SEARCH_TITLE,
    icon: nativeImage.createFromPath(iconPath),
    backgroundColor: '#111111',
    webPreferences: { partition: 'persist:soundcloud', contextIsolation: true, sandbox: true, nodeIntegration: false, webSecurity: true },
  });
  searchWindow = window;
  window.removeMenu();
  window.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  window.on('page-title-updated', (event) => event.preventDefault());
  window.on('closed', () => {
    if (searchWindow === window) searchWindow = null;
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    openInBrowser(url);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (!SOUNDCLOUD_HOST.test(new URL(url).hostname)) event.preventDefault();
  });
  window.webContents.on('will-attach-webview', (event) => event.preventDefault());
  const onPage = (url: string) => {
    if (findLink(url)?.found !== 'site') return;
    onSound(url);
    window.destroy();
  };
  window.webContents.on('did-navigate', (_event, url) => onPage(url));
  window.webContents.on('did-navigate-in-page', (_event, url) => onPage(url));
  void window.loadURL(`https://soundcloud.com/search/sounds?q=${encodeURIComponent(query)}`);
};

const secureWebPreferences = {
  preload: join(__dirname, '../preload/index.js'),
  contextIsolation: true,
  sandbox: true,
  nodeIntegration: false,
  webSecurity: true,
};

// Windows draws the blurred desktop behind the page from Windows 11 22H2 on. Older ones keep an opaque background.
const canSeeThrough = (): boolean =>
  process.platform === 'win32' && Number(release().split('.')[2]) >= 22621;

export type StartMode = 'shown' | 'inactive' | 'hidden';

export const createControlWindow = (startMode: StartMode): BrowserWindow => {
  const { workAreaSize } = screen.getPrimaryDisplay();
  const seeThrough = canSeeThrough();
  // The blur follows the theme of Windows, and this page is dark whatever that theme is.
  if (seeThrough) nativeTheme.themeSource = 'dark';
  const window = new BrowserWindow({
    width: Math.min(1120, workAreaSize.width),
    height: Math.min(720, workAreaSize.height),
    minWidth: 940,
    minHeight: 620,
    show: false,
    title: 'LiveChatSBCB',
    icon: nativeImage.createFromPath(iconPath),
    backgroundColor: seeThrough ? '#00000000' : '#100919',
    ...(seeThrough ? { backgroundMaterial: 'acrylic' as const } : {}),
    // The page goes all the way up, and Windows keeps drawing its own buttons on top of it.
    titleBarStyle: 'hidden',
    ...(process.platform === 'darwin' ? {} : { titleBarOverlay: { color: '#00000000', symbolColor: '#f4f4f5', height: 40 } }),
    webPreferences: secureWebPreferences,
  });
  lockDown(window);
  window.once('ready-to-show', () => {
    if (startMode === 'shown') window.show();
    // Back from an update over a game: on screen as before, without taking the game's focus.
    else if (startMode === 'inactive') window.showInactive();
  });
  void window.loadURL(`${pageUrl('control')}${seeThrough ? '?see-through' : ''}`);
  return window;
};

export const placeOverlay = (window: BrowserWindow, displayId: number | null): void => {
  const display = screen.getAllDisplays().find(({ id }) => id === displayId) ?? screen.getPrimaryDisplay();
  // One pixel short of the full screen: Windows takes a topmost window covering a whole monitor for a fullscreen app,
  // and would hide the taskbar and silence notifications because of it.
  window.setBounds({ ...display.bounds, height: display.bounds.height - 1 });
};

export const createStageWindow = (displayId: number | null): BrowserWindow => {
  const window = new BrowserWindow({
    show: false,
    title: 'LiveChatSBCB — Scène',
    transparent: true,
    backgroundColor: '#00000000',
    frame: false,
    hasShadow: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    // Never takes the keyboard from the game, and has no place in the taskbar or in Alt+Tab.
    focusable: false,
    skipTaskbar: true,
    // The only kind of window a Mac lets float over another app in full screen.
    ...(process.platform === 'darwin' ? { type: 'panel' } : {}),
    webPreferences: {
      ...secureWebPreferences,
      // Medias must start on the shared timeline, with no click in this window.
      autoplayPolicy: 'no-user-gesture-required',
      // The page gets ready while the window is hidden, and its timers must stay on time.
      backgroundThrottling: false,
    },
  });
  // Clicks go through to whatever is underneath.
  window.setIgnoreMouseEvents(true);
  window.setAlwaysOnTop(true, 'screen-saver');
  // A Mac game in full screen lives in its own space: the overlay has to be in that one too.
  if (process.platform === 'darwin') window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true });
  placeOverlay(window, displayId);
  lockDown(window);
  void window.loadURL(pageUrl('stage'));
  return window;
};
