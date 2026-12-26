// 《夜莺挽歌：黑棘庄园》 —— 零额外框架的 HTTP + WebSocket 房间服务器
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import * as E from '../shared/engine.js';
import { ROLES, ROLE_ORDER, FACTIONS, PUZZLES, DOC_BY_ID, ROLE_LIST, PUZZLE_LIST, ZONES, DOCUMENTS, NPCS, NPC_ORDER, ENDINGS, GAME_META } from '../shared/content.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const GAME_DIR = path.join(ROOT, 'game');
const SAVE_DIR = path.join(ROOT, 'saves');
fs.mkdirSync(SAVE_DIR, { recursive: true });

const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

const log = (...a) => console.log(new Date().toLocaleTimeString('zh-CN', { hour12: false }), ...a);

// ───────────────────── HTTP 静态服务器 ─────────────────────
function safeJoin(base, requested) {
  const target = path.resolve(base, '.' + path.sep + requested);
  if (!target.startsWith(path.resolve(base) + path.sep) && target !== path.resolve(base)) return null;
  return target;
}

const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (u.pathname === '/api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ ok: true, name: GAME_META.title, version: GAME_META.version, rooms: rooms.size, time: Date.now() }));
      return;
    }
    if (u.pathname === '/api/meta') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({
        meta: GAME_META,
        roles: ROLE_LIST,
        factions: FACTIONS,
        zones: ZONES,
        puzzles: PUZZLE_LIST.map((p) => ({ id: p.id, title: p.title, type: p.type, zone: p.zone, chapter: p.chapter })),
        docsCount: DOCUMENTS.length,
        rooms: rooms.size,
      }));
      return;
    }
    if (u.pathname === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }
    let rel = decodeURIComponent(u.pathname);
    let base = GAME_DIR;
    if (rel === '/' || rel === '' || rel === '/game' || rel === '/game/' || rel === '/index.html') {
      rel = '/index.html';
      base = GAME_DIR;
    } else if (rel.startsWith('/game/')) {
      rel = rel.slice('/game'.length);
      base = GAME_DIR;
    } else if (rel.startsWith('/shared/')) {
      base = ROOT;
    } else if (rel.startsWith('/docs/')) {
      base = ROOT;
    } else if (rel.startsWith('/saves/')) {
      // 不对外暴露原始存档
      res.writeHead(403);
      res.end('Forbidden');
      return;
    } else if (rel.startsWith('/game-assets/')) {
      rel = rel.slice('/game-assets'.length);
      base = path.join(GAME_DIR, 'assets');
    } else {
      // 允许 /assets 之类路径相对 game 目录
      base = GAME_DIR;
    }
    const fileTarget = safeJoin(base, rel);
    if (!fileTarget) {
      res.writeHead(400);
      res.end('Bad Request');
      return;
    }
    fs.stat(fileTarget, (err, stat) => {
      if (err || !stat.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 · 此页并不存在于庄园的档案中');
        return;
      }
      const ext = path.extname(fileTarget).toLowerCase();
      const isCode = ['.html', '.js', '.css', '.json'].includes(ext);
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Content-Length': stat.size,
        'Cache-Control': isCode ? 'no-cache' : 'public, max-age=3600',
        'Accept-Ranges': 'bytes',
      });
      fs.createReadStream(fileTarget).pipe(res);
    });
  } catch (err) {
    log('HTTP error', err);
    res.writeHead(500);
    res.end('Internal Error');
  }
});

// ───────────────────── 房间与连接 ─────────────────────
/** @type {Map<string, any>} */
const rooms = new Map();
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function makeCode() {
  for (let tries = 0; tries < 100; tries++) {
    let code = '';
    for (let i = 0; i < 5; i++) code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    if (!rooms.has(code)) return code;
  }
  return 'R' + Date.now().toString(36).toUpperCase().slice(-4);
}

function createRoom(code = makeCode()) {
  const room = {
    code,
    state: E.makeInitialState(code),
    sockets: new Map(),
    lastEventSeq: 0,
    chats: [],
    lastPresenceAt: 0,
    lastHuntStateAt: 0,
    lastActivity: Date.now(),
    createdAt: Date.now(),
    saved: false,
  };
  rooms.set(code, room);
  return room;
}

