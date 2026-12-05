/**
 * Interview portraits, 48x48: head and shoulders on transparency, lit from the upper left.
 * Each part is drawn on its own layer, outlined, and laid over the last. Every face is built
 * from the same eyes, nose and mouth; people differ by skin tone, hair, build and clothes.
 */
import { Canvas, inEllipse } from './canvas.ts';
import { PEOPLE, type Person } from './people.ts';

export const PORTRAIT = 48;
export const PORTRAIT_COLUMNS = 4;

const CX = 24;
const layer = () => new Canvas(PORTRAIT, PORTRAIT);

function geometry(p: Person) {
  const rx = 11 + p.build * 0.8;
  const top = 1 - p.height;
  return { rx, ry: 12.5, cy: 20 + top, shoulder: 18 + p.build * 3 };
}
type Geometry = ReturnType<typeof geometry>;

/** Face outline: round above, narrowing to a soft chin. */
function faceShape({ rx, ry, cy }: Geometry) {
  return (x: number, y: number) => {
    const dy = y - cy;
    const half = dy <= 0 ? rx : rx * (1 - 0.16 * (dy / ry) ** 2);
    return inEllipse(CX, cy, half, ry)(x, y);
  };
}

/** Hair or cloth that falls behind the head and shoulders. */
function behind(p: Person, g: Geometry): Canvas {
  const c = layer();
  const { rx, cy } = g;
  if (p.hair === 'long') {
    c.poly([[CX - rx - 3, cy - 4], [CX + rx + 3, cy - 4], [CX + rx + 5, 40], [CX + rx - 2, 43], [CX - rx + 2, 43], [CX - rx - 5, 40]], p.hairColour);
  }
  if (p.hair === 'ponytail') {
    c.ellipse(CX + rx + 2, cy + 6, 5, 11, p.hairColour);
    c.ellipse(CX + rx + 3, cy + 15, 3.5, 6, p.hairColour);
    c.line(Math.round(CX + rx + 1), cy, Math.round(CX + rx + 3), cy + 12, p.hairShine);
  }
  if (p.hair === 'bob') c.ellipse(CX, cy + 1, rx + 4.5, 15, p.hairColour);
  if (p.hair === 'capPony') {
    c.ellipse(CX + rx + 2, cy + 6, 4.5, 10, p.hairColour);
    c.ellipse(CX + rx + 4, cy + 14, 3, 5, p.hairColour);
    c.line(Math.round(CX + rx + 2), cy, Math.round(CX + rx + 4), cy + 11, p.hairShine);
  }
  if (p.hair === 'braid') c.ellipse(CX, cy + 1, rx + 2.5, 12, p.hairColour);
  if (p.hair === 'waves') {
    c.ellipse(CX, cy, rx + 3.5, 13, p.hairColour);
    c.poly([[CX - rx - 3, cy], [CX + rx + 3, cy], [CX + rx + 4, cy + 17], [CX - rx - 4, cy + 17]], p.hairColour);
    for (const side of [-1, 1]) {
      for (const [dx, dy, r] of [[2.5, 3, 4], [1.5, 8, 4.5], [3.5, 12, 4], [1, 15, 4]] as const) c.ellipse(CX + side * (rx + dx), cy + dy, r, r, p.hairColour);
      c.line(Math.round(CX + side * (rx + 3)), cy + 2, Math.round(CX + side * (rx + 1)), cy + 7, p.hairShine);
      c.line(Math.round(CX + side * (rx + 1)), cy + 9, Math.round(CX + side * (rx + 4)), cy + 13, p.hairShine);
    }
  }
  if (p.hair === 'bun') {
    c.ellipse(CX + 3, cy - 14, 6.5, 5, p.hairColour);
    c.ellipse(CX + 1, cy - 16, 2.5, 1.5, p.hairShine);
  }
  return c.outline();
}

