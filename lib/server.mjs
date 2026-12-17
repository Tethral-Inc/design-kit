// A tiny local server: static files from one folder, plus optional JSON routes. Binds to 127.0.0.1 only.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.md': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4', '.woff2': 'font/woff2' };

export function serve(root, { port = 8770, routes = {}, quiet = false } = {}) {
  const base = path.resolve(root);
  const server = http.createServer((req, res) => {
    // Only answer pages that came from this server. Stops another website from posting to it (or reading it
    // through a renamed address) while it runs.
    const host = String(req.headers.host || '');
    const origin = req.headers.origin;
    if (!new RegExp(`^(127\\.0\\.0\\.1|localhost):${server.address().port}$`).test(host) || (origin && origin !== `http://${host}`)) {
      res.writeHead(403); return res.end('local pages only');
    }
    const url = new URL(req.url, `http://${host}`);
    const route = routes[`${req.method} ${url.pathname}`];
    if (route) {
      if (req.method !== 'GET' && !/^application\/json\b/.test(req.headers['content-type'] || '')) { res.writeHead(415); return res.end('send JSON'); }
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 1e6) req.destroy(); });
      req.on('end', async () => {
        try {
          const out = await route(body ? JSON.parse(body) : null, url);
          if (out && typeof out.html === 'string') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(out.html); }
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(out ?? { ok: true }));
        } catch (e) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: String(e.message || e) }));
        }
      });
      return;
    }
    let p;
    try { p = path.join(base, decodeURIComponent(url.pathname)); } catch { res.writeHead(400); return res.end('bad address'); }
    if (p !== base && !p.startsWith(base + path.sep)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!fs.existsSync(p)) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(p).on('error', () => res.end()).pipe(res);
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => {
      if (!quiet) console.log(`Serving ${base} at http://127.0.0.1:${port}/  (Ctrl+C to stop)`);
      resolve(server);
    });
  });
}

export function openInBrowser(url) {
  const { platform } = process;
  const [cmd, args] = platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  import('node:child_process').then(({ spawn }) => spawn(cmd, args, { stdio: 'ignore', detached: true }).unref());
}
