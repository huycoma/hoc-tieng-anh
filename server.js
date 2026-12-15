// Chạy thử trên máy: node server.js (laptop: http://localhost:5110, iPhone cùng Wi-Fi: địa chỉ in ra bên dưới).
import { createServer } from 'node:http';
import { exec } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT) || 5110;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json',
};

const server = createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(ROOT, path));
    const type = TYPES[extname(file)];
    if (!file.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep) || !type) throw new Error('not found');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('Không tìm thấy');
  }
});

const open = () => { if (process.argv.includes('--open')) exec(`start "" "http://localhost:${PORT}"`); };
server.on('error', e => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.log('Ung dung dang mo san.');
  open();
});
server.listen(PORT, () => {
  console.log(`Trên laptop:  http://localhost:${PORT}`);
  for (const list of Object.values(networkInterfaces())) {
    for (const n of list) if (n.family === 'IPv4' && !n.internal) console.log(`Trên iPhone:  http://${n.address}:${PORT}  (cùng Wi-Fi; micro cần bản trên mạng)`);
  }
  open();
});
