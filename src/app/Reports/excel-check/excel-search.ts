import { isSimilar } from '../md-dashboard/md-mark.pipe';
import { plain } from './excel-view.component';

/**
 * How well a text has all the searched words: 3 = every word starts a word of the text ("c arm" finds "C-Arm"),
 * 2 = inside or joined ("xray" finds "X-Ray"), 1 = similar spelling, 0 = not found.
 * A word of up to 3 letters must start a word: "ot" does not find "Hot". `loose` allows a wrong letter in short words too.
 */
export function matchText(words: string[], value: string, loose = false): number {
  const text = ` ${plain(value)}`;
  const joined = text.replace(/ /g, '');
  let result = 3;
  for (const word of words) {
    const typed = plain(word);
    let found = 0;
    if (!typed) found = value.toLowerCase().includes(word) ? 3 : 0;
    else if (text.includes(` ${typed}`)) found = 3;
    else if (typed.length > 3 && joined.includes(typed.replace(/ /g, ''))) found = 2;
    else if (isSimilar(typed, text, loose ? 4 : 6)) found = 1;
    if (!found) return 0;
    result = Math.min(result, found);
  }
  return result;
}
