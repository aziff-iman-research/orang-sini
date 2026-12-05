// The late evening at the market once the report is in: lanterns under the bulb strings and, for those
// who do not mind movement, a few fireworks.
import Phaser from 'phaser';
import { GLOW } from './drawing.ts';

const T = 16;
/** The two strings of bulbs, by row, from one end of the market to the other. */
const STRINGS = [21, 26], FROM = 16, TO = 38;
const COLOURS = [0xe0403c, 0xf5ac1f, 0xf78ea4, 0x57c4e5];

export function festival(scene: Phaser.Scene, depth: number): void {
  for (const row of STRINGS) {
    for (let x = FROM; x < TO; x += 2) {
      const at = { x: x * T + T / 2, y: row * T + 9 };
      scene.add.ellipse(at.x, at.y, 7, 9, 0xe0403c).setStrokeStyle(1, 0x1f1830).setDepth(depth + 1);
      scene.add.rectangle(at.x, at.y + 6, 1, 3, 0xf5ac1f).setDepth(depth + 1);
      scene.add.ellipse(at.x, at.y, 18, 16, 0xffb347, 0.18).setBlendMode(GLOW).setDepth(depth);
    }
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let n = 0;
  scene.time.addEvent({
    delay: 900, loop: true, callback: () => {
      // Round the market, high up, near enough to the player to be seen.
      const view = scene.cameras.main.worldView;
      const x = Phaser.Math.Clamp(view.x + Math.random() * view.width, FROM * T, TO * T);
      const y = Phaser.Math.Clamp(view.y + Math.random() * view.height * 0.5, 17 * T, 24 * T);
      const colour = COLOURS[n++ % COLOURS.length]!;
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const spark = scene.add.rectangle(x, y, 2, 2, colour).setDepth(depth + 2);
        scene.tweens.add({
          targets: spark, x: x + Math.cos(angle) * 20, y: y + Math.sin(angle) * 20 + 4, alpha: 0,
          duration: 800, ease: 'Quad.easeOut', onComplete: () => spark.destroy(),
        });
      }
    },
  });
}
