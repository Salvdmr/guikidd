// Sirve dist/ como lo hará Vercel: si la ruta no es un archivo, entrega index.html.
// Uso: npx expo export -p web && node scripts/servir-web.mjs
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const RAIZ = new URL('../dist/', import.meta.url).pathname;
const PUERTO = Number(process.env.PORT ?? 8090);
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
  '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.wav': 'audio/wav', '.wasm': 'application/wasm',
};

createServer(async (req, res) => {
  const ruta = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  let archivo = join(RAIZ, ruta);
  const existe = archivo.startsWith(RAIZ) && (await stat(archivo).then((s) => s.isFile(), () => false));
  if (!existe) archivo = join(RAIZ, 'index.html');
  res.writeHead(200, { 'Content-Type': TIPOS[extname(archivo)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(await readFile(archivo));
}).listen(PUERTO, '127.0.0.1', () => console.log(`Guikidd web en http://localhost:${PUERTO}`));
