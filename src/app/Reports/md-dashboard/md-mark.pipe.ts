import { Pipe, PipeTransform } from '@angular/core';

const escapeHtml = (text: string) => text.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);

export function searchWords(text: string): string[] {
  return text.toLowerCase().split(/\s+/).filter(Boolean);
}

/** Similar spelling, as Distance (close) in the API's PagedReportAttribute: same first letter, 1 wrong letter from 6 letters, 2 from 8. */
export function isSimilar(typed: string, text: string, shortest = 6): boolean {
  if (typed.length < shortest || !/^[a-z]+$/.test(typed)) return false;
  const allowed = typed.length < 8 ? 1 : 2;
  return text.split(/[^a-z]+/).some(word => {
    if (word[0] !== typed[0] || word.length < typed.length - allowed) return false;
    let row = Array.from({ length: word.length + 1 }, (_, i) => i);
    for (let i = 1; i <= typed.length; i++) {
      const next = [i];
      for (let j = 1; j <= word.length; j++) {
        next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (typed[i - 1] === word[j - 1] ? 0 : 1));
      }
      row = next;
    }
    return Math.min(...row) <= allowed;
  });
}

/** HTML of the text with every searched word in <mark>. */
@Pipe({ name: 'mdMark', standalone: true })
export class MdMarkPipe implements PipeTransform {
  transform(value: unknown, words: string[]): string {
    const text = String(value ?? '');
    if (!words.length) return escapeHtml(text);
    const pattern = words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|');
    // split with a group: odd parts are the matches
    return text.split(new RegExp(`(${pattern})`, 'gi')).map((part, i) => (i % 2 ? `<mark>${escapeHtml(part)}</mark>` : escapeHtml(part))).join('');
  }
}
