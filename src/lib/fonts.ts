// Fonts for the web page tool. The font files live in this site's own `static/fonts` folder, so the
// code a ninja sees points at the live club site. The preview frames are sandboxed and may only load
// fonts from this site, so `localFonts` swaps that address for the address the page is really on
// (for example `http://127.0.0.1:5173` while you run `pnpm run dev`). The swap changes only what the
// frame loads, never what the ninja wrote. The font files are sent with a CORS header (see
// `vercel.json` and `vite.config.ts`), because a sandboxed frame has no real origin of its own.
export const FONT_HOST = 'https://club.carrickdojo.com';

// The start of every font address in the snippets, with the slash at the end
export const FONT_ADDRESS = `${FONT_HOST}/fonts/`;

// Points the font addresses in `text` at `origin`, the address the site is running on
export function localFonts(text: string, origin: string): string {
	return text.replaceAll(FONT_ADDRESS, `${origin}/fonts/`);
}
