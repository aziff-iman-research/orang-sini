// How the town is drawn. WebGL where it works; where a browser hands over a context that is lost or
// never arrives (seen in Firefox on an iPhone), the page loads once more and draws on a plain canvas.
// Plain drawing has no tints, so the market's dusk and the night after the report are left out.
import Phaser from 'phaser';

const FLAG = 'orang-sini-plain';
const BOOT_MS = 12_000, LOST_MS = 1_500;

const asked = new URLSearchParams(location.search).get('draw');

function remembered(): boolean {
  try { return sessionStorage.getItem(FLAG) === '1'; } catch { return false; }
}

/** True when this page draws on a plain canvas. `?draw=plain` and `?draw=webgl` choose by hand. */
export let plain = asked === 'plain' || (asked !== 'webgl' && remembered());

export const renderType = plain ? Phaser.CANVAS : Phaser.AUTO;

/** How lamplight is laid on. Adding light needs WebGL: on a plain canvas it bleaches whatever is drawn next. */
export let GLOW = plain ? Phaser.BlendModes.NORMAL : Phaser.BlendModes.ADD;

/** Where a browser has no WebGL at all, the engine takes a plain canvas without saying so. */
function noteRenderer(game: Phaser.Game): void {
  if (!plain && game.renderer?.type === Phaser.CANVAS) {
    plain = true;
    GLOW = Phaser.BlendModes.NORMAL;
  }
  document.documentElement.dataset.draw = plain ? 'plain' : 'webgl';
}

/** Loads the page again to draw plainly. Does nothing when it already does, or when WebGL was asked for by hand. */
export function fallBack(): void {
  if (plain || asked === 'webgl') return;
  try {
    sessionStorage.setItem(FLAG, '1');
    location.reload();
  } catch {
    // Nowhere to remember the choice: carry it in the address instead.
    const to = new URL(location.href);
    to.searchParams.set('draw', 'plain');
    location.replace(to);
  }
}

/**
 * Watches for the three ways WebGL lets the town down: an error or a long silence before the game
 * is ready, and a context that is lost and does not come back. Returns what to call once the art is in.
 */
export function watchDrawing(game: Phaser.Game): () => void {
  document.documentElement.dataset.draw = plain ? 'plain' : 'webgl';
  if (plain) return () => noteRenderer(game);
  let ready = false, drew = false;
  const lost = () => {
    const gl = (game.renderer as Phaser.Renderer.WebGL.WebGLRenderer | undefined)?.gl;
    return !!gl && gl.isContextLost();
  };
  game.events.once(Phaser.Core.Events.POST_RENDER, () => { drew = true; });
  const downloading = () => !!game.scene?.getScene('Boot')?.load?.isLoading();

  const early = () => { if (!ready) fallBack(); };
  window.addEventListener('error', early);
  let slow = 0;
  const wait = () => {
    slow = window.setTimeout(() => {
      // A slow connection is not a fault in the drawing: while frames are drawn and files are on their way, wait.
      if (drew && !lost() && downloading()) wait();
      else early();
    }, BOOT_MS);
  };
  wait();

  /** A hidden tab may lose its context and be given it back; only a loss in view counts. */
  const check = () => {
    if (document.hidden) return;
    window.setTimeout(() => { if (!document.hidden && lost()) fallBack(); }, LOST_MS);
  };
  const listen = () => game.canvas?.addEventListener('webglcontextlost', check);
  if (game.canvas) listen(); else game.events.once(Phaser.Core.Events.READY, listen);
  document.addEventListener('visibilitychange', () => { if (lost()) check(); });

  return () => {
    ready = true;
    window.clearTimeout(slow);
    window.removeEventListener('error', early);
    noteRenderer(game);
    if (lost()) check();
  };
}
