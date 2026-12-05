// Two small original sounds, made on the spot by the browser. Silent until the player turns sound on.
import { current } from '../state/store.ts';

const TUNES = {
  meet: [[392, 0], [523, 0.09]],
  voice: [[523, 0], [659, 0.1], [880, 0.2]],
} as const;

let audio: AudioContext | null = null;

export function play(tune: keyof typeof TUNES): void {
  if (!current().sound || typeof AudioContext === 'undefined') return;
  try {
    audio ??= new AudioContext();
    void audio.resume();
    for (const [pitch, after] of TUNES[tune]) {
      const at = audio.currentTime + after;
      const note = audio.createOscillator();
      const loudness = audio.createGain();
      note.type = 'triangle';
      note.frequency.value = pitch;
      loudness.gain.setValueAtTime(0.12, at);
      loudness.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
      note.connect(loudness).connect(audio.destination);
      note.start(at);
      note.stop(at + 0.2);
    }
  } catch {
    // no sound, no harm
  }
}
