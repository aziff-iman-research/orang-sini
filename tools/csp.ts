// What the built page may load. Nothing is fetched once the game is up, so this says exactly that.
// A meta tag, because GitHub Pages sends no such header. Not used while developing: live reload needs more.
export const POLICY = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self' data: blob:",
  "connect-src 'self' data: blob:", "media-src 'self' data: blob:", "font-src 'none'", "object-src 'none'",
  "base-uri 'none'", "form-action 'none'",
].join('; ');

export const withPolicy = (html: string): string =>
  html.replace('<meta charset="utf-8" />', `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${POLICY}" />`);