function body(p: Person, g: Geometry): Canvas {
  const c = layer();
  const s = g.shoulder;
  const [top, shade] = p.top;
  const shape: [number, number][] = [[CX - 7, 35], [CX + 7, 35], [CX + s - 3, 39], [CX + s, 48], [CX - s, 48], [CX - s + 3, 39]];
  c.poly(shape, top);
  const inside = (x: number, y: number) => c.get(Math.floor(x), Math.floor(y)) !== null;
  c.where((x, y) => inside(x, y) && x > CX + s - 7 - (y - 38) * 0.2, shade);
  // creases where the arms meet the body
  c.line(CX - s + 6, 43, CX - s + 5, 47, shade);
  c.line(CX + s - 7, 43, CX + s - 6, 47, 'ink');

  const trim = p.trim;
  const neckline = (w: number, d: number, fill = p.skin.shade) => {
    c.where((x, y) => inside(x, y) && inEllipse(CX, 35, w, d)(x, y), fill);
  };
  switch (p.garment) {
    case 'tee':
      neckline(7.5, 5, shade);
      neckline(6, 3.5);
      break;
    case 'longsleeve':
      neckline(7.5, 4.5, shade);
      neckline(6, 3);
      c.line(CX, 40, CX, 47, shade);
      break;
    case 'kurung':
      neckline(7, 4, trim);
      neckline(5.5, 3);
      c.rect(CX - 1, 39, 2, 7, shade);
      c.rect(CX - 1, 40, 2, 2, 'yellow');
      break;
    case 'kurta':
    case 'kurtaTop':
      neckline(7, 4.5, trim);
      neckline(5, 3);
      c.rect(CX - 2, 39, 4, 9, trim);
      c.rect(CX - 1, 39, 2, 9, top);
      for (const y of [41, 44, 47]) c.rect(CX - 1, y, 2, 1, trim);
      if (p.garment === 'kurtaTop') for (let x = CX - 12; x <= CX + 12; x += 4) if (Math.abs(x - CX) > 4) { c.set(x, 44, trim); c.set(x + 1, 45, trim); c.set(x - 1, 45, trim); }
      break;
    case 'polo':
    case 'blouse':
      neckline(5.5, 4);
      c.poly([[CX - 8, 35], [CX - 3, 36], [CX - 1, 43], [CX - 8, 40]], trim);
      c.poly([[CX + 8, 35], [CX + 3, 36], [CX + 1, 43], [CX + 8, 40]], trim);
      c.line(CX, 42, CX, 47, shade);
      c.set(CX - 1, 44, trim);
      c.set(CX - 1, 47, trim);
      break;
    case 'overshirt':
      c.poly([[CX - 7, 35], [CX + 7, 35], [CX + 6, 48], [CX - 6, 48]], trim);
      neckline(5.5, 3.5, 'silver');
      neckline(4.5, 2.5);
      c.line(CX - 8, 36, CX - 7, 47, shade);
      c.line(CX + 7, 36, CX + 6, 47, shade);
      for (let x = 2; x < 48; x += 7) for (let y = 39; y < 48; y++) if (c.get(x, y) === top) c.set(x, y, shade);
      break;
    case 'hoodie':
      c.where((x, y) => inside(x, y) && inEllipse(CX, 35, 12, 8)(x, y), shade);
      neckline(6, 4);
      c.rect(CX - 4, 41, 1, 6, trim);
      c.rect(CX + 3, 41, 1, 5, trim);
      break;
  }
  if (p.apron) {
    c.line(CX - 8, 36, CX - 7, 41, p.apron);
    c.line(CX + 7, 36, CX + 6, 41, p.apron);
    c.box(CX - 9, 40, 18, 9, p.apron);
  }
  if (p.badge) {
    c.box(CX + 6, 42, 8, 5, 'white');
    c.rect(CX + 8, 44, 4, 1, 'navy');
  }
  return c.outline();
}

function neck(p: Person): Canvas {
  const w = 10 + p.build * 2;
  const c = layer().rect(CX - w / 2, 28, w, 10, p.skin.base);
  c.rect(CX - w / 2, 28, w, 6, p.skin.shade);
  return c.outline();
}