function wsSend(ws, obj) {
  if (!ws || ws.readyState !== 1) return;
  try {
    ws.send(JSON.stringify(obj));
  } catch (err) {
    log('wsSend error', err?.message);
  }
}

function notice(ws, text, tone = 'info') {
  wsSend(ws, { type: 'notice', text, tone });
}

function broadcast(room, obj, exceptWs = null) {
  const text = JSON.stringify(obj);
  for (const ws of room.sockets.values()) {
    if (ws !== exceptWs && ws.readyState === 1) {
      try { ws.send(text); } catch {}
    }
  }
}

function broadcastState(room) {
  for (const [role, ws] of room.sockets.entries()) {
    if (ws.readyState !== 1) continue;
    ws.send(JSON.stringify({
      type: 'state',
      state: E.publicState(room.state, role),
      you: role,
      roomCode: room.code,
    }));
  }
  room.lastActivity = Date.now();
}

function flushEvents(room) {
  const fresh = room.state.events.filter((e) => e.seq > room.lastEventSeq);
  if (!fresh.length) return;
  room.lastEventSeq = room.state.events[room.state.events.length - 1].seq;
  broadcast(room, { type: 'events', events: fresh });
}

function presencePayload(room) {
  const out = {};
  for (const r of ROLE_ORDER) {
    const p = room.state.players[r];
    if (!p) continue;
    out[r] = { zone: p.zone, x: p.x, z: p.z, yaw: p.yaw, hp: p.hp, downed: p.downed, connected: p.connected !== false };
  }
  return { type: 'presence', players: out };
}

function broadcastPresence(room) {
  if (!room.sockets.size) return;
  broadcast(room, presencePayload(room));
  room.lastPresenceAt = Date.now();
}

function saveEnding(room) {
  if (room.saved || room.state.phase !== 'ended' || !room.state.dossier) return;
  room.saved = true;
  try {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const dossierFile = path.join(SAVE_DIR, `${room.code}-${room.state.endingId}-${stamp}.json`);
    const payload = {
      savedAt: new Date().toISOString(),
      roomCode: room.code,
      endingId: room.state.endingId,
      dossier: room.state.dossier,
      // 完整终局快照（含密约与隐藏日志），仅供本地归档与测试
      finalState: room.state,
    };
    fs.writeFileSync(dossierFile, JSON.stringify(payload, null, 2), 'utf8');
    log(`💾 终局卷宗已归档: ${dossierFile}`);
  } catch (err) {
    log('保存终局卷宗失败', err);
  }
}

function afterStateChange(room) {
  flushEvents(room);
  broadcastState(room);
  if (room.state.phase === 'ended') saveEnding(room);
}

function attach(ws, room, role, clientId) {
  const previous = room.sockets.get(role);
  if (previous && previous !== ws) {
    previous.role = null;
    try { previous.close(4001, 'Replaced by a newer connection'); } catch {}
  }
  ws.roomCode = room.code;
  ws.role = role;
  ws.clientId = clientId || null;
  room.sockets.set(role, ws);
  wsSend(ws, {
    type: 'joined',
    roomCode: room.code,
    role,
    isHost: room.state.hostRole === role,
    chats: room.chats.slice(-30),
  });
  // 把房间内最新状态只发给该角色
  wsSend(ws, { type: 'state', state: E.publicState(room.state, role), you: role, roomCode: room.code });
}

function handleCreate(ws, msg) {
  let role = ROLE_ORDER.includes(msg.role) ? msg.role : 'eleonore';
  let room = createRoom();
  const res = E.addPlayer(room.state, { role, name: msg.name, clientId: msg.clientId });
  if (!res.ok) {
    rooms.delete(room.code);
    notice(ws, res.error, 'danger');
    return;
  }
  attach(ws, room, role, msg.clientId);
  log(`房间 ${room.code} 创建，房主 ${room.state.players[role].name} (${role})`);
  broadcastState(room);
}

