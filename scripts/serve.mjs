import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const variant = process.argv[2];
if (!['site', 'dist'].includes(variant)) throw new Error('Choose site or dist');
const dir = resolve(root, variant);
const opts = process.argv.slice(3);
const option = (key, fallback) => {
  const i = opts.indexOf(key);
  return i < 0 ? fallback : opts[i + 1];
};
const port = Number(option('--port', process.env.PORT || 4173));
const host = option('--host', process.env.HOST || '0.0.0.0');
const base = '/' + option('--base', process.env.BASE_PATH || '/').replace(/^\/+|\/+$/g, '');
const prefix = base === '/' ? '/' : base + '/';
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.jpg':'image/jpeg', '.png':'image/png', '.bin':'application/octet-stream' };

const server = createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (base !== '/' && pathname === base) {
      res.writeHead(308, { Location: prefix }).end();
      return;
    }
    if (!pathname.startsWith(prefix)) {
      res.writeHead(404).end('Not found');
      return;
    }
    const relative = pathname.slice(prefix.length) || 'index.html';
    const path = resolve(dir, relative);
    if (!path.startsWith(dir + sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const info = await stat(path);
    if (!info.isFile()) throw new Error('Not a file');
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream', 'Content-Length': info.size, 'Cache-Control':'no-cache', 'X-Content-Type-Options':'nosniff' });
    if (req.method === 'HEAD') res.end();
    else createReadStream(path).on('error', () => res.destroy()).pipe(res);
  } catch {
    if (res.headersSent) res.destroy();
    else res.writeHead(404).end('Not found');
  }
});
server.listen(port, host, () => console.log('Museum preview: http://'+(host === '0.0.0.0' ? '127.0.0.1' : host)+':'+server.address().port+prefix));