function head(p: Person, g: Geometry): Canvas {
  const { rx, cy } = g;
  const { light, base, shade } = p.skin;
  const shape = faceShape(g);
  const ears = layer();
  if (p.hair !== 'tudung') {
    for (const side of [-1, 1]) ears.ellipse(CX + side * (rx + 0.5), cy + 2, 2.5, 3.5, side < 0 ? base : shade);
    ears.outline();
  }
  const c = layer().where(shape, base);
  // shade down the right-hand side and under the jaw, light on the left cheek and brow
  c.where((x, y) => shape(x, y) && !shape(x + 2.5, y + 1), shade);
  c.where((x, y) => inEllipse(CX - 4, cy - 4, 4.5, 3.5)(x, y), light);
  c.outline();
  const out = ears.blit(c);

  const eyeY = cy;
  for (const x of [CX - 6, CX + 4]) {
    out.rect(x, eyeY, 2, 3, 'ink');
    out.set(x, eyeY, 'white');
    out.rect(x - 1, eyeY - 1, 4, 1, 'ink');
  }
  for (const x of [CX - 7, CX + 3]) out.rect(x, eyeY - 4, 4, 1, p.hairColour);
  out.rect(CX, cy + 4, 1, 2, shade);
  out.rect(CX - 1, cy + 6, 2, 1, shade);
  // a small closed smile
  const lip = p.skin.shade === 'skin7' || p.skin.shade === 'skin6' ? 'ink' : 'maroon';
  out.rect(CX - 2, cy + 9, 4, 1, lip);
  out.set(CX - 3, cy + 8, lip);
  out.set(CX + 2, cy + 8, lip);
  if (p.skin.base === 'skin0' || p.skin.base === 'skin1' || p.skin.base === 'skin2') {
    for (const x of [CX - 8, CX + 6]) out.rect(x, cy + 5, 2, 1, 'rose');
  }

  if (p.beard) {
    const beard = (x: number, y: number) => shape(x, y) && y > cy + 5 && !inEllipse(CX, cy + 7, 6, 4)(x, y);
    out.where(beard, p.hairColour);
    out.rect(CX - 4, cy + 7, 8, 1, p.hairColour);
  }
  if (p.moustache) {
    out.rect(CX - 4, cy + 7, 8, 1, p.hairColour);
    out.rect(CX - 3, cy + 6, 2, 1, p.hairColour);
    out.rect(CX + 1, cy + 6, 2, 1, p.hairColour);
  }
  if (p.older) {
    // a crease under each eye and beside the mouth
    for (const x of [CX - 7, CX + 4]) out.rect(x, eyeY + 4, 3, 1, shade);
    out.set(CX - 5, cy + 7, shade);
    out.set(CX + 4, cy + 7, shade);
  }
  return out;
}

