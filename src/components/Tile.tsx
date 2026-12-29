// A small favicon or monogram tile (the drawer's and the bookmark chips'), and what an icon's pixels say about it: its
// dominant colour, and how large an app card can draw it. They are read from the image in a canvas (shared/icons.ts);
// icons come from the daemon, so the canvas is never tainted.
import { useEffect, useState } from 'react';
import { type IconFit, dominantColour, iconFit, monogram } from '../lib/colour';

export interface IconLook {
  /** Null: no colour worth using (a monochrome icon). */
  colour: string | null;
  fit: IconFit;
}

const looks = new Map<string, IconLook | null>();

/**
 * What the image at `url` looks like (`px`: its longer edge, if the daemon said): undefined until it has loaded, null if
 * it can't be. Cached per URL.
 */
export function useIconLook(url: string | null, px: number | null = null): IconLook | null | undefined {
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!url || looks.has(url)) return;
    let live = true;
    const done = (look: IconLook | null) => {
      looks.set(url, look);
      if (live) redraw((n) => n + 1);
    };
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      let look: IconLook = { colour: null, fit: iconFit([], px) };
      try {
        const n = 32;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = n;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          // as `object-fit: contain` draws it: a wide logo mustn't look as if it filled its square
          const k = n / Math.max(img.naturalWidth, img.naturalHeight, 1);
          const [w, h] = img.naturalWidth && img.naturalHeight ? [img.naturalWidth * k, img.naturalHeight * k] : [n, n];
          ctx.drawImage(img, (n - w) / 2, (n - h) / 2, w, h);
          const { data } = ctx.getImageData(0, 0, n, n);
          look = { colour: dominantColour(data), fit: iconFit(data, px) };
        }
      } catch {
        /* no canvas: the hashed paint, and a tile */
      }
      done(look);
    };
    img.onerror = () => done(null);
    img.src = url;
    return () => {
      live = false;
    };
  }, [url, px]);
  return url ? looks.get(url) : null;
}

/** Is an `icon:` value text to draw (an emoji) rather than `auto` or an image? */
export const isGlyph = (icon: string | undefined) => !!icon && icon !== 'auto' && !/^(https?:|\/|~\/|\.\/)/.test(icon) && !/\.\w{2,4}$/.test(icon) && [...icon].length <= 4;

export function Tile({ name, src, glyph, className = '' }: { name: string; src: string | null; glyph?: string | null; className?: string }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  return (
    <span className={`hw-tile ${className}`} aria-hidden="true">
      {src && !broken ? (
        <img src={src} alt="" width={32} height={32} decoding="async" onError={() => setBroken(true)} />
      ) : glyph ? (
        <span className="hw-tile-glyph">{glyph}</span>
      ) : (
        <span className="hw-tile-mono">{monogram(name)}</span>
      )}
    </span>
  );
}
