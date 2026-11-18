import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { attachOnlineServer } from './src/modes/online/online-server.js';
import path from 'node:path';
const root = path.resolve(fileURLToPath(new URL('.', import.meta.url)));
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
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.md': 'text/plain',
};
export function createGameServer(options = {}) {
  const server = http.createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      // Preserve the old read-only health path for existing Render service settings.
      if (['/api/health', '/api/crew'].includes(pathname) && req.method === 'GET') {
        res
          .writeHead(200, {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
            'Access-Control-Allow-Origin': '*',
          })
          .end(
            JSON.stringify(
              pathname === '/api/crew'
                ? { ok: true, enabled: false, removed: true }
                : { ok: true, online: online.status() }
            )
          );
        return;
      }
      const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
      if (
        !file.startsWith(root + path.sep) ||
        pathname.includes('/node_modules/') ||
        !Object.hasOwn(types, path.extname(file))
      ) {
        res.writeHead(404).end('Not found');
        return;
      }
      const data = await readFile(file);
      const headers = {
        'Content-Type':
          types[path.extname(file)] +
          (['.html', '.css', '.js', '.svg', '.json', '.md'].includes(path.extname(file))
            ? '; charset=utf-8'
            : ''),
        'Content-Length': data.length,
        'X-Content-Type-Options': 'nosniff',
      };
      // Revalidate application modules on navigation; mixed cached releases can show old controls.
      if (['.html', '.css', '.js', '.json'].includes(path.extname(file)))
        headers['Cache-Control'] = 'no-cache';
      // Audio sprites and the trailer need byte ranges for browser seeking.
      if (['.mp3', '.mp4'].includes(path.extname(file))) {
        headers['Accept-Ranges'] = 'bytes';
        headers['Cache-Control'] = 'public, max-age=3600';
        if (req.headers.range) {
          const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
          let start = match?.[1] ? Number(match[1]) : Math.max(0, data.length - Number(match?.[2]));
          let end =
            match?.[1] && match[2] ? Math.min(Number(match[2]), data.length - 1) : data.length - 1;
          if (
            !match ||
            (!match[1] && !match[2]) ||
            !Number.isSafeInteger(start) ||
            !Number.isSafeInteger(end) ||
            start > end ||
            start >= data.length
          ) {
            res.writeHead(416, { 'Content-Range': `bytes */${data.length}` }).end();
            return;
          }
          res.writeHead(206, {
            ...headers,
            'Content-Length': end - start + 1,
            'Content-Range': `bytes ${start}-${end}/${data.length}`,
          });
          res.end(req.method === 'HEAD' ? undefined : data.subarray(start, end + 1));
          return;
        }
      }
      res.writeHead(200, headers).end(req.method === 'HEAD' ? undefined : data);
    } catch {
      res.writeHead(404).end('Not found');
    }
  });
  const online = attachOnlineServer(server, options);
  server.online = online;
  server.on('close', () => online.close());
  return server;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  createGameServer().listen(Number(process.env.PORT) || 3000, '0.0.0.0', () =>
    console.log('Outer Rim Operations listening on port ' + (process.env.PORT || 3000))
  );
