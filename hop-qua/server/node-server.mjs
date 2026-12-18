// Self-hosted backend: serves the built app and the same RPC as Apps Script (POST /api).
// State lives in JSON files under DATA_DIR, so it survives restarts (pm2) and is shared by every visitor.
// Node runs each request handler to completion on one thread, so core mutations are naturally serialized.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync, appendFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 3006);
const DATA_DIR = process.env.DATA_DIR || join(root, 'data');
const INDEX = join(root, 'dist', 'index.html');

mkdirSync(DATA_DIR, { recursive: true });
const file = (name) => join(DATA_DIR, name);

function readJson(name) {
  try {
    return JSON.parse(readFileSync(file(name), 'utf8'));
  } catch {
    return null;
  }
}

function writeJson(name, value) {
  if (value === null) {
    rmSync(file(name), { force: true });
    return;
  }
  const tmp = file(name + '.tmp');
  writeFileSync(tmp, JSON.stringify(value));
  renameSync(tmp, file(name)); // atomic replace: a crash never leaves a half-written state
}

const csvCell = (v) => `"${String(v).replace(/"/g, '""')}"`;
const RESULTS = 'ket-qua.csv';
function resetResults() {
  writeFileSync(file(RESULTS), '﻿' + ['Thời gian', 'Học sinh', 'Hộp số', 'Loại quà', 'Phần thưởng'].map(csvCell).join(',') + '\n');
}
if (!existsSync(file(RESULTS))) resetResults();

const coreSrc = readFileSync(join(root, 'server', 'core.js'), 'utf8');
const { createGameCore, GAME_CONFIG } = new Function(`${coreSrc}; return { createGameCore, GAME_CONFIG };`)();
if (process.env.CLASS_NAME) GAME_CONFIG.className = process.env.CLASS_NAME;

const core = createGameCore({
  load: () => readJson('state.json'),
  save: (s) => writeJson('state.json', s),
  loadMessages: () => readJson('messages.json'),
  saveMessages: (m) => writeJson('messages.json', m),
  getPassword: () => readJson('admin.json')?.password || process.env.ADMIN_PASSWORD || null,
  setPassword: (pw) => writeJson('admin.json', { password: pw }),
  onOpen: (r) =>
    appendFileSync(
      file(RESULTS),
      [new Date(r.at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }), r.studentName, r.boxNo, r.prize.title, r.prize.text]
        .map(csvCell)
        .join(',') + '\n',
    ),
  onReset: resetResults,
  logError: (e) => console.error(e),
});

function send(res, status, body, type) {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x');

  if (req.method === 'POST' && url.pathname.endsWith('/api')) {
    let body = '';
    req.on('data', (c) => {
      body += c;
      if (body.length > 256 * 1024) req.destroy();
    });
    req.on('end', () => {
      let out;
      try {
        const { action, payload } = JSON.parse(body || '{}');
        out = core.handle(String(action), payload && typeof payload === 'object' ? payload : {});
      } catch {
        out = { ok: false, error: 'Yêu cầu không hợp lệ.' };
      }
      send(res, 200, JSON.stringify(out), 'application/json; charset=utf-8');
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, 'ok', 'text/plain');

  if (req.method === 'GET') {
    try {
      return send(res, 200, readFileSync(INDEX), 'text/html; charset=utf-8');
    } catch {
      return send(res, 500, 'Chưa build giao diện: chạy "npm run build" trước.', 'text/plain; charset=utf-8');
    }
  }

  send(res, 405, 'Method not allowed', 'text/plain');
});

server.listen(PORT, () => console.log(`Hộp quà may mắn on http://localhost:${PORT} (data: ${DATA_DIR})`));
