/**
 * WebSocket Realtime Server (RFC 6455 thuần Node.js — không cần npm install)
 * - Nhận kết nối WebSocket từ trình duyệt tại ws://HOST:8089/ws?date=YYYY-MM-DD&court=...&code=...&channel=...
 * - Nhận sự kiện đẩy tức thì từ PHP tại POST http://127.0.0.1:8089/emit
 * - Phát realtime trong vài chục mili-giây tới mọi tab đang mở (đặt sân, chi tiết sân, thanh toán, kênh chủ sân)
 */

import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const SNAPSHOT_PHP = path.join(__dirname, 'snapshot.php');

function loadEnvFile() {
  const envPath = path.join(ROOT_DIR, '.env');
  const map = {};
  if (!fs.existsSync(envPath)) return map;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || !line.includes('=')) continue;
    const eq = line.indexOf('=');
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    map[k] = v;
  }
  return map;
}

const ENV = loadEnvFile();
const WS_PORT = Number(process.env.WS_PORT || ENV.WS_PORT || 8089);

function resolvePhpBin() {
  if (process.env.PHP_BIN && fs.existsSync(process.env.PHP_BIN)) return process.env.PHP_BIN;
  const laragonPhpRoot = 'C:\\laragon\\bin\\php';
  if (fs.existsSync(laragonPhpRoot)) {
    const dirs = fs.readdirSync(laragonPhpRoot).sort().reverse();
    for (const d of dirs) {
      const exe = path.join(laragonPhpRoot, d, 'php.exe');
      if (fs.existsSync(exe)) return exe;
    }
  }
  return 'php';
}

const PHP_BIN = resolvePhpBin();
const clients = new Set();
const dateCache = new Map(); // date -> { state, fetchedAt }
const inFlightSnapshots = new Map(); // date -> Promise

const WS_MAGIC = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

function encodeFrame(opcode, payloadBuf = Buffer.alloc(0)) {
  const len = payloadBuf.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = len;
  } else if (len <= 0xffff) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payloadBuf]);
}

function sendJson(client, obj) {
  if (!client || client.closed || !client.socket || client.socket.destroyed) return;
  try {
    const buf = Buffer.from(JSON.stringify(obj), 'utf8');
    client.socket.write(encodeFrame(0x1, buf));
  } catch {
    closeClient(client);
  }
}

function closeClient(client) {
  if (!client || client.closed) return;
  client.closed = true;
  clients.delete(client);
  try {
    client.socket.write(encodeFrame(0x8));
    client.socket.end();
  } catch { }
}

function decodeFrames(client, chunk) {
  client.buffer = Buffer.concat([client.buffer, chunk]);
  while (client.buffer.length >= 2) {
    const b0 = client.buffer[0];
    const b1 = client.buffer[1];
    const opcode = b0 & 0x0f;
    const masked = (b1 & 0x80) !== 0;
    let payloadLen = b1 & 0x7f;
    let offset = 2;

    if (payloadLen === 126) {
      if (client.buffer.length < 4) return;
      payloadLen = client.buffer.readUInt16BE(2);
      offset = 4;
    } else if (payloadLen === 127) {
      if (client.buffer.length < 10) return;
      const bigLen = client.buffer.readBigUInt64BE(2);
      if (bigLen > 1048576n) {
        closeClient(client);
        return;
      }
      payloadLen = Number(bigLen);
      offset = 10;
    }

    const maskOffset = offset;
    if (masked) offset += 4;
    if (client.buffer.length < offset + payloadLen) return;

    const payload = Buffer.from(client.buffer.subarray(offset, offset + payloadLen));
    if (masked) {
      const mask = client.buffer.subarray(maskOffset, maskOffset + 4);
      for (let i = 0; i < payload.length; i++) {
        payload[i] ^= mask[i % 4];
      }
    }
    client.buffer = client.buffer.subarray(offset + payloadLen);

    if (opcode === 0x8) {
      closeClient(client);
      return;
    }
    if (opcode === 0x9) {
      try { client.socket.write(encodeFrame(0xA, payload)); } catch { closeClient(client); }
      continue;
    }
    if (opcode === 0xA) {
      client.lastPong = Date.now();
      continue;
    }
    if (opcode === 0x1) {
      handleClientMessage(client, payload.toString('utf8'));
    }
  }
}

function localTodayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function fetchSnapshot(date, force = false) {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? date : localTodayIso();
  const cached = dateCache.get(safeDate);
  if (!force && cached && (Date.now() - cached.fetchedAt) < 10000) {
    return Promise.resolve(cached.state);
  }
  if (!force && inFlightSnapshots.has(safeDate)) {
    return inFlightSnapshots.get(safeDate);
  }
  const p = new Promise((resolve) => {
    execFile(PHP_BIN, [SNAPSHOT_PHP, safeDate], { cwd: ROOT_DIR, timeout: 6000 }, (err, stdout) => {
      inFlightSnapshots.delete(safeDate);
      if (err || !stdout) {
        return resolve(cached ? cached.state : null);
      }
      try {
        const state = JSON.parse(stdout);
        dateCache.set(safeDate, { state, fetchedAt: Date.now() });
        resolve(state);
      } catch {
        resolve(cached ? cached.state : null);
      }
    });
  });
  inFlightSnapshots.set(safeDate, p);
  return p;
}

async function sendStateToClient(client, force = false) {
  if (!client || client.closed || !client.date) return;
  const state = await fetchSnapshot(client.date, force);
  if (!state || client.closed) return;
  if (state.hash && state.hash === client.lastHash) return;
  client.lastHash = state.hash || '';
  sendJson(client, { event: 'slots_update', data: state });
}

function isControlChannel(channel) {
  return channel === 'owner' || channel === 'admin' || channel === 'notifications';
}

function handleClientMessage(client, rawText) {
  let msg;
  try {
    msg = JSON.parse(rawText);
  } catch {
    return;
  }
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'ping') {
    client.lastPong = Date.now();
    sendJson(client, { event: 'pong', ts: Date.now() });
    return;
  }
  if (msg.type === 'subscribe') {
    const nextDate = typeof msg.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(msg.date) ? msg.date : client.date;
    const dateChanged = nextDate && nextDate !== client.date;
    const nextCourtId = typeof msg.courtId === 'string' ? msg.courtId : client.courtId;
    const courtChanged = nextCourtId !== client.courtId;
    if (nextDate) client.date = nextDate;
    client.courtId = nextCourtId;
    if (typeof msg.bookingCode === 'string') client.bookingCode = msg.bookingCode.toUpperCase();
    if (typeof msg.channel === 'string') client.channel = msg.channel;
    if (msg.userId !== undefined && msg.userId !== null) client.userId = String(msg.userId);
    if (dateChanged || courtChanged || msg.force) {
      client.lastHash = '';
      if (!isControlChannel(client.channel)) {
        sendStateToClient(client, Boolean(msg.force));
      }
    }
  }
}

