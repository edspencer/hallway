// An app's colour (docs/05-ui.md, "Thumbnails", tier 1): the dominant colour of its icon, or one picked from a hash of its
// slug when it has none. The fallback paints are theme tokens (`--hw-paint-0` … in tokens.css); this only chooses one.
// Reading a colour out of an image's pixels is in shared/icons.ts: the daemon's generated cards do it too.
import { paintIndex } from '../../shared/icons.js';

export { PAINTS, dominantColour, hash, iconFit, monogram, paintIndex, type IconFit } from '../../shared/icons.js';

export const paintVar = (key: string) => `var(--hw-paint-${paintIndex(key)})`;

/** The drawer's tint from an icon's colour: toned down towards the theme's neutral (tokens.css), or the hashed paint. */
export const paintFor = (key: string, colour: string | null) =>
  colour ? `color-mix(in oklab, ${colour} var(--hw-paint-strength), var(--hw-paint-mute))` : paintVar(key);