/** Hair, cap or tudung in front of the face. */
function front(p: Person, g: Geometry): Canvas {
  const { rx, ry, cy } = g;
  const c = layer();
  const crown = Math.floor(cy - ry);
  const [cloth, clothShade] = p.cloth ?? p.top;

  /** Hair over the skull, down to a hairline that may vary across the head. */
  const cap = (grow: number, lift: number, line: (dx: number) => number, sideburn: number) => {
    c.where((x, y) => {
      const dx = x - CX;
      if (!inEllipse(CX, cy - 2 - lift / 2, rx + grow, ry - 1 + grow + lift / 2)(x, y)) return false;
      if (y < line(dx)) return true;
      return Math.abs(dx) > rx - 2 && y < sideburn;
    }, p.hairColour);
  };
  const shine = (points: [number, number][]) => {
    for (const [x, y] of points) if (c.get(x, y) === p.hairColour) c.rect(x, y, 3, 1, p.hairShine);
  };

  switch (p.hair) {
    case 'short':
      cap(1.5, 1, (dx) => crown + 6 + Math.abs(dx) * 0.12 + (Math.round(dx) % 4 === 0 ? 1 : 0), cy + 2);
      shine([[16, crown + 1], [19, crown], [15, crown + 3]]);
      break;
    case 'crop':
      cap(0.6, 0, (dx) => crown + 5 + Math.abs(dx) * 0.2, cy);
      for (let x = 15; x < 34; x += 3) for (let y = crown; y < crown + 4; y += 2) if (c.get(x, y) === p.hairColour) c.set(x, y, p.hairShine);
      break;
    case 'parted':
      cap(2, 3, (dx) => crown + 8 + dx * 0.38 - (dx < -6 ? 3 : 0), cy + 1);
      shine([[15, crown + 1], [17, crown], [14, crown + 3], [22, crown - 1]]);
      c.line(CX - 6, crown + 5, CX - 3, crown - 1, p.hairShine);
      break;
    case 'wavy':
      cap(2, 2, (dx) => crown + 6 + (Math.floor((dx + 24) / 4) % 2) * 1.6, cy + 2);
      for (const [x, y, r] of [[-9, 2, 3.5], [-5, -2, 3.8], [1, -3, 4], [7, -1, 3.8], [10, 4, 3.2], [-11, 7, 2.8]] as const) c.ellipse(CX + x, crown + y, r, r, p.hairColour);
      for (const [x, y] of [[16, crown - 2], [22, crown - 4], [29, crown - 2], [14, crown + 3], [26, crown + 1]] as const) {
        c.rect(x, y, 2, 1, p.hairShine);
        c.set(x + 2, y + 1, p.hairShine);
      }
      break;
    case 'bob':
      cap(2, 2, (dx) => crown + 9 - dx * 0.25 + (dx > 6 ? 2 : 0), cy + 12);
      shine([[15, crown + 1], [18, crown], [14, crown + 3]]);
      break;
    case 'long':
      cap(1.8, 2, (dx) => crown + 4 + Math.abs(dx + 3) * 0.55, cy + 11);
      shine([[15, crown + 2], [29, crown + 1], [14, crown + 5]]);
      break;
    case 'ponytail':
      cap(1.2, 1, (dx) => crown + 5 + Math.abs(dx - 4) * 0.38, cy);
      shine([[16, crown + 1], [19, crown], [30, crown + 3]]);
      break;
    case 'bun':
      cap(1.2, 1, (dx) => crown + 6 + Math.abs(dx) * 0.28, cy + 1);
      shine([[16, crown + 1], [19, crown], [15, crown + 3]]);
      break;
    case 'braid':
      cap(1.4, 1, (dx) => crown + 5 + Math.abs(dx - 2) * 0.4, cy + 3);
      shine([[16, crown + 1], [19, crown], [15, crown + 3]]);
      // the plait, brought forward over one shoulder
      for (let i = 0; i < 7; i++) {
        const x = CX + rx + 1 - i * 0.7;
        const y = cy + 5 + i * 3.4;
        c.ellipse(x, y, 3.4 - i * 0.2, 2.6, p.hairColour);
        c.line(Math.round(x - 2), Math.round(y - 1), Math.round(x + 1), Math.round(y + 1), p.hairShine);
      }
      c.rect(Math.round(CX + rx - 5), 45, 4, 1, p.earrings ?? p.trim);
      break;
    case 'waves':
      cap(2, 2.5, (dx) => crown + 5 + Math.abs(dx + 4) * 0.45 + (Math.floor((dx + 24) / 4) % 2), cy + 6);
      shine([[15, crown + 2], [28, crown], [14, crown + 5], [30, crown + 4]]);
      c.line(CX - 4, crown + 4, CX - 1, crown - 1, p.hairShine);
      break;
    case 'pixie':
      cap(1.7, 2, (dx) => crown + 6 + Math.max(0, dx + 2) * 0.3 + (dx < -7 ? 2 : 0), cy + 5);
      shine([[24, crown], [28, crown + 2], [18, crown + 1], [15, crown + 4]]);
      c.line(CX + 8, crown + 6, CX - 2, crown + 2, p.hairShine);
      break;
    case 'scarf':
      cap(1.4, 1, () => crown + 9, cy + 4);
      c.where((x, y) => inEllipse(CX, cy - 3, rx + 2, ry)(x, y) && y < crown + 6 + (Math.abs(x - CX) / rx) ** 2 * 6, cloth);
      c.line(CX - 6, crown + 2, CX + 5, crown + 1, clothShade);
      c.line(CX - 9, crown + 6, CX - 4, crown + 3, clothShade);
      for (const [x, y] of [[17, crown], [24, crown + 3], [30, crown + 1], [14, crown + 4]] as const) c.rect(x, y, 2, 1, p.trim);
      // knotted at the side, the two ends hanging
      c.poly([[CX + rx, cy - 3], [CX + rx + 6, cy + 6], [CX + rx + 3, cy + 7]], clothShade);
      c.poly([[CX + rx, cy - 3], [CX + rx + 7, cy], [CX + rx + 5, cy + 3]], cloth);
      c.ellipse(CX + rx + 1, cy - 3.5, 2.5, 2.5, cloth);
      break;
    case 'thinning':
      c.where((x, y) => {
        const dx = Math.abs(x - CX);
        return inEllipse(CX, cy - 2, rx + 1.4, ry)(x, y) && dx > rx - 3 && y > crown + 4 && y < cy + 2;
      }, p.hairColour);
      for (const [x, y] of [[19, crown + 2], [23, crown + 1], [27, crown + 2]] as const) c.rect(x, y, 3, 1, p.hairColour);
      shine([[14, cy - 3], [32, cy - 4]]);
      break;
    case 'capPony':
    case 'cap': {
      c.where((x, y) => inEllipse(CX, crown + 6, rx + 2, 9)(x, y) && y < crown + 7, cloth);
      c.rect(CX - 2, crown, 4, 5, clothShade);
      if (!p.apron) c.box(CX - 3, crown + 1, 6, 4, 'orange');
      c.poly([[CX - rx - 3, crown + 6], [CX + rx + 3, crown + 6], [CX + rx + 1, crown + 9], [CX - rx - 1, crown + 9]], clothShade);
      c.rect(CX - rx - 2, crown + 6, Math.round(2 * rx + 4), 1, 'slate');
      for (const side of [-1, 1]) c.rect(Math.round(CX + side * (rx - 0.5)) - 1, crown + 9, 2, 7, p.hairColour);
      break;
    }
    case 'tudung': {
      const opening = inEllipse(CX, cy + 1.5, rx - 1.2, ry - 2.5);
      const chin = cy + 10;
      // one cloth: over the head, round the face and under the chin, then out across the shoulders
      c.ellipse(CX, cy - 0.5, rx + 3.5, ry + 3.5, cloth);
      c.poly([[CX - rx - 3, cy], [CX + rx + 3, cy], [CX + rx + 4, cy + 8], [CX + rx + 7, 38], [CX + 6, 45], [CX - 2, 42], [CX - rx - 7, 39], [CX - rx - 4, cy + 8]], cloth);
      c.where((x, y) => c.get(x, y) !== null && !inEllipse(CX - 3, cy - 1, rx + 4, ry + 8)(x, y) && x > CX, clothShade);
      c.where((x, y) => opening(x, y) && y < chin + 3, null);
      // inner band at the hairline, and the folds below the chin
      c.where((x, y) => inEllipse(CX, cy + 1.5, rx - 1.2, ry - 2.5)(x, y) && y < cy - ry + 7, clothShade);
      c.line(CX - 6, chin + 3, CX + 5, chin + 3, clothShade);
      c.line(CX - 7, chin + 5, CX - 2, 40, clothShade);
      c.line(CX + 7, chin + 4, CX + 4, 42, clothShade);
      break;
    }
  }
  return c.outline();
}

