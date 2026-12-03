// LocalDrop Online - server "signaling" + file statis.
// Server HANYA mempertemukan perangkat (satu jaringan = satu grup).
// File tidak pernah lewat server: dikirim langsung antar-perangkat via WebRTC.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };

const server = http.createServer((req, res) => {
  let p = req.url.split('?')[0];
  if (p === '/') p = '/index.html';
  const f = path.join(PUB, path.normalize(p));
  if (!f.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
});

// Grup = IP publik yang sama (Wi-Fi/hotspot yang sama). Jika diakses langsung
// lewat IP lokal (tes di rumah, tanpa proxy) semua dianggap satu grup "lan".
function groupOf(req) {
  let ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '';
  ip = ip.replace(/^::ffff:/, '');
  if (/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|fe80:|f[cd][0-9a-f]{2}:)/i.test(ip)) return 'lan';
  if (ip.includes(':')) return ip.split(':').slice(0, 4).join(':'); // IPv6: awalan /64
  return ip;
}

const wss = new WebSocketServer({ server });
const peers = new Map(); // id -> { id, ws, group, name, device }

const send = (ws, obj) => { if (ws.readyState === 1) ws.send(JSON.stringify(obj)); };

function pushPeers(group) {
  const list = [...peers.values()].filter(p => p.group === group && p.name);
  for (const p of list) {
    send(p.ws, {
      type: 'peers',
      peers: list.filter(q => q !== p).map(q => ({ id: q.id, name: q.name, device: q.device })),
    });
  }
}

wss.on('connection', (ws, req) => {
  const me = { id: crypto.randomUUID().slice(0, 8), ws, group: groupOf(req), name: '', device: '' };
  peers.set(me.id, me);

  ws.on('message', raw => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (m.type === 'hello') {
      me.name = String(m.name || 'Perangkat').slice(0, 40);
      me.device = String(m.device || '').slice(0, 20);
      send(ws, { type: 'welcome', id: me.id });
      pushPeers(me.group);
    } else if (m.type === 'signal') {
      const to = peers.get(m.to);
      if (to && to.group === me.group) send(to.ws, { type: 'signal', from: me.id, data: m.data });
    }
  });
  ws.on('close', () => { peers.delete(me.id); pushPeers(me.group); });
  ws.on('error', () => {});
});

// keep-alive supaya koneksi tidak diputus proxy hosting
setInterval(() => wss.clients.forEach(c => c.ping()), 30000);

server.listen(PORT, () => {
  console.log('LocalDrop Online jalan di port ' + PORT);
  for (const list of Object.values(os.networkInterfaces()))
    for (const i of list || []) if (i.family === 'IPv4' && !i.internal) console.log('  http://' + i.address + ':' + PORT);
});
