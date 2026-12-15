// Máy chủ tĩnh để chạy thử trên máy: node scripts/serve.js
import { createServer } from 'node:http';
import { exec } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const port = Number(process.env.PORT) || 5090;

const url = `http://localhost:${port}`;
// Với --open thì mở luôn trình duyệt mặc định (dùng cho tệp bấm đúp trên Windows).
const openBrowser = () => {
  if (process.argv.includes('--open')) exec(`start "" "${url}"`);
};

const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(root, path));
  if (!file.startsWith(root.endsWith(sep) ? root : root + sep)) return res.writeHead(403).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

server.on('error', (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.log('Game dang mo san.');
  openBrowser();
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Mia Chocolate: ${url}\nDung dong cua so nay khi be dang choi.`);
  openBrowser();
});
