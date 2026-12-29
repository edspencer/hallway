// Tier-3 thumbnails (D13, D55, D79): a generated card, the picture an app card shows with `thumbnails.mode: card`. An SVG
// with the app's icon (or its monogram) large on a wash of its colour, its framework in the corner and `repo @ branch`
// underneath. Not its name or address: the dashboard prints those right below the picture. Rendered to PNG by resvg with
// the bundled fonts only (assets/fonts/, made by scripts/card-fonts.py), so the same app gives the same bytes on every
// machine and nothing scans the system's fonts.
//
// The colours are tokens.css's (the paints, their lift and shade, the tile). The daemon can't read that file at run time
// (it isn't shipped), so they are copied here and test/thumbs-tiers.test.ts checks they still match (D28).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { ICON_SIZE, dominantColour, iconFit, monogram, paintIndex } from '../../shared/icons.js';
import { ROOT } from '../config.js';

export const FONT_DIR = path.join(ROOT, 'assets', 'fonts');
export const FONT_FILES = ['Fraunces-SemiBold.ttf', 'Inter-Medium.ttf', 'JetBrainsMono-Regular.ttf'];

/** The card's size in CSS pixels; the PNG is drawn at `ZOOM`× (the size a screenshot is stored at, ~640×400). */
export const CARD = { width: 320, height: 200 };
export const ZOOM = 2;
/** Bump when the drawing changes, so every card's ETag (and so its URL) does too. */
const DESIGN = 3;

/** tokens.css: `--hw-paint-0` … `--hw-paint-9` (for an app with no icon colour), and what paint lightens and darkens to. */
export const PALETTE = {
  paints: ['#4f6b8a', '#7a5a8c', '#3f7a6e', '#8a5a3c', '#6b7a3f', '#8a4f5a', '#4f7f8f', '#8a7440', '#5f5a8f', '#8a6a7f'],
  lift: '#fff3e0',
  shade: '#0d0a07',
  mute: '#3a3029',
  /** `--hw-bg-sunken` (dark), what the wash of colour is laid on. */
  ground: '#100d0b',
  /** `--hw-text` (dark). */
  ink: '#ede4d8',
};

/** What a card shows. Everything but the name may be missing. */
export interface CardModel {
  slug: string;
  name: string;
  framework: string | null;
  repo: string | null;
  branch: string | null;
  /** The ETag of the icon drawn on it, so a new icon is a new card. Null: a monogram. */
  icon: string | null;
}

/** An app's favicon, as the icon cache has it. */
export interface CardIcon {
  body: Uint8Array;
  contentType: string;
  /** Its longer edge in pixels; null when it scales. */
  size: number | null;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** `a` mixed `t` (0–1) of the way towards `b`, as hex. */
export function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, '0')).join('');
}

/** Cut `s` to `max` characters, with an ellipsis. */
function fit(s: string, max: number): string {
  const chars = [...s];
  return chars.length <= max ? s : chars.slice(0, Math.max(1, max - 1)).join('') + '…';
}

/** JetBrains Mono's advance is 0.6 em for every glyph, so mono text is measured exactly. */
const MONO_EM = 0.6;

/** The PNG inside an `.ico` (its largest PNG frame), or null: resvg draws PNG, JPEG, GIF and SVG, not ICO. */
export function icoPng(b: Uint8Array): Uint8Array | null {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let best: Uint8Array | null = null;
  let width = 0;
  for (let i = 0; b.length >= 6 && i < v.getUint16(4, true) && 22 + i * 16 <= b.length; i++) {
    const w = b[6 + i * 16]! || 256;
    const at = v.getUint32(18 + i * 16, true);
    const png = b[at] === 0x89 && b[at + 1] === 0x50 && b[at + 2] === 0x4e && b[at + 3] === 0x47;
    if (png && w > width) [best, width] = [b.subarray(at, at + v.getUint32(14 + i * 16, true)), w];
  }
  return best;
}

const DRAWABLE = ['image/png', 'image/jpeg', 'image/gif', 'image/svg+xml'];

/** An icon as resvg can draw it, with its colour and how large to draw it; null when it can't (a WebP, a broken file). */
function drawable(icon: CardIcon | null) {
  if (!icon) return null;
  const png = icon.contentType === 'image/x-icon' ? icoPng(icon.body) : null;
  const type = png ? 'image/png' : icon.contentType;
  if (!DRAWABLE.includes(type)) return null;
  const href = `data:${type};base64,${Buffer.from(png ?? icon.body).toString('base64')}`;
  try {
    const n = 32;
    const px = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${n}" height="${n}"><image width="${n}" height="${n}" xlink:href="${href}"/></svg>`, { font: { loadSystemFonts: false } }).render().pixels;
    if (!px.some((v, i) => i % 4 === 3 && v > 0)) return null; // it drew nothing
    return { href, colour: dominantColour(px), fit: iconFit(px, icon.size) };
  } catch {
    return null;
  }
}