function glasses(c: Canvas, g: Geometry): void {
  const y = g.cy - 2;
  for (const x of [CX - 8, CX + 2]) {
    c.rect(x + 1, y, 4, 1, 'slate');
    c.rect(x + 1, y + 6, 4, 1, 'slate');
    c.rect(x, y + 1, 1, 5, 'slate');
    c.rect(x + 5, y + 1, 1, 5, 'slate');
  }
  c.rect(CX - 2, y + 2, 4, 1, 'slate');
}

function accessories(p: Person, g: Geometry): Canvas {
  const c = layer();
  const s = g.shoulder;
  if (p.lanyard) {
    for (const side of [-1, 1]) {
      c.line(CX + side * 7, 36, CX + side * 2, 43, p.lanyard);
      c.line(CX + side * 8, 36, CX + side * 3, 43, p.lanyard);
    }
    c.box(CX - 4, 42, 8, 6, 'white');
    c.rect(CX - 3, 43, 2, 3, p.skin.shade);
    c.rect(CX, 43, 3, 1, 'grey');
    c.rect(CX, 45, 3, 1, 'grey');
  }
  const strap = p.backpack;
  if (strap) {
    for (const side of [-1, 1]) {
      const x = CX + side * (s - 7);
      c.poly([[x - 2, 38], [x + 2, 38], [x + 2 + side, 48], [x - 2 + side, 48]], strap);
    }
    c.outline();
  }
  if (p.apron && p.hair === 'tudung') c.box(CX - 8, 44, 16, 5, p.apron);
  if (p.tote) {
    c.poly([[CX + s - 8, 37], [CX + s - 5, 38], [CX + s - 5, 44], [CX + s - 8, 44]], p.tote);
    c.box(CX + s - 12, 42, 11, 7, p.tote);
    c.outline();
  }
  if (p.shoppingBag) {
    c.ellipse(CX - s + 3, 40, 3, 3, 'grass');
    c.ellipse(CX - s + 6, 41, 2.5, 2.5, 'lime');
    c.box(CX - s, 42, 11, 7, p.shoppingBag);
    c.rect(CX - s + 2, 44, 2, 2, 'white');
    c.outline();
  }
  if (p.satchel) {
    c.poly([[CX + s - 9, 37], [CX + s - 5, 38], [CX - s + 7, 48], [CX - s + 2, 48]], p.satchel);
    c.outline();
  }
  return c;
}

