// How much room words take, and where a line of them may end.
const WIDE = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]|\p{Extended_Pictographic}/u;
const WIDE_LETTERS = 2.5;

/** The width of a text in average Latin letters. */
export const breadth = (text) => [...text].reduce((sum, letter) => sum + (WIDE.test(letter) ? WIDE_LETTERS : 1), 0);

/** The longest start of a text that fits. */
export function startOf(text, width) {
  let taken = 0;
  const fits = [...text].findIndex((letter) => (taken += breadth(letter)) > width);
  return fits < 0 ? text : [...text].slice(0, fits).join('');
}

/** Lets a line end inside any word too long for one, as in scripts written without spaces. */
export function breakable(text, width) {
  const pieces = (word) => {
    const piece = startOf(word, width) || [...word][0];
    return piece.length < word.length ? [piece, ...pieces(word.slice(piece.length))] : [word];
  };
  return text.split(' ').flatMap((word) => (word ? pieces(word) : [])).join(' ');
}

/** As few lines as the width allows, and as even as they can be. */
export function wrap(text, width) {
  const words = text.split(' '), best = [{ lines: [], unevenness: 0 }];
  for (let end = 1; end <= words.length; end++) {
    for (let start = end - 1; start >= 0; start--) {
      const line = words.slice(start, end).join(' '), room = width - breadth(line);
      if (room < 0 && end - start > 1) break;
      const lines = [...best[start].lines, line], unevenness = best[start].unevenness + room ** 2, now = best[end];
      if (!now || lines.length < now.lines.length || (lines.length === now.lines.length && unevenness < now.unevenness)) best[end] = { lines, unevenness };
    }
  }
  return best.at(-1).lines;
}
