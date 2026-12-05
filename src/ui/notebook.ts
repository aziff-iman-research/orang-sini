// Every voice held, oldest first. A completed pair is one block, so neither half is read without the other.
import type { Voice } from '../content/types.ts';
import { openDialog } from './dialog.ts';
import { h } from './dom.ts';
import { renderEntry } from './voiceCard.ts';
import { say } from './words.ts';

export function openNotebook(root: HTMLElement, held: string[], voices: Voice[], onClose?: () => void): void {
  openDialog(root, {
    className: 'notebook',
    onClose,
    title: () => say('notebook.title'),
    body: () => {
      const shown = new Set<string>();
      const entries: HTMLElement[] = [];
      for (const id of held) {
        const voice = voices.find((v) => v.id === id);
        if (!voice || shown.has(id)) continue;
        const entry = renderEntry(voice, held, voices);
        shown.add(id);
        if (entry.classList.contains('pair')) shown.add(voice.pairId!);
        entries.push(entry);
      }
      if (entries.length === 0) return [h('p', { class: 'empty' }, say('notebook.empty'))];
      return [h('div', { class: 'entries' }, ...entries)];
    },
  });
}
