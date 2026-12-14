// Preview the built site: node website/serve.mjs  → http://localhost:4173
// Serves dist/ the way a static host does: /privacy/ → privacy/index.html, unknown paths → 404.html.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.ttf': 'font/ttf', '.txt': 'text/plain', '.xml': 'application/xml' };
const port = Number(process.env.PORT) || 4173;

http.createServer((req, res) => {
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { rel = '/'; }
  let file = path.normalize(path.join(dist, rel));
  if (!file.startsWith(dist)) { res.writeHead(400).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!rel.endsWith('/')) { res.writeHead(301, { location: `${rel}/` }).end(); return; }
    file = path.join(file, 'index.html');
  }
  const found = fs.existsSync(file);
  if (!found) file = path.join(dist, '404.html');
  res.writeHead(found ? 200 : 404, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(port, () => console.log(`Linglo website on http://localhost:${port}`));
