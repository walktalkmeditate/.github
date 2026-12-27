import fs from 'node:fs';
import subsetFont from 'subset-font';

const FACES = { normal: 'CG', italic: 'CGI' };
const file = (style) => fs.readFileSync(new URL(`../fonts/cormorant-garamond-latin-500-${style}.woff2`, import.meta.url));

/** Puts into each tile only the letters it uses. */
export async function letter(tiles) {
  const fonts = Object.fromEntries(Object.keys(FACES).map((style) => [style, file(style)]));
  const face = async (style, text) => {
    const subset = await subsetFont(fonts[style], text, { targetFormat: 'woff2' });
    return `@font-face{font-family:${FACES[style]};font-weight:500;font-style:${style};src:url(data:font/woff2;base64,${subset.toString('base64')}) format("woff2")}`;
  };
  return new Map(await Promise.all([...tiles].map(async ([key, { svg, letters }]) => {
    const faces = await Promise.all(Object.entries(letters).filter(([, text]) => text).map(([style, text]) => face(style, text)));
    return [key, svg.replace('{{FONTS}}', () => faces.join(''))];
  })));
}
