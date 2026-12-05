/**
 * Who is drawn. Sprites and portraits both read this list, so the two always agree.
 * Everyone shares one face drawing; people differ by skin tone, hair, build and clothes.
 */
import { SKINS, type ColourName, type SkinRamp } from './palette.ts';

export type Hair = 'short' | 'parted' | 'crop' | 'wavy' | 'cap' | 'tudung' | 'bob' | 'long' | 'ponytail' | 'bun';
export type Garment =
  | 'tee'
  | 'kurung'
  | 'kurta'
  | 'kurtaTop'
  | 'polo'
  | 'overshirt'
  | 'blouse'
  | 'hoodie'
  | 'longsleeve';

export interface Person {
  key: string;
  note: string;
  skin: SkinRamp;
  hair: Hair;
  hairColour: ColourName;
  hairShine: ColourName;
  /** Cap or tudung cloth and its shadow. */
  cloth?: [ColourName, ColourName];
  garment: Garment;
  top: [ColourName, ColourName];
  /** Trousers or long skirt. */
  bottom: [ColourName, ColourName];
  shoes: ColourName;
  /** Contrast colour of the garment: inner tee, collar, placket. */
  trim: ColourName;
  build: -1 | 0 | 1;
  height: -1 | 0 | 1;
  glasses?: boolean;
  beard?: boolean;
  lanyard?: ColourName;
  badge?: boolean;
  backpack?: ColourName;
  satchel?: ColourName;
}

const [s0, s1, s2, s3, s4, s5] = SKINS;
const black = { hairColour: 'hairBlack', hairShine: 'denimDark' } as const;
const brown = { hairColour: 'hairBrown', hairShine: 'wood' } as const;

export const PEOPLE: readonly Person[] = [
  {
    key: 'townsperson01',
    note: 'Malay woman, early twenties: cream tudung and lilac baju kurung',
    skin: s2, hair: 'tudung', ...black, cloth: ['cream', 'sand'],
    garment: 'kurung', top: ['lilac', 'violet'], bottom: ['lilac', 'violet'], shoes: 'woodDark', trim: 'white',
    build: 0, height: 0,
  },
  {
    key: 'townsperson02',
    note: 'Chinese man, tall and slim: parted black hair, glasses, blue T-shirt and jeans',
    skin: s1, hair: 'parted', ...black,
    garment: 'tee', top: ['blue', 'navy'], bottom: ['denim', 'denimDark'], shoes: 'mist', trim: 'skyLight',
    build: -1, height: 1, glasses: true,
  },
  {
    key: 'townsperson03',
    note: 'Indian woman: long ponytail, mustard kurta top over dark trousers',
    skin: s4, hair: 'ponytail', ...black,
    garment: 'kurtaTop', top: ['mustard', 'mustardDark'], bottom: ['denimDark', 'hairBlack'], shoes: 'tan', trim: 'cream',
    build: 0, height: 0,
  },
  {
    key: 'townsperson04',
    note: 'Malay man, broad build: navy cap, orange work polo with name badge',
    skin: s3, hair: 'cap', ...black, cloth: ['navy', 'denimDark'],
    garment: 'polo', top: ['orange', 'red'], bottom: ['slate', 'ink'], shoes: 'hairBlack', trim: 'cream',
    build: 1, height: 0, badge: true,
  },
  {
    key: 'townsperson05',
    note: 'Chinese woman, shorter: brown bob, red overshirt on a white tee, college lanyard and backpack',
    skin: s0, hair: 'bob', ...brown,
    garment: 'overshirt', top: ['red', 'maroon'], bottom: ['denim', 'denimDark'], shoes: 'white', trim: 'white',
    build: -1, height: -1, lanyard: 'teal', backpack: 'amber',
  },
  {
    key: 'townsperson06',
    note: 'Indian man, tall: short wavy hair, trimmed beard, maroon kurta top and jeans',
    skin: s5, hair: 'wavy', ...black,
    garment: 'kurta', top: ['maroon', 'woodDark'], bottom: ['denim', 'denimDark'], shoes: 'wood', trim: 'tangerine',
    build: 0, height: 1, beard: true,
  },
  {
    key: 'townsperson07',
    note: 'Malay man, solid build: close-cropped hair, grey hoodie and olive trousers',
    skin: s2, hair: 'crop', ...black,
    garment: 'hoodie', top: ['silver', 'grey'], bottom: ['sageDark', 'leafDark'], shoes: 'white', trim: 'white',
    build: 1, height: 0,
  },
  {
    key: 'townsperson08',
    note: 'Indian woman: shoulder-length hair, glasses, light blue work blouse with staff lanyard',
    skin: s3, hair: 'long', ...brown,
    garment: 'blouse', top: ['skyLight', 'sky'], bottom: ['navy', 'hairBlack'], shoes: 'hairBlack', trim: 'white',
    build: 0, height: 0, glasses: true, lanyard: 'red',
  },
  {
    key: 'townsperson09',
    note: 'Chinese woman: black hair tied up, sage green blouse and slate trousers',
    skin: s1, hair: 'bun', ...black,
    garment: 'blouse', top: ['sage', 'sageDark'], bottom: ['slate', 'ink'], shoes: 'woodDark', trim: 'cream',
    build: 0, height: 0,
  },
  {
    key: 'player0',
    note: 'Fieldworker: teal tudung, cream long-sleeved top, jeans, satchel',
    skin: s3, hair: 'tudung', ...black, cloth: ['teal', 'tealDark'],
    garment: 'longsleeve', top: ['cream', 'sand'], bottom: ['denim', 'denimDark'], shoes: 'woodDark', trim: 'white',
    build: 0, height: 0, satchel: 'wood',
  },
  {
    key: 'player1',
    note: 'Fieldworker: short black hair, amber T-shirt, slate trousers, satchel',
    skin: s1, hair: 'short', ...black,
    garment: 'tee', top: ['amber', 'amberDark'], bottom: ['slate', 'ink'], shoes: 'white', trim: 'white',
    build: 0, height: 0, satchel: 'teal',
  },
  {
    key: 'player2',
    note: 'Fieldworker: hair in a bun, teal T-shirt, tan trousers, satchel',
    skin: s1, hair: 'bun', ...brown,
    garment: 'tee', top: ['teal', 'tealDark'], bottom: ['tan', 'wood'], shoes: 'white', trim: 'mint',
    build: 0, height: 0, satchel: 'amber',
  },
  {
    key: 'player3',
    note: 'Fieldworker: wavy hair, white long-sleeved shirt, dark jeans, satchel',
    skin: s4, hair: 'wavy', ...black,
    garment: 'longsleeve', top: ['white', 'silver'], bottom: ['denimDark', 'hairBlack'], shoes: 'tan', trim: 'sky',
    build: 0, height: 0, satchel: 'teal',
  },
];
