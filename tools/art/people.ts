/**
 * Who is drawn. Sprites and portraits both read this list, so the two always agree.
 * Everyone shares one face drawing; people differ by skin tone, hair, build and clothes.
 */
import { SKINS, type ColourName, type SkinRamp } from './palette.ts';

export type Hair =
  | 'short'
  | 'parted'
  | 'crop'
  | 'wavy'
  | 'cap'
  | 'tudung'
  | 'bob'
  | 'long'
  | 'ponytail'
  | 'bun'
  | 'braid'
  | 'waves'
  | 'pixie'
  | 'scarf'
  | 'capPony'
  | 'thinning';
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
  moustache?: boolean;
  /** Lines of age on the portrait face. */
  older?: boolean;
  earrings?: ColourName;
  apron?: ColourName;
  /** Cloth bag over one shoulder. */
  tote?: ColourName;
  shoppingBag?: ColourName;
}

const [s0, s1, s2, s3, s4, s5] = SKINS;
const black = { hairColour: 'hairBlack', hairShine: 'denimDark' } as const;
const brown = { hairColour: 'hairBrown', hairShine: 'wood' } as const;
const greying = { hairColour: 'slate', hairShine: 'silver' } as const;
const grey = { hairColour: 'grey', hairShine: 'mist' } as const;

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
  {
    key: 'player4',
    note: 'Fieldworker, Indian Malaysian woman: long braid, violet kurta top, dark jeans, satchel',
    skin: s4, hair: 'braid', ...black,
    garment: 'kurtaTop', top: ['violet', 'navy'], bottom: ['denimDark', 'hairBlack'], shoes: 'tan', trim: 'lilac',
    build: 0, height: 0, earrings: 'yellow', satchel: 'mustard',
  },
  {
    key: 'player5',
    note: 'Fieldworker, Chinese Malaysian woman: black bob, glasses, rose blouse, navy trousers, satchel',
    skin: s0, hair: 'bob', ...black,
    garment: 'blouse', top: ['rose', 'magenta'], bottom: ['navy', 'denimDark'], shoes: 'white', trim: 'white',
    build: -1, height: 0, glasses: true, earrings: 'cyan', satchel: 'woodDark',
  },
  {
    key: 'player6',
    note: 'Fieldworker, Malay woman: shoulder-length waves, green long-sleeved top, sand trousers, satchel',
    skin: s2, hair: 'waves', ...brown,
    garment: 'longsleeve', top: ['grass', 'leaf'], bottom: ['sand', 'tan'], shoes: 'woodDark', trim: 'lime',
    build: 0, height: -1, earrings: 'yellow', satchel: 'maroon',
  },
  {
    key: 'player7',
    note: 'Fieldworker, man: tall and broad, close-cropped hair, beard, blue overshirt, tan trousers, satchel',
    skin: s5, hair: 'crop', ...black,
    garment: 'overshirt', top: ['blue', 'navy'], bottom: ['tan', 'wood'], shoes: 'hairBlack', trim: 'mist',
    build: 1, height: 1, beard: true, satchel: 'wood',
  },
  {
    key: 'townsperson10',
    note: 'Malay woman, twenties, at the night market: rose tudung, denim overshirt, dark trousers',
    skin: s2, hair: 'tudung', ...black, cloth: ['rose', 'magenta'],
    garment: 'overshirt', top: ['denim', 'denimDark'], bottom: ['slate', 'ink'], shoes: 'white', trim: 'cream',
    build: -1, height: 0,
  },
  {
    key: 'townsperson11',
    note: 'Chinese woman, late twenties, in a coffee shop: long black hair, mint T-shirt, jeans',
    skin: s1, hair: 'long', ...black,
    garment: 'tee', top: ['mint', 'sage'], bottom: ['denim', 'denimDark'], shoes: 'tan', trim: 'white',
    build: 0, height: 0, earrings: 'white',
  },
  {
    key: 'townsperson12',
    note: 'Indian man, early twenties, at the bus station: parted hair, red hoodie, jeans, backpack',
    skin: s4, hair: 'parted', ...black,
    garment: 'hoodie', top: ['red', 'maroon'], bottom: ['denimDark', 'hairBlack'], shoes: 'mist', trim: 'cream',
    build: -1, height: 1, backpack: 'slate',
  },
  {
    key: 'townsperson13',
    note: 'Local contact, youth-association volunteer: high-tied hair, orange polo, lanyard and tote',
    skin: s3, hair: 'ponytail', ...brown,
    garment: 'polo', top: ['tangerine', 'orange'], bottom: ['slate', 'ink'], shoes: 'white', trim: 'white',
    build: 0, height: -1, lanyard: 'blue', tote: 'cream', earrings: 'cyan',
  },
  {
    key: 'townsperson14',
    note: 'Research team lead, woman in her forties: short greying hair, glasses, plum jacket over cream',
    skin: s2, hair: 'pixie', ...greying,
    garment: 'overshirt', top: ['maroon', 'woodDark'], bottom: ['slate', 'ink'], shoes: 'hairBlack', trim: 'cream',
    build: 0, height: 1, glasses: true, older: true, earrings: 'mist',
  },
  {
    key: 'townsperson15',
    note: 'Satay stall holder, Malay man: white cap, moustache, grey T-shirt, maroon apron',
    skin: s3, hair: 'cap', ...black, cloth: ['white', 'silver'],
    garment: 'tee', top: ['grey', 'slate'], bottom: ['denimDark', 'hairBlack'], shoes: 'woodDark', trim: 'white',
    build: 1, height: 0, moustache: true, older: true, apron: 'maroon',
  },
  {
    key: 'townsperson16',
    note: 'Stall holder, older Malay woman: mustard tudung, sage baju kurung, cream apron',
    skin: s3, hair: 'tudung', ...black, cloth: ['mustard', 'mustardDark'],
    garment: 'kurung', top: ['sage', 'sageDark'], bottom: ['sage', 'sageDark'], shoes: 'woodDark', trim: 'white',
    build: 1, height: -1, older: true, apron: 'cream',
  },
  {
    key: 'townsperson17',
    note: 'Stall holder, Chinese woman in her sixties: short grey hair, glasses, blue T-shirt, red apron',
    skin: s1, hair: 'pixie', ...grey,
    garment: 'tee', top: ['sky', 'blue'], bottom: ['slate', 'ink'], shoes: 'woodDark', trim: 'white',
    build: 0, height: -1, glasses: true, older: true, apron: 'red',
  },
  {
    key: 'townsperson18',
    note: 'Stall holder, Indian woman in her forties: bun, teal kurta top, mustard apron',
    skin: s5, hair: 'bun', ...black,
    garment: 'kurtaTop', top: ['teal', 'tealDark'], bottom: ['maroon', 'woodDark'], shoes: 'tan', trim: 'mint',
    build: 1, height: 0, older: true, earrings: 'yellow', apron: 'mustard',
  },
  {
    key: 'townsperson19',
    note: 'Stall holder, young Chinese woman: cap with ponytail, black T-shirt, yellow apron',
    skin: s0, hair: 'capPony', ...brown, cloth: ['red', 'maroon'],
    garment: 'tee', top: ['slate', 'ink'], bottom: ['denim', 'denimDark'], shoes: 'white', trim: 'white',
    build: -1, height: 0, earrings: 'yellow', apron: 'yellow',
  },
  {
    key: 'townsperson20',
    note: 'Stall holder, woman in her fifties: tied headscarf, magenta blouse, navy apron',
    skin: s4, hair: 'scarf', ...greying, cloth: ['violet', 'navy'],
    garment: 'blouse', top: ['magenta', 'maroon'], bottom: ['woodDark', 'hairBlack'], shoes: 'tan', trim: 'peach',
    build: 1, height: 0, older: true, earrings: 'yellow', apron: 'navy',
  },
  {
    key: 'townsperson21',
    note: 'Drinks stall holder, older Chinese man: thinning grey hair, glasses, white polo, green apron',
    skin: s2, hair: 'thinning', ...grey,
    garment: 'polo', top: ['white', 'silver'], bottom: ['tan', 'wood'], shoes: 'woodDark', trim: 'mist',
    build: -1, height: 0, glasses: true, older: true, apron: 'leaf',
  },
  {
    key: 'townsperson22',
    note: 'Shopper, Indian woman: shoulder-length waves, yellow kurta top, shopping bag',
    skin: s3, hair: 'waves', ...black,
    garment: 'kurtaTop', top: ['yellow', 'mustard'], bottom: ['leaf', 'leafDark'], shoes: 'woodDark', trim: 'red',
    build: 0, height: 0, earrings: 'yellow', shoppingBag: 'magenta',
  },
  {
    key: 'townsperson23',
    note: 'Shopper, Malay man in middle age: short greying hair, moustache, lilac polo, shopping bag',
    skin: s4, hair: 'short', ...greying,
    garment: 'polo', top: ['lilac', 'violet'], bottom: ['sageDark', 'leafDark'], shoes: 'wood', trim: 'white',
    build: 0, height: 1, moustache: true, older: true, shoppingBag: 'cyan',
  },
];
