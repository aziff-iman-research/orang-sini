/**
 * The one palette every piece of art is drawn from: bright, saturated, sunlit.
 * Names are what the drawing code uses; PALETTE is the flat list of hex values.
 */
export const C = {
  // outline and neutrals
  ink: '#1f1830',
  slate: '#464258',
  grey: '#75748c',
  silver: '#aeb1c2',
  mist: '#dbe0e8',
  white: '#ffffff',
  cream: '#fff1cf',

  // grass and foliage
  leafDark: '#175c47',
  leaf: '#23884a',
  grass: '#52b94a',
  grassLight: '#82d654',
  lime: '#c0ee6c',

  // sky and water
  navy: '#27408c',
  blue: '#2f71d6',
  sky: '#52b4f2',
  skyLight: '#aee6fb',

  // roofs: reds and oranges
  maroon: '#7c2440',
  red: '#d03a3c',
  orange: '#f0702c',
  tangerine: '#ffa23c',

  // sun and night-market bulbs
  yellow: '#ffd43e',
  glow: '#fff48a',
  magenta: '#e2449a',
  cyan: '#46e8dc',

  // painted shopfronts and campus walls
  rose: '#f78ea4',
  peach: '#ffc9a0',
  mint: '#9ce8bc',
  lilac: '#bda4f0',
  violet: '#7454b8',

  // wood, earth, paving
  woodDark: '#583028',
  wood: '#8c5434',
  tan: '#c08650',
  sand: '#e6bc7c',
  paving: '#f2dcaa',

  // road
  asphaltDark: '#56566a',
  asphalt: '#6a6b7e',

  // interface accents (stand-ins until the brand colours arrive)
  tealDark: '#0d4f58',
  teal: '#14827f',
  amberDark: '#c9780f',
  amber: '#f5ac1f',

  // skin, lightest to deepest; each of the six SKINS ramps is three neighbours
  skin0: '#ffe0c4',
  skin1: '#f8c8a0',
  skin2: '#ebac7e',
  skin3: '#d38f60',
  skin4: '#b67249',
  skin5: '#955737',
  skin6: '#73402c',
  skin7: '#522c24',

  // hair and cloth
  hairBlack: '#2b2236',
  hairBrown: '#4a2f33',
  denimDark: '#2e3f66',
  denim: '#4a679c',
  sage: '#7fa985',
  sageDark: '#4f7a62',
  mustard: '#e0a526',
  mustardDark: '#a86c1c',
} as const;

export type ColourName = keyof typeof C;

export const PALETTE: readonly string[] = Object.values(C);

export interface SkinRamp {
  light: ColourName;
  base: ColourName;
  shade: ColourName;
}

const ramp = (light: ColourName, base: ColourName, shade: ColourName): SkinRamp => ({ light, base, shade });

/** Six skin-tone ramps, lightest first. */
export const SKINS = [
  ramp('skin0', 'skin1', 'skin2'),
  ramp('skin1', 'skin2', 'skin3'),
  ramp('skin2', 'skin3', 'skin4'),
  ramp('skin3', 'skin4', 'skin5'),
  ramp('skin4', 'skin5', 'skin6'),
  ramp('skin5', 'skin6', 'skin7'),
] as const;
