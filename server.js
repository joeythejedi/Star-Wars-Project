import { serveCrew } from './crew-service.js';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('.', import.meta.url));
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
  '.md': 'text/plain',
};
http
  .createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (pathname === '/api/crew') {
        await serveCrew(req, res);
        return;
      }
      const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
      if (!file.startsWith(root) || !Object.hasOwn(types, path.extname(file))) {
        res.writeHead(404).end('Not found');
        return;
      }
      const data = await readFile(file);
      res
        .writeHead(200, {
          'Content-Type':
            types[path.extname(file)] +
            (['.html', '.css', '.js', '.svg', '.json', '.md'].includes(path.extname(file))
              ? '; charset=utf-8'
              : ''),
          'X-Content-Type-Options': 'nosniff',
        })
        .end(data);
    } catch {
      res.writeHead(404).end('Not found');
    }
  })
  .listen(Number(process.env.PORT) || 3000, '0.0.0.0', () =>
    console.log('Outer Rim Operations listening on port ' + (process.env.PORT || 3000))
  );
