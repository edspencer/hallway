// What the dashboard's app cards (src/components/AppCard.tsx) and the daemon's generated ones (server/thumbs/card.ts)
// both work out about an app's icon: its colour, its monogram, and how large it can be drawn. Pure: pixels in, no DOM
// and no Node, so both sides use it and it's tested under node.

/** How many fallback paints tokens.css defines (`--hw-paint-0` …). */
export const PAINTS = 10;

/** A stable 32-bit hash (FNV-1a). */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** The paint for something without an icon colour: the same slug always gets the same one. */
export const paintIndex = (key: string) => hash(key) % PAINTS;

/** A monogram: the first letter or digit of each of the first two words (`Log viewer` → `LV`, `slides` → `S`). */
export function monogram(name: string): string {
  const words = name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/[\s_\-./@]+/)
    .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter(Boolean);
  if (!words.length) return '?';
  const first = [...words[0]][0]!.toUpperCase();
  return words.length > 1 ? first + [...words[1]][0]!.toUpperCase() : first;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

/**
 * The dominant colour of an image's RGBA pixels: quantise to 4 bits a channel, then take the most frequent bucket
 * that is opaque and saturated enough to be a brand colour (not a white background, a black outline or grey text),
 * returned as its average. Null when nothing qualifies (a monochrome icon: the hashed paint is better than grey).
 */
export function dominantColour(rgba: ArrayLike<number>): string | null {
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    const r = rgba[i]!;
    const g = rgba[i + 1]!;
    const b = rgba[i + 2]!;
    if (rgba[i + 3]! < 160) continue;
    const [, s, l] = rgbToHsl(r, g, b);
    if (s < 0.28 || l < 0.12 || l > 0.9) continue;
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const k = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    k.n++;
    k.r += r;
    k.g += g;
    k.b += b;
    buckets.set(key, k);
  }
  let best: { n: number; r: number; g: number; b: number } | null = null;
  for (const k of buckets.values()) if (!best || k.n > best.n) best = k;
  // a stray coloured pixel or two isn't a colour scheme
  if (!best || best.n < 6) return null;
  const hex = (v: number) => Math.round(v / best!.n).toString(16).padStart(2, '0');
  return `#${hex(best.r)}${hex(best.g)}${hex(best.b)}`;
}

/** The size an icon is drawn at on an app card, in CSS pixels. */
export const ICON_SIZE = 64;

/** How an icon is drawn in its `ICON_SIZE` square: how large, and on what. */
export interface IconFit {
  /** CSS pixels: `ICON_SIZE` for an icon that stands by itself, less for one that sits on a tile. */
  size: number;
  /** Null: it carries its own shape. `light` or `dark`: the tile it needs behind it to be seen. */
  tile: 'light' | 'dark' | null;
}

/**
 * How large an icon can be drawn, from its RGBA pixels (any size) and the longer edge of the image itself (null: it
 * scales, or nobody knows). One that fills its square is an app icon and stands by itself. A bare glyph on
 * transparency could be any colour, so it gets a tile that contrasts with it; and a small bitmap would only be a blur
 * at full size, so it stays near its own size, on a tile that makes up the rest.
 */
export function iconFit(rgba: ArrayLike<number>, px: number | null): IconFit {
  let opaque = 0;
  let luma = 0;
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if (rgba[i + 3]! < 160) continue;
    opaque++;
    luma += (0.2126 * rgba[i]! + 0.7152 * rgba[i + 1]! + 0.0722 * rgba[i + 2]!) / 255;
  }
  // a disc covers 79% of its square, a rounded square over 90%
  const glyph = opaque / Math.max(1, rgba.length / 4) < 0.7;
  const small = px !== null && px < ICON_SIZE;
  if (!glyph && !small) return { size: ICON_SIZE, tile: null };
  return { size: small ? Math.min(40, Math.max(32, px)) : 42, tile: glyph && opaque > 0 && luma / opaque > 0.8 ? 'dark' : 'light' };
}