function handleJoin(ws, msg) {
  const code = String(msg.roomCode || '').trim().toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    notice(ws, '没有找到这个房间。请核对五码房间号。', 'danger');
    return;
  }
  const clientId = String(msg.clientId || '');
  // 尝试以同一 clientId 重连
  if (clientId) {
    const existingRole = ROLE_ORDER.find((r) => room.state.players[r]?.clientId === clientId);
    if (existingRole) {
      const p = room.state.players[existingRole];
      p.connected = true;
      attach(ws, room, existingRole, clientId);
      log(`${p.name} 重连房间 ${code} (${existingRole})`);
      if (room.state.phase === 'playing') {
        E.addLog(room.state, null, 'system', `${p.name} 重新回到了队伍。`);
      }
      afterStateChange(room);
      return;
    }
  }
  const role = msg.role;
  if (!ROLE_ORDER.includes(role)) {
    notice(ws, '请选择一个有效的角色。', 'danger');
    return;
  }
  if (room.state.phase === 'ended') {
    notice(ws, '这场审判已经结束，无法再加入。', 'danger');
    return;
  }
  if (room.state.players[role] && room.state.players[role].connected !== false) {
    notice(ws, '这个角色已被其他宾客选择。', 'danger');
    return;
  }
  if (room.state.players[role] && room.state.players[role].connected === false) {
    // 角色空出来但 clientId 不同：允许接手（仅当原玩家已离开）
    delete room.state.players[role];
    if (room.state.hostRole === role) {
      const next = ROLE_ORDER.find((r) => room.state.players[r]);
      room.state.hostRole = next || null;
      if (next) room.state.players[next].isHost = true;
    }
  }
  const res = E.addPlayer(room.state, { role, name: msg.name, clientId });
  if (!res.ok) {
    notice(ws, res.error, 'danger');
    return;
  }
  attach(ws, room, role, clientId);
  log(`${res.player.name} 加入房间 ${code} 作为 ${role}`);
  afterStateChange(room);
}

function handleSwitchRole(ws, msg) {
  const room = rooms.get(ws.roomCode);
  if (!room || ws.role !== room.state.players[ws.role]?.role) return;
  if (room.state.phase !== 'lobby') {
    notice(ws, '进入庄园后就不能再更换角色了。', 'danger');
    return;
  }
  const newRole = msg.role;
  if (!ROLE_ORDER.includes(newRole) || newRole === ws.role) return;
  if (room.state.players[newRole]) {
    notice(ws, '这个角色已被选择。', 'danger');
    return;
  }
  const oldRole = ws.role;
  const p = room.state.players[oldRole];
  const wasHost = room.state.hostRole === oldRole;
  delete room.state.players[oldRole];
  room.sockets.delete(oldRole);
  room.state.hostRole = wasHost ? newRole : (room.state.hostRole || newRole);
  const res = E.addPlayer(room.state, { role: newRole, name: msg.name || p.name, clientId: p.clientId });
  if (!res.ok) {
    notice(ws, res.error, 'danger');
    return;
  }
  if (wasHost) {
    for (const r of ROLE_ORDER) if (room.state.players[r]) room.state.players[r].isHost = r === newRole;
  }
  ws.role = newRole;
  attach(ws, room, newRole, p.clientId);
  afterStateChange(room);
}

function handleStart(ws) {
  const room = rooms.get(ws.roomCode);
  if (!room) return;
  const res = E.startGame(room.state, ws.role);
  if (!res.ok) {
    notice(ws, res.error, 'danger');
    return;
  }
  log(`房间 ${room.code} 开始游戏：${E.activeRoles(room.state).map((r) => ROLES[r].epithet).join('、')}`);
  afterStateChange(room);
  broadcastPresence(room);
}

