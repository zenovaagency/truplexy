/**
 * What the API's trial guard knows about this browser, sent as
 * X-Truplexy-Device on the billing calls: "<device id>.<fingerprint>".
 *
 * - The device ID is a random UUID kept in local storage and in a first-party
 *   cookie; when one of them is cleared the other puts it back.
 * - The fingerprint is a SHA-256 of traits of the browser and the machine
 *   that don't change with a browser update (screen, GPU, time zone, fonts, a
 *   canvas drawing). It survives clearing site data, and two identical
 *   devices can share it, so the API only uses it to withhold a trial at
 *   checkout, never to cancel one.
 *
 * The API stores only keyed hashes of both, to stop free trials being
 * claimed twice (see the privacy policy). Nothing here is sent anywhere else.
 * Every step is best effort: a part that can't be worked out is left empty.
 */

const STORAGE_KEY = 'tpx_device';
const COOKIE = 'tpx_did';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function readCookie(): string | null {
  try {
    const match = document.cookie.split('; ').find((part) => part.startsWith(`${COOKIE}=`));
    return match ? decodeURIComponent(match.slice(COOKIE.length + 1)) : null;
  } catch {
    return null;
  }
}

function writeCookie(id: string) {
  try {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    // 400 days, the most browsers keep a cookie.
    document.cookie = `${COOKIE}=${encodeURIComponent(id)}; Max-Age=34560000; Path=/; SameSite=Lax${secure}`;
  } catch {
    /* cookies blocked */
  }
}

function readStorage(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStorage(id: string) {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    /* storage blocked */
  }
}

/** This browser's device ID, made on first use. '' when it can't be made. */
export function deviceId(): string {
  const stored = [readStorage(), readCookie()].find((v): v is string => !!v && UUID.test(v));
  let id = stored;
  if (!id) {
    try {
      id = crypto.randomUUID().toLowerCase();
    } catch {
      return '';
    }
  }
  // Keep both copies, so clearing one doesn't change the ID.
  if (readStorage() !== id) writeStorage(id);
  if (readCookie() !== id) writeCookie(id);
  return id;
}

/** Fonts whose presence differs between machines. */
const FONTS = [
  'Arial Black', 'Arial Narrow', 'Bahnschrift', 'Calibri', 'Cambria', 'Candara', 'Comic Sans MS', 'Consolas', 'Constantia',
  'Corbel', 'Courier New', 'Franklin Gothic Medium', 'Futura', 'Garamond', 'Geneva', 'Georgia', 'Gill Sans', 'Helvetica Neue',
  'Impact', 'Lucida Console', 'Lucida Grande', 'Menlo', 'Monaco', 'Optima', 'Palatino', 'Segoe UI', 'SF Pro Text', 'Tahoma',
  'Trebuchet MS', 'Ubuntu', 'Verdana', 'Noto Sans', 'Roboto', 'DejaVu Sans', 'Liberation Sans',
];

function fonts(): string {
  try {
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return '';
    const sample = 'mmmmmmmmmmlli1WQ@#';
    const width = (font: string) => {
      ctx.font = `72px ${font}`;
      return ctx.measureText(sample).width;
    };
    const bases = ['monospace', 'serif', 'sans-serif'].map((b) => [b, width(b)] as const);
    return FONTS.filter((f) => bases.some(([b, w]) => width(`'${f}', ${b}`) !== w)).join(',');
  } catch {
    return '';
  }
}

function canvasDrawing(): string {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 60;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#f60';
    ctx.fillRect(100, 1, 62, 20);
    ctx.fillStyle = '#069';
    ctx.font = '15px Arial';
    ctx.fillText('Truplexy, trial 1 \u{1F44B}', 2, 15);
    ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
    ctx.font = '18px Times New Roman';
    ctx.fillText('Truplexy, trial 1 \u{1F44B}', 4, 45);
    ctx.globalCompositeOperation = 'multiply';
    ctx.beginPath();
    ctx.arc(50, 30, 20, 0, Math.PI * 2);
    ctx.fillStyle = 'rgb(255, 0, 255)';
    ctx.fill();
    return canvas.toDataURL();
  } catch {
    return '';
  }
}

function webgl(): string {
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    if (!gl) return '';
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const vendor = info ? gl.getParameter(info.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
    const renderer = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return `${vendor}|${renderer}|${gl.getParameter(gl.MAX_TEXTURE_SIZE)}`;
  } catch {
    return '';
  }
}

/** The traits hashed into the fingerprint. Exported for tests. */
export function traits(): Record<string, unknown> {
  const nav = navigator as Navigator & { deviceMemory?: number; userAgentData?: { platform?: string } };
  const screenSize = typeof screen === 'undefined' ? [] : [screen.width, screen.height].sort((a, b) => a - b);
  let timeZone = '';
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    /* no Intl */
  }
  return {
    platform: nav.userAgentData?.platform ?? nav.platform ?? '',
    cores: nav.hardwareConcurrency ?? 0,
    memory: nav.deviceMemory ?? 0,
    touch: nav.maxTouchPoints ?? 0,
    languages: [...(nav.languages ?? [])].join(','),
    screen: screenSize.join('x'),
    depth: typeof screen === 'undefined' ? 0 : screen.colorDepth,
    ratio: typeof devicePixelRatio === 'undefined' ? 0 : Math.round(devicePixelRatio * 100) / 100,
    timeZone,
    webgl: webgl(),
    canvas: canvasDrawing(),
    fonts: fonts(),
  };
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

let fingerprint: Promise<string> | null = null;

/** The browser fingerprint, worked out once per page load. '' when it can't be. */
export function browserFingerprint(): Promise<string> {
  fingerprint ??= sha256(JSON.stringify(traits())).catch(() => '');
  return fingerprint;
}

/** The X-Truplexy-Device header value, or '' when there is nothing to send. */
export async function deviceHeader(): Promise<string> {
  const [id, fp] = [deviceId(), await browserFingerprint()];
  return id || fp ? `${id}.${fp}` : '';
}

/** Headers for a billing call: X-Truplexy-Device when there is one. */
export async function deviceHeaders(): Promise<Record<string, string>> {
  const value = await deviceHeader();
  return value ? { 'X-Truplexy-Device': value } : {};
}