/** The card as SVG (320×200 user units). Pure: the same model and icon always give the same string. */
export function cardSvg(m: CardModel, icon: CardIcon | null = null): string {
  const { width: W, height: H } = CARD;
  const pic = drawable(icon);
  const hue = pic?.colour ?? PALETTE.paints[paintIndex(m.slug)]!;
  const muted = mix(hue, PALETTE.mute, 0.18);
  const where = m.repo ? (m.branch ? `${m.repo} @ ${m.branch}` : m.repo) : m.branch;
  // the dashboard shows the card about 200 px wide, cropped a little at the foot: everything is drawn to be read there
  const cx = W / 2;
  const cy = where ? 88 : 98;
  const S = 104;
  const out: string[] = [
    `<defs><radialGradient id="w" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="190"><stop offset="0" stop-color="${mix(PALETTE.ground, hue, 0.5)}"/><stop offset="1" stop-color="${mix(PALETTE.ground, hue, 0.16)}"/></radialGradient>`,
    `<linearGradient id="p" x1="0.2" y1="0" x2="0.8" y2="1"><stop offset="0" stop-color="${mix(hue, PALETTE.lift, 0.22)}"/><stop offset="0.45" stop-color="${muted}"/><stop offset="1" stop-color="${mix(hue, PALETTE.shade, 0.3)}"/></linearGradient></defs>`,
    `<rect width="${W}" height="${H}" fill="url(#w)"/>`,
  ];

  const plate = (fill: string) => `<rect x="${cx - S / 2}" y="${cy - S / 2}" width="${S}" height="${S}" rx="${S * 0.24}" fill="${fill}"/>`;
  if (pic) {
    if (pic.fit.tile) out.push(plate(pic.fit.tile === 'light' ? PALETTE.lift : 'url(#p)'));
    const s = (S * pic.fit.size) / ICON_SIZE;
    out.push(`<image x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" xlink:href="${pic.href}"/>`);
  } else {
    out.push(plate('url(#p)'), `<text x="${cx}" y="${cy + 15.5}" text-anchor="middle" font-family="Fraunces" font-size="44" fill="${PALETTE.lift}">${esc(monogram(m.name))}</text>`);
  }

  if (m.framework) {
    const fs = 15;
    const fw = fit(m.framework.toLowerCase(), 16);
    out.push(
      `<rect x="12" y="12" width="${([...fw].length * fs * MONO_EM + 18).toFixed(1)}" height="26" rx="13" fill="${PALETTE.shade}" fill-opacity="0.45"/>`,
      `<text x="21" y="30" font-family="JetBrains Mono" font-size="${fs}" fill="${PALETTE.ink}">${esc(fw)}</text>`,
    );
  }
  // clear of the state's badge, on the dashboard, in the bottom right corner
  if (where) out.push(`<text x="${cx}" y="160" text-anchor="middle" font-family="JetBrains Mono" font-size="16" fill="${PALETTE.ink}">${esc(fit(where, Math.floor((W - 88) / (16 * MONO_EM))))}</text>`);

  return [`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`, ...out, `</svg>`].join('\n');
}

let fontPaths: string[] | null = null;

/** The card's font files in `dir`. Throws if one is missing: resvg would silently draw no text at all. */
export function cardFonts(dir = FONT_DIR): string[] {
  const paths = FONT_FILES.map((f) => path.join(dir, f));
  const missing = paths.filter((p) => !fs.existsSync(p));
  if (missing.length) throw new Error(`the card's fonts are missing (${missing.join(', ')}): reinstall Hallway`);
  return paths;
}

/** An SVG as PNG at `zoom`×, with the bundled fonts only: the same bytes on every machine, and no system font scan. */
export function svgToPng(svg: string, zoom = ZOOM): Buffer {
  fontPaths ??= cardFonts();
  const r = new Resvg(svg, {
    fitTo: { mode: 'zoom', value: zoom },
    font: { fontFiles: fontPaths, loadSystemFonts: false, defaultFontFamily: 'Inter', sansSerifFamily: 'Inter', serifFamily: 'Fraunces', monospaceFamily: 'JetBrains Mono' },
  });
  return r.render().asPng();
}

/** A card's ETag, from what it shows (no need to draw it to know whether it changed). */
export function cardEtag(m: CardModel): string {
  return `"c${crypto.createHash('sha256').update(JSON.stringify([DESIGN, m])).digest('hex').slice(0, 15)}"`;
}