function handleMove(ws, msg) {
  const room = rooms.get(ws.roomCode);
  if (!room || room.state.phase !== 'playing') return;
  const role = ws.role;
  const p = room.state.players[role];
  if (!p) return;
  const prevZone = p.zone;
  const beforeEvents = room.state.eventSeq;
  const res = E.movePlayer(room.state, role, {
    zone: msg.zone,
    x: typeof msg.x === 'number' ? msg.x : undefined,
    z: typeof msg.z === 'number' ? msg.z : undefined,
    yaw: typeof msg.yaw === 'number' ? msg.yaw : undefined,
  });
  if (!res.ok) {
    if (msg.zone) {
      // 拒绝进入：强制客户端回到原区域
      wsSend(ws, { type: 'correctZone', zone: p.zone, x: p.x, z: p.z, error: res.error });
    }
    return;
  }
  if (p.zone !== prevZone || room.state.eventSeq > beforeEvents) {
    afterStateChange(room);
  }
  if (room.sockets.size && Date.now() - room.lastPresenceAt > 70) {
    broadcastPresence(room);
  }
}

function sendNoticeForResult(ws, res) {
  if (!res?.ok) {
    notice(ws, res?.error || '这件事现在做不到。', 'warn');
    return false;
  }
  return true;
}

function handleMessage(ws, raw) {
  let msg;
  try {
    msg = JSON.parse(raw.toString());
  } catch {
    return;
  }
  if (!msg || typeof msg.type !== 'string') return;
  const type = msg.type;
  if (type === 'ping') {
    wsSend(ws, { type: 'pong', t: Date.now() });
    return;
  }
  if (type === 'create') return handleCreate(ws, msg);
  if (type === 'join') return handleJoin(ws, msg);

  const room = ws.roomCode ? rooms.get(ws.roomCode) : null;
  if (!room || !ws.role) {
    notice(ws, '请先创建或加入一个房间。', 'danger');
    return;
  }
  const state = room.state;
  const role = ws.role;
  const player = state.players[role];

  switch (type) {
    case 'switchRole':
      return handleSwitchRole(ws, msg);
    case 'start':
      return handleStart(ws);
    case 'move':
      return handleMove(ws, msg);
    case 'chat': {
      const text = String(msg.text || '').trim().slice(0, 240);
      if (!text) return;
      const chat = { role, name: player?.name || '宾客', text, at: Date.now() };
      room.chats.push(chat);
      if (room.chats.length > 100) room.chats.shift();
      broadcast(room, { type: 'chat', chat });
      return;
    }
    case 'readDoc': {
      const res = E.readDoc(state, role, String(msg.docId || ''));
      sendNoticeForResult(ws, res);
      if (res.ok) afterStateChange(room);
      return;
    }
    case 'solvePuzzle': {
      const res = E.attemptPuzzle(state, role, String(msg.puzzleId || ''), msg.answer);
      if (!sendNoticeForResult(ws, res)) return;
      wsSend(ws, { type: 'puzzleResult', puzzleId: msg.puzzleId, solvedText: res.solvedText, title: res.puzzle?.title });
      afterStateChange(room);
      return;
    }
    case 'npcTalk': {
      const res = E.talkNpc(state, role, String(msg.npcId || ''), String(msg.topicId || ''));
      if (!sendNoticeForResult(ws, res)) return;
      wsSend(ws, { type: 'dialogue', npcId: res.npcId, topicId: res.topicId, lines: res.lines, npc: res.npc });
      afterStateChange(room);
      return;
    }
    case 'changeFaction': {
      const res = E.changeFaction(state, role, String(msg.faction || ''), 'journal');
      if (!sendNoticeForResult(ws, res)) return;
      if (!res.same) afterStateChange(room);
      return;
    }
    case 'makePact': {
      const res = E.makePact(state, role, String(msg.to || ''), String(msg.kind || ''));
      if (!sendNoticeForResult(ws, res)) return;
      afterStateChange(room);
      return;
    }
    case 'guard': {
      const res = E.guardWindup(state, role, String(msg.windupId || ''));
      if (!res.ok) notice(ws, res.error, 'warn');
      else wsSend(ws, { type: 'guardAccepted', windupId: msg.windupId });
      return;
    }
    case 'counter': {
      const res = E.counterWarden(state, role);
      if (!sendNoticeForResult(ws, res)) return;
      afterStateChange(room);
      return;
    }
    case 'revive': {
      const res = E.revivePlayer(state, role, String(msg.target || ''));
      if (!sendNoticeForResult(ws, res)) return;
      afterStateChange(room);
      return;
    }
    case 'submitFinal': {
      const res = E.submitFinal(state, role, { answers: msg.answers, choice: msg.choice, contingency: msg.contingency });
      if (!sendNoticeForResult(ws, res)) return;
      afterStateChange(room);
      return;
    }
    case 'forceResolve': {
      const res = E.forceResolve(state, role);
      if (!sendNoticeForResult(ws, res)) return;
      afterStateChange(room);
      return;
    }
    case 'leave': {
      ws.roomCode = null;
      ws.role = null;
      return;
    }
    default:
      notice(ws, '未知操作。', 'warn');
  }
}

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 256 * 1024 });

