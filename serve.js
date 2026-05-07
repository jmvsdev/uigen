const http = require('http');
const fs = require('fs');
const path = require('path');
const BASE = __dirname;
const MIME = { html:'text/html', jsx:'text/javascript', css:'text/css', js:'text/javascript', png:'image/png', svg:'image/svg+xml' };
http.createServer((req, res) => {
  let url = decodeURIComponent(req.url).split('?')[0];
  if (url === '/') url = '/CRM Gestum.html';
  const file = path.join(BASE, url);
  try {
    const data = fs.readFileSync(file);
    const ext = path.extname(file).slice(1);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  } catch(e) {
    res.writeHead(404); res.end('Not found: ' + url);
  }
}).listen(3333, () => console.log('Server ready at http://localhost:3333'));
