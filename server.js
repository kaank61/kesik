// Kesik oyun sunucusu: public/ klasörünü sunar ve /ws üzerinden çevrimiçi odaları yönetir.
// Her bağlantı kendi "presence" nesnesini gönderir; sunucu aynı oda kodundaki herkese
// güncel listeyi iletir. Oyun mantığı tarayıcıda, odayı kuran oyuncuda çalışır.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const MAX_MSG = 8 * 1024;
const MAX_CLIENTS = 2000;

const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/healthz') { res.writeHead(200); return res.end('ok'); }
  const file = path.normalize(path.join(PUB, url === '/' ? 'index.html' : url));
  if (!file.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Bulunamadı'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: MAX_MSG });
const clients = new Map(); // id -> { ws, presence }
const codeOf = c => (c && c.presence && typeof c.presence.code === 'string') ? c.presence.code : null;

function broadcast(code) {
  if (!code) return;
  const members = [...clients.entries()].filter(([, c]) => codeOf(c) === code);
  const msg = JSON.stringify({ t: 'peers', peers: members.map(([peer, c]) => ({ peer, presence: c.presence })) });
  for (const [, c] of members) if (c.ws.readyState === 1) c.ws.send(msg);
}

wss.on('connection', ws => {
  if (clients.size >= MAX_CLIENTS) return ws.close(1013, 'dolu');
  let id = null, tokens = 40, last = Date.now();
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', raw => {
    // basit hız sınırı: saniyede ~20 mesaj
    const now = Date.now(); tokens = Math.min(40, tokens + (now - last) / 50); last = now;
    if (tokens < 1) return; tokens--;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || m.t !== 'p' || typeof m.id !== 'string' || !/^[a-z0-9]{6,32}$/.test(m.id)) return;
    if (!m.p || typeof m.p !== 'object' || Array.isArray(m.p)) return;
    if (id && id !== m.id) return;
    if (!id) {
      id = m.id;
      const old = clients.get(id);
      if (old && old.ws !== ws) old.ws.close(4000, 'yeni bağlantı');
    }
    const prev = codeOf(clients.get(id));
    clients.set(id, { ws, presence: m.p });
    const code = codeOf(clients.get(id));
    if (prev && prev !== code) broadcast(prev);
    if (code) broadcast(code);
    else if (ws.readyState === 1) ws.send(JSON.stringify({ t: 'peers', peers: [{ peer: id, presence: m.p }] }));
  });
  ws.on('close', () => {
    if (!id) return;
    const c = clients.get(id);
    if (c && c.ws === ws) { clients.delete(id); broadcast(codeOf(c)); }
  });
});

// kopan bağlantıları temizle
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false; ws.ping();
  }
}, 25000);

server.listen(PORT, () => console.log(`Kesik http://localhost:${PORT} adresinde çalışıyor`));
