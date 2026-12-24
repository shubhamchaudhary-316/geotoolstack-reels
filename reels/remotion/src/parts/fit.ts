import { measureText } from '@remotion/layout-utils';
import { fontFamily } from '../theme';

// On-screen text fits its box or the render fails;
// it never clips. Wraps greedily, word by word, the way the browser does.
export const assertFits = (
  text: string,
  { fontSize, fontWeight, maxWidth, maxLines }: { fontSize: number; fontWeight: number; maxWidth: number; maxLines: number },
) => {
  const width = (s: string) => measureText({ text: s, fontFamily, fontSize, fontWeight: String(fontWeight) }).width;
  let lines = 1;
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (width(word) > maxWidth) throw new Error(`Text does not fit: the word "${word}" is wider than ${maxWidth}px at ${fontSize}px`);
    const next = line ? `${line} ${word}` : word;
    if (width(next) > maxWidth) {
      lines += 1;
      line = word;
    } else {
      line = next;
    }
  }
  if (lines > maxLines) throw new Error(`Text does not fit: "${text}" needs ${lines} lines, the box has ${maxLines}`);
  return lines;
};