export function drawPortrait(p: Person): Canvas {
  const g = geometry(p);
  const c = layer();
  c.blit(behind(p, g));
  c.blit(neck(p));
  c.blit(body(p, g));
  // the collar's top edge would otherwise cut across the throat
  const w = 10 + p.build * 2;
  c.rect(CX - w / 2, 34, w, 1, p.skin.base);
  c.blit(head(p, g));
  c.blit(front(p, g));
  c.blit(accessories(p, g));
  if (p.earrings && p.hair !== 'tudung') {
    for (const side of [-1, 1]) {
      const x = Math.floor(CX + side * (g.rx + 0.5) - (side < 0 ? 0 : 1));
      c.box(x - 1, g.cy + 5, 4, 4, p.earrings);
    }
  }
  if (p.glasses) glasses(c, g);
  return c;
}

export function portraitSheet(): { sheet: Canvas; index: Record<string, number> } {
  const sheet = new Canvas(PORTRAIT_COLUMNS * PORTRAIT, Math.ceil(PEOPLE.length / PORTRAIT_COLUMNS) * PORTRAIT);
  const index: Record<string, number> = {};
  PEOPLE.forEach((p, i) => {
    sheet.blit(drawPortrait(p), (i % PORTRAIT_COLUMNS) * PORTRAIT, Math.floor(i / PORTRAIT_COLUMNS) * PORTRAIT);
    index[p.key] = i;
  });
  return { sheet, index };
}