function broadcastFromEmit(payload) {
  const safeDate = typeof payload.date === 'string' ? payload.date : '';
  const state = payload.state && typeof payload.state === 'object' ? payload.state : null;
  if (safeDate && state) {
    dateCache.set(safeDate, { state, fetchedAt: Date.now() });
  }

  const targetUserId = payload.userId !== undefined && payload.userId !== null ? String(payload.userId) : '';

  for (const client of clients) {
    if (client.closed) continue;

    if (safeDate && state && client.date === safeDate && !isControlChannel(client.channel)) {
      if (!state.hash || state.hash !== client.lastHash) {
        client.lastHash = state.hash || '';
        sendJson(client, { event: 'slots_update', data: state });
      }
    }

    if (payload.event === 'notif_update') {
      const matchesNotifClient =
        client.channel === 'notifications' && (!targetUserId || !client.userId || client.userId === targetUserId);
      const matchesOwnerScope =
        client.channel === 'owner' && payload.roleScope === 'owner' && (!targetUserId || !client.userId || client.userId === targetUserId);
      const matchesAdminScope =
        client.channel === 'admin' && payload.roleScope === 'admin' && (!targetUserId || !client.userId || client.userId === targetUserId);
      if (matchesNotifClient || matchesOwnerScope || matchesAdminScope) {
        sendJson(client, {
          event: 'notif_update',
          data: {
            userId: targetUserId,
            roleScope: payload.roleScope || '',
            type: payload.type || 'system',
            timestamp: payload.timestamp || Math.floor(Date.now() / 1000),
          },
        });
      }
      continue;
    }

    const code = (payload.bookingCode || '').toUpperCase();
    const targetOwnerId = payload.ownerId !== undefined && payload.ownerId !== null && Number(payload.ownerId) > 0
      ? String(payload.ownerId)
      : '';
    const matchesCode = code && client.bookingCode && client.bookingCode === code;
    const matchesOwnerChannel = client.channel === 'owner'
      && (!targetOwnerId || (client.userId && String(client.userId) === targetOwnerId));
    const matchesAdminChannel = client.channel === 'admin';
    if (matchesCode || matchesOwnerChannel || matchesAdminChannel) {
      sendJson(client, {
        event: 'booking_update',
        data: {
          reason: payload.event || 'booking_update',
          date: safeDate,
          courtId: payload.courtId || '',
          ownerId: targetOwnerId,
          bookingCode: code,
          bookingStatus: payload.bookingStatus || '',
          paymentStatus: payload.paymentStatus || '',
          timestamp: payload.timestamp || Math.floor(Date.now() / 1000),
        },
      });
    }
  }

  if (safeDate && !state) {
    fetchSnapshot(safeDate, true).then((fresh) => {
      if (!fresh) return;
      for (const client of clients) {
        if (!client.closed && client.date === safeDate && !isControlChannel(client.channel)) {
          if (!fresh.hash || fresh.hash !== client.lastHash) {
            client.lastHash = fresh.hash || '';
            sendJson(client, { event: 'slots_update', data: fresh });
          }
        }
      }
    });
  }
}

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url.startsWith('/health')) {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, clients: clients.size, port: WS_PORT }));
    return;
  }

  if (req.method === 'POST' && req.url.startsWith('/emit')) {
    const remote = req.socket.remoteAddress || '';
    const isLoopback = remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
    if (!isLoopback) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end('{"ok":false,"error":"Loopback only"}');
      return;
    }

    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 2 * 1024 * 1024) req.destroy();
    });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        broadcastFromEmit(payload);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, deliveredTo: clients.size }));
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end('{"ok":false,"error":"Invalid JSON"}');
      }
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('WebSocket Server Running');
});

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }
  const accept = crypto.createHash('sha1').update(key + WS_MAGIC).digest('base64');
  socket.write([
    'HTTP/1.1 101 Switching Protocols',
    'Upgrade: websocket',
    'Connection: Upgrade',
    `Sec-WebSocket-Accept: ${accept}`,
    '\r\n',
  ].join('\r\n'));

  const u = new URL(req.url || '/ws', `http://127.0.0.1:${WS_PORT}`);
  const client = {
    socket,
    buffer: Buffer.alloc(0),
    date: u.searchParams.get('date') || localTodayIso(),
    courtId: u.searchParams.get('court') || '',
    bookingCode: (u.searchParams.get('code') || '').toUpperCase(),
    channel: u.searchParams.get('channel') || 'slots',
    userId: String(u.searchParams.get('userId') || ''),
    lastHash: u.searchParams.get('lastHash') || '',
    lastPong: Date.now(),
    closed: false,
  };
  clients.add(client);

  socket.on('data', (chunk) => decodeFrames(client, chunk));
  socket.on('error', () => closeClient(client));
  socket.on('close', () => {
    client.closed = true;
    clients.delete(client);
  });

  if (!isControlChannel(client.channel)) {
    sendStateToClient(client, false);
  }
});

// Heartbeat mỗi 20 giây để dọn kết nối đứt ngầm
setInterval(() => {
  const now = Date.now();
  for (const client of clients) {
    if (client.closed) continue;
    if (now - client.lastPong > 65000) {
      closeClient(client);
      continue;
    }
    try {
      client.socket.write(encodeFrame(0x9));
    } catch {
      closeClient(client);
    }
  }
}, 20000);

// Đồng bộ định kỳ mỗi 15 giây cho các tab xem lịch sân (để tự giải phóng các đơn giữ chỗ hết hạn 5 phút)
setInterval(() => {
  const activeDates = new Set();
  for (const client of clients) {
    if (!client.closed && !isControlChannel(client.channel) && client.date) {
      activeDates.add(client.date);
    }
  }
  for (const d of activeDates) {
    fetchSnapshot(d, true).then((fresh) => {
      if (!fresh) return;
      for (const client of clients) {
        if (!client.closed && !isControlChannel(client.channel) && client.date === d) {
          if (!fresh.hash || fresh.hash !== client.lastHash) {
            client.lastHash = fresh.hash || '';
            sendJson(client, { event: 'slots_update', data: fresh });
          }
        }
      }
    });
  }
}, 15000);

server.listen(WS_PORT, '0.0.0.0', () => {
  console.log(`[WS] Dat San BMT 24H WebSocket Server listening on ws://0.0.0.0:${WS_PORT}/ws (PHP: ${PHP_BIN})`);
});