wss.on('connection', (ws) => {
  ws.roomCode = null;
  ws.role = null;
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', (raw) => {
    try {
      handleMessage(ws, raw);
    } catch (err) {
      log('消息处理错误:', err);
      notice(ws, '服务器处理这个操作时遇到了问题。', 'danger');
    }
  });
  ws.on('close', () => {
    if (!ws.roomCode || !ws.role) return;
    const room = rooms.get(ws.roomCode);
    if (!room) return;
    if (room.sockets.get(ws.role) !== ws) return; // 已被新连接替换
    room.sockets.delete(ws.role);
    E.removePlayerConnection(room.state, ws.role);
    log(`连接断开：房间 ${room.code} / ${ws.role}；在线 ${room.sockets.size}`);
    if (room.sockets.size > 0) afterStateChange(room);
  });
  ws.on('error', () => {});
  wsSend(ws, { type: 'hello', meta: { title: GAME_META.title, version: GAME_META.version, now: Date.now() } });
});

// 心跳：清理死连接
setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) {
      try { ws.terminate(); } catch {}
      continue;
    }
    ws.isAlive = false;
    try { ws.ping(); } catch {}
  }
}, 30000);

// 主循环：追猎模拟 + 轻量位置同步 + 清理陈旧房间
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    const state = room.state;
    if (!room.sockets.size) {
      if (now - room.lastActivity > 1000 * 60 * 30) rooms.delete(code);
      continue;
    }
    if (state.phase === 'playing') {
      if (state.hunt?.active) {
        const beforeEvent = state.eventSeq;
        const beforeActive = state.hunt.active;
        E.tickHunt(state, now);
        const afterActive = !!state.hunt?.active;
        if (state.eventSeq > beforeEvent) flushEvents(room);
        const hp = {};
        for (const r of ROLE_ORDER) {
          const p = state.players[r];
          if (p) hp[r] = { hp: p.hp, downed: p.downed, zone: p.zone, connected: p.connected !== false };
        }
        broadcast(room, { type: 'huntUpdate', hunt: state.hunt, players: hp, phase: state.phase, endingId: state.endingId || null, now });
        if (beforeActive !== afterActive || state.phase === 'ended') {
          broadcastState(room);
          if (state.phase === 'ended') saveEnding(room);
        }
      } else if (now - room.lastPresenceAt > 110) {
        broadcastPresence(room);
      }
    }
  }
}, 120);

function getLanAddresses() {
  const out = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) out.push(net.address);
    }
  }
  return out;
}

server.listen(PORT, HOST, () => {
  const lan = getLanAddresses();
  console.log('');
  console.log('  ╔══════════════════════════════════════════════════╗');
  console.log('  ║      夜莺挽歌：黑棘庄园 · NIGHTINGALE REQUIEM     ║');
  console.log('  ╚══════════════════════════════════════════════════╝');
  console.log(`  本机游玩:   http://localhost:${PORT}`);
  for (const ip of lan) console.log(`  局域网联机: http://${ip}:${PORT}   （同一 Wi-Fi 下的其他三位宾客用此地址）`);
  console.log(`  房间最多 4 人 · 角色不可重复 · 房间号在游戏内显示`);
  console.log(`  项目目录: ${ROOT}`);
  console.log(`  停止服务器: Ctrl+C`);
  console.log('');
});

process.on('SIGINT', () => {
  log('收到 Ctrl+C，正在关闭服务器…');
  for (const ws of wss.clients) { try { ws.close(1001, 'Server shutting down'); } catch {} }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 800).unref();
});
