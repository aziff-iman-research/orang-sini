# Asset licences

There are no third-party files in this folder. Nothing was downloaded.

| File | Made by |
|---|---|
| `tiles.png` | drawn as pixel data in `tools/art/tiles.ts` and `tools/art/rooms.ts` |
| `sprites.png` | drawn as pixel data in `tools/art/sprites.ts` |
| `portraits.png` | drawn as pixel data in `tools/art/portraits.ts` |
| `ui.png` | drawn as pixel data in `tools/art/ui.ts` |
| `animals.png` | drawn as pixel data in `tools/art/animals.ts` |
| `bus.png` | drawn as pixel data in `tools/art/bus.ts` |
| `desk.png` | drawn as pixel data in `tools/art/desk.ts` |
| `postcard.png` | drawn as pixel data in `tools/art/postcard.ts` |
| `rooftop.png` | drawn as pixel data in `tools/art/rooftop.ts` |
| `atlas.json` | written by `tools/art/build.ts` |

All art is original to this project. Rebuild with `npm run art`; do not edit these files by hand.

Any file added later that this project did not draw itself, a typeface included, must be listed
here with its source and licence.

## Typefaces

No typeface file ships with the game and none is downloaded. The pixel-look lettering is a stack of
monospaced faces already on the player's device (`ui-monospace`, SF Mono, Menlo, Cascadia Mono,
Consolas, Roboto Mono, DejaVu Sans Mono), set bold and letter-spaced. Printed quotes and long text use
the device's own plain face (`system-ui`). Each is used under the licence of the device that provides it.

## Code library

The town is drawn with Phaser (MIT licence), bundled into the built site.
