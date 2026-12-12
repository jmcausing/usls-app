// Tiny static server for the USLS Connect demo. No database: all demo data lives in each visitor's browser.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const PORT = Number(process.env.PORT || 8080);
const ROOT = process.env.WEB_DIR || new URL('../web/dist', import.meta.url).pathname;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.txt': 'text/plain' };
const SECURITY = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'SAMEORIGIN',
  'X-Robots-Tag': 'noindex, nofollow', 'Permissions-Policy': 'geolocation=(), microphone=(), camera=()' };

async function send(res, file, cache) {
  const body = await readFile(file);
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': cache, ...SECURITY });
  res.end(body);
}

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    const file = normalize(join(ROOT, path));
    if (file.startsWith(ROOT) && path !== '/' && (await stat(file).catch(() => null))?.isFile()) {
      const immutable = path.startsWith('/assets/');
      return await send(res, file, immutable ? 'public, max-age=31536000, immutable' : path === '/sw.js' ? 'no-cache' : 'public, max-age=3600');
    }
    await send(res, join(ROOT, 'index.html'), 'no-cache');   // SPA fallback
  } catch (e) {
    res.writeHead(500, { 'Content-Type': 'text/plain' }); res.end('error');
  }
}).listen(PORT, () => console.log(`USLS Connect demo on :${PORT} serving ${ROOT}`));
