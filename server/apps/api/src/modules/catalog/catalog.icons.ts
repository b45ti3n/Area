import type { ServiceIcon } from './catalog.types.js';

/**
 * A 24×24 line icon drawn in `color`, as a standalone SVG document: the clients show it
 * as an image (`<img src="data:image/svg+xml,…">`), so it can't rely on CSS around it.
 *
 * @param color The colour of the strokes, and of the tile behind the icon.
 * @param shapes The SVG elements inside the icon.
 */
function lineIcon(color: string, shapes: string): ServiceIcon {
  return {
    svg:
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" ` +
      `stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">` +
      `${shapes}</svg>`,
    color,
  };
}

/** A clock. */
export const TIMER_ICON = lineIcon(
  '#fb923c',
  '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
);

/** A speech bubble. */
export const DISCORD_ICON = lineIcon(
  '#34d399',
  '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
);

/** An envelope. */
export const GMAIL_ICON = lineIcon(
  '#f472b6',
  '<rect x="2" y="4" width="20" height="16" rx="2"/>' +
    '<path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
);
