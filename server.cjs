'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const subscribe = require('./api/subscribe.js');
const port = Number(process.env.PORT || 5190);
const staticFiles = new Set(['index.html', 'styles.css', 'editorial.css', 'theme.js', 'site-data.js', 'app.js', 'mail-client.js']);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon' };

const server = http.createServer(async (req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch (_) { res.writeHead(400); res.end('Bad request'); return; }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (pathname === '/api/subscribe') {
    let bytes = 0;
    const chunks = [];
    try {
      for await (const chunk of req) {
        bytes += chunk.length;
        if (bytes > 4096) { res.writeHead(413); res.end('Request too large'); return; }
        chunks.push(chunk);
      }
      req.body = JSON.parse(Buffer.concat(chunks).toString('utf8') || 'null');
    } catch (_) { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ok:false,message:'提交格式不正确。'})); return; }
    await subscribe(req, res);
    return;
  }
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, {Allow:'GET, HEAD'}); res.end(); return; }
  const name = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (!staticFiles.has(name) && !/^assets\/[a-zA-Z0-9_-]+\.(svg|png|jpg|ico)$/.test(name)) { res.writeHead(404); res.end('Not found'); return; }
  const file = path.join(__dirname, name);
  try {
    const stat = await fs.promises.stat(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)], 'Content-Length': stat.size, 'Cache-Control':'no-cache' });
    if (req.method === 'HEAD') res.end();
    else fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
  } catch (_) { res.writeHead(404); res.end('Not found'); }
});
server.on('error', error => { console.error(error.message); process.exitCode = 1; });
server.listen(port, '127.0.0.1', () => console.log('小鸡来信：http://127.0.0.1:' + port));
