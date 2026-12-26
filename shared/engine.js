// 同构游戏引擎：服务器与测试共用。客户端只读取状态，不直接调用这些变更函数。
import {
  ROLE_ORDER,
  ROLES,
  FACTIONS,
  ZONES,
  DOCUMENTS,
  DOC_BY_ID,
  PUZZLES,
  validatePuzzle,
  NPCS,
  NPC_ORDER,
  NPC_DEFAULT_STATE,
  TRIAL_QUESTIONS,
  FINAL_CHOICES,
  CONTINGENCIES,
  ENDINGS,
  ITEMS,
  gameClock,
  gameDateLine,
} from './content.js';
import { buildDossier } from './dossier.js';

export const HUNT_DURATION_MS = 150000;
export const BASEMENT_ZONES = ['cellar', 'morgue', 'tunnel', 'crypt'];
export const NPC_ALLIES = ['auguste', 'faucher', 'rose', 'pierre', 'mathilde'];
const REGULAR_DOCS = Object.fromEntries(DOCUMENTS.filter((d) => !d.starterRole).map((d) => [d.id, d]));

export function deepClone(x) {
  return JSON.parse(JSON.stringify(x));
}

export function makeInitialState(roomCode = '????') {
  return {
    roomCode,
    phase: 'lobby',
    hostRole: null,
    createdAt: Date.now(),
    startedAt: null,
    endedAt: null,
    chapter: 0,
    players: {},
    docsRead: {},
    flags: {},
    items: {},
    evidence: {},
    solved: {},
    npcs: deepClone(NPC_DEFAULT_STATE),
    log: [],
    logSeq: 0,
    eventSeq: 0,
    events: [],
    secretPacts: [],
    factionHistory: [],
    finalSubmissions: {},
    endingId: null,
    dossier: null,
    huntDone: false,
    huntFailed: false,
    hunt: { active: false, endsAt: 0, startedAt: 0, warden: { zone: 'crypt', x: 5, z: 5, stunnedUntil: 0, dormantUntil: 0 }, windup: null, nextAttackAt: 0, relocateAt: 0, kills: 0, counterReadyAt: 0 },
    visited: {},
    version: 0,
    settings: { huntSeconds: 150 },
  };
}

export function emit(state, kind, payload = {}) {
  const ev = { seq: ++state.eventSeq, kind, ...payload, at: Date.now() };
  state.events.push(ev);
  if (state.events.length > 120) state.events.splice(0, state.events.length - 120);
  return ev;
}

export function addLog(state, actor, type, text, { hidden = false, meta = null } = {}) {
  const entry = {
    id: ++state.logSeq,
    t: gameClock(state),
    ts: Date.now(),
    chapter: state.chapter,
    actor: actor || null,
    type,
    text,
    hidden,
    ...(meta ? { meta } : {}),
  };
  state.log.push(entry);
  if (state.log.length > 900) state.log.splice(0, state.log.length - 900);
  return entry;
}

export function activeRoles(state) {
  return ROLE_ORDER.filter((r) => state.players[r] && state.players[r].connected !== false);
}

export function allPresentRoles(state) {
  return ROLE_ORDER.filter((r) => state.players[r]);
}

export function addPlayer(state, { role, name, clientId = null }) {
  if (!ROLES[role]) return { ok: false, error: '未知角色' };
  if (state.phase === 'ended') return { ok: false, error: '这场审判已经落幕' };
  const existing = state.players[role];
  if (existing && existing.connected !== false) return { ok: false, error: '这个角色已被其他宾客选择' };
  const safeName = String(name || ROLES[role].name).trim().slice(0, 16) || ROLES[role].name;
  const base = state.phase === 'playing';
  const [sx, sz] = base ? spawnPointFor(state, role) : [0, 12.6];
  state.players[role] = {
    role,
    name: safeName,
    clientId,
    connected: true,
    isHost: state.hostRole === null,
    zone: base ? (state.hunt?.active ? 'hall' : initialSpawnZone(state)) : 'forecourt',
    x: base ? sx : [-2, -0.7, 0.7, 2][ROLE_ORDER.indexOf(role)] || 0,
    z: base ? sz : 12.6,
    yaw: 0,
    hp: 100,
    maxHp: 100,
    downed: false,
    faction: ROLES[role].baseFaction,
    baseFaction: ROLES[role].baseFaction,
    guardWindupId: null,
    joinedAt: Date.now(),
    lastSeen: Date.now(),
    finalSubmitted: false,
  };
  if (state.hostRole === null) state.hostRole = role;
  if (base) {
    grantStartingKit(state, role);
    addLog(state, role, 'join', `${safeName} 作为「${ROLES[role].epithet}」推门而入。`);
    state.version++;
  }
  return { ok: true, player: state.players[role] };
}

function initialSpawnZone(state) {
  if (state.chapter >= 4) return 'bell_tower';
  if (state.chapter >= 1) return 'hall';
  return 'forecourt';
}

function spawnPointFor(state, role) {
  const i = ROLE_ORDER.indexOf(role);
  const z = initialSpawnZone(state);
  if (z === 'forecourt') return [[-2, -0.7, 0.7, 2][i] || 0, 12.3];
  if (z === 'bell_tower') return [[-3, -1, 1, 3][i] || 0, 5.5];
  return [[-2, -0.7, 0.7, 2][i] || 0, 7.4];
}

function grantStartingKit(state, role) {
  const r = ROLES[role];
  for (const id of r.startingItems) {
    if (DOC_BY_ID[id]) unlockDoc(state, id, role, { silent: true, noLog: true });
    else if (ITEMS[id]) state.items[id] = true;
  }
  for (const id of r.startDocs || []) unlockDoc(state, id, role, { silent: true, noLog: true });
}

export function removePlayerConnection(state, role) {
  const p = state.players[role];
  if (!p) return;
  p.connected = false;
  p.lastSeen = Date.now();
  if (state.phase === 'lobby') {
    delete state.players[role];
    if (state.hostRole === role) state.hostRole = ROLE_ORDER.find((r) => state.players[r]) || null;
    if (state.hostRole) state.players[state.hostRole].isHost = true;
  } else if (state.phase === 'playing') {
    addLog(state, null, 'system', `${p.name} 的气息从庄园里消失了。`);
  }
  state.version++;
}

export function startGame(state, byRole) {
  if (state.phase !== 'lobby') return { ok: false, error: '游戏已经开始' };
  if (byRole !== state.hostRole) return { ok: false, error: '只有房主可以开启这个夜晚' };
  const seated = ROLE_ORDER.filter((r) => state.players[r]);
  if (!seated.length) return { ok: false, error: '没有宾客入座' };
  state.phase = 'playing';
  state.startedAt = Date.now();
  state.chapter = 0;
  for (const role of seated) {
    const p = state.players[role];
    p.zone = 'forecourt';
    p.x = [-2, -0.7, 0.7, 2][ROLE_ORDER.indexOf(role)] || 0;
    p.z = 12.6;
    p.faction = ROLES[role].baseFaction;
    p.hp = 100;
    p.downed = false;
    grantStartingKit(state, role);
    const inv = DOC_BY_ID['invite_' + role];
    if (inv) {
      addLog(state, role, 'doc', `展开邀请函《${inv.title}》`, { meta: { docId: inv.id } });
    }
  }
  addLog(state, null, 'system', '霜月十七日，子时。黑棘庄园的铁门在身后合拢。');
  emit(state, 'toast', { text: '子时已至 · 铁门在身后合拢', tone: 'chapter' });
  state.version++;
  return { ok: true };
}

export function grantItem(state, role, itemId, { silent = false, logText = null } = {}) {
  if (!ITEMS[itemId]) return false;
  if (state.items[itemId]) return false;
  state.items[itemId] = true;
  if (!silent) addLog(state, role, 'item', logText || `获得物品「${ITEMS[itemId].name}」`, { meta: { itemId } });
  return true;
}

export function removeItem(state, itemId) {
  if (!state.items[itemId]) return false;
  delete state.items[itemId];
  return true;
}

export function grantEvidence(state, role, evidenceId, { silent = false } = {}) {
  if (!evidenceId || state.evidence[evidenceId]) return false;
  const ev = EVIDENCE_LOOKUP(evidenceId);
  state.evidence[evidenceId] = { by: role || null, at: Date.now() };
  if (!silent) {
    addLog(state, role, 'evidence', `获得证物「${ev.name}」`, { meta: { evidenceId } });
    emit(state, 'toast', { text: `证物入册 · ${ev.name}`, tone: 'evidence' });
  }
  return true;
}

function EVIDENCE_LOOKUP(id) {
  // EVIDENCE 可能包含回声条目；通过中央目录读取。
  return EVIDENCE_CATALOG[id] || { id, name: id, summary: '' };
}

// 由 content.js 注入，避免循环依赖的命名冲突
import { EVIDENCE as EVIDENCE_CATALOG } from './documents.js';

export function unlockDoc(state, docId, role, { silent = false, noLog = false } = {}) {
  const doc = DOC_BY_ID[docId];
  if (!doc) return false;
  const first = !state.docsRead[docId];
  state.docsRead[docId] = role || state.docsRead[docId] || null;
  if (doc.evidence) grantEvidence(state, role, doc.evidence, { silent: silent || noLog });
  if (!first) return false;
  if (!noLog) addLog(state, role, 'doc', `查阅《${doc.title}》`, { meta: { docId } });
  return true;
}

export function readDoc(state, role, docId) {
  const p = state.players[role];
  const doc = DOC_BY_ID[docId];
  if (!p || !doc) return { ok: false, error: '档案不存在' };
  if (state.phase !== 'playing') return { ok: false };
  if (doc.requires && !state.flags[doc.requires]) return { ok: false, error: doc.requiresText || '这部分档案还打不开。' };
  if (doc.zone && p.zone !== doc.zone && !state.docsRead[docId]) return { ok: false, error: '你离那份档案太远了。' };
  const fresh = unlockDoc(state, docId, role);
  if (fresh) {
    // 某些文档会直接推动章节
    state.version++;
  }
  return { ok: true, doc, fresh };
}

export function checkEchoes(state) {
  const echoes = ['echo_ash', 'echo_blood', 'echo_vow'];
  return echoes.every((e) => !!state.evidence[e]);
}

export function zoneAccess(state, zoneId) {
  const p = state.players;
  if (!ZONES[zoneId]) return { ok: false, reason: '未知地点' };
  if (state.hunt?.active && !BASEMENT_ZONES.includes(zoneId)) {
    return { ok: false, reason: '银链门已经封死。守夜人还在密仪厅里——先解开四音锁！' };
  }
  if (zoneId === 'count_bedroom' && !state.items.bedroom_key) return { ok: false, reason: '主卧的门锁着。或许晚宴厅里有它的钥匙。' };
  if (zoneId === 'camille_room' && !state.items.east_wing_key) return { ok: false, reason: '东翼的门从另一侧锁死了。画廊里的机关或许能打开它。' };
  if (zoneId === 'cellar' && !state.items.cellar_key && !state.flags.cellar_unlocked) return { ok: false, reason: '地窖门被两把锁咬着，需要合璧铜钥。' };
  if (zoneId === 'morgue' && !state.flags.pipes_solved) return { ok: false, reason: '酒窖东侧的铜门还闩着。先接通铜管。' };
  if (zoneId === 'crypt' && !checkEchoes(state) && !state.huntDone) return { ok: false, reason: '银链门上锁着三枚回声的凹槽。还差一些真相。' };
  if (zoneId === 'tunnel' && !(state.flags.pipes_solved || state.flags.well_solved || state.flags.church_cipher_solved)) {
    return { ok: false, reason: '通往密道的入口都还封着。' };
  }
  if (zoneId === 'bell_tower' && !state.huntDone) return { ok: false, reason: '钟楼的铁梯被四音锁扣住了。先解决地下的守夜人。' };
  return { ok: true };
}

export function movePlayer(state, role, data = {}) {
  const p = state.players[role];
  if (!p) return { ok: false };
  if (p.downed && data.zone && data.zone !== p.zone) return { ok: false, error: '你倒下了，无法离开这里。' };
  if (data.zone && data.zone !== p.zone) {
    const access = zoneAccess(state, data.zone);
    if (!access.ok) return { ok: false, error: access.reason };
    p.zone = data.zone;
    state.visited[data.zone] = true;
    const entered = onZoneEntered(state, role, data.zone);
    if (!entered.ok) return entered;
  }
  if (typeof data.x === 'number' && Number.isFinite(data.x)) p.x = Math.max(-40, Math.min(40, data.x));
  if (typeof data.z === 'number' && Number.isFinite(data.z)) p.z = Math.max(-40, Math.min(40, data.z));
  if (typeof data.yaw === 'number' && Number.isFinite(data.yaw)) p.yaw = data.yaw;
  p.lastSeen = Date.now();
  state.version++;
  return { ok: true };
}

export function onZoneEntered(state, role, zoneId) {
  const p = state.players[role];
  if (!p) return { ok: false };
  state.visited[zoneId] = true;
  if (zoneId === 'hall' && !state.flags.hall_entered) {
    state.flags.hall_entered = true;
    if (state.chapter < 1) {
      state.chapter = 1;
      addLog(state, null, 'chapter', '第一章 · 被遗忘的宾客');
      emit(state, 'chapter', { n: 1 });
      emit(state, 'jumpscare', { variant: 'hall' });
    }
  }
  if (zoneId === 'cellar' && !state.flags.cellar_unlocked) {
    state.flags.cellar_unlocked = true;
    addLog(state, role, 'unlock', `${p.name} 用合璧铜钥打开了厨房西侧的落门。`);
    if (state.chapter < 2) {
      state.chapter = 2;
      addLog(state, null, 'chapter', '第二章 · 火灾之夜');
      addLog(state, null, 'system', '三方的密使已经注意到你们。从现在起，任何人都可以在日志的「立场」页或密使面前改换阵营。');
      emit(state, 'chapter', { n: 2 });
      emit(state, 'toast', { text: '阵营抉择已开启 · 可在「卷宗 → 立场」中改换阵营', tone: 'chapter' });
    }
  }
  if (zoneId === 'crypt' && !state.huntDone && !state.hunt.active) {
    if (checkEchoes(state)) startHunt(state, role);
  }
  updateDerivedStances(state);
  state.version++;
  return { ok: true };
}

export function startHunt(state, byRole = null) {
  if (state.huntDone || state.hunt?.active) return;
  const now = Date.now();
  state.hunt = {
    active: true,
    startedAt: now,
    endsAt: now + (state.settings?.huntSeconds || 150) * 1000,
    warden: { zone: 'crypt', x: 6.5, z: 6, stunnedUntil: 0, dormantUntil: 0 },
    windup: null,
    nextAttackAt: now + 2600,
    relocateAt: 0,
    kills: 0,
    counterReadyAt: 0,
    hits: 0,
  };
  if (state.chapter < 3) state.chapter = 3;
  state.flags.hunt_started = true;
  addLog(state, null, 'chapter', '第三章 · 地下追猎');
  addLog(state, byRole, 'hunt', '银链门在身后轰然合上。黑暗里，某种披着烛泪与铁链的东西睁开了眼睛。');
  emit(state, 'chapter', { n: 3 });
  emit(state, 'jumpscare', { variant: 'crypt' });
  emit(state, 'huntStart', { endsAt: state.hunt.endsAt });
  emit(state, 'toast', { text: '逃杀开始：解开【夜莺四音锁】。按 F 格挡 · 守夜人僵直时按 R 反杀 · 靠近倒地同伴按 E 施救', tone: 'danger', duration: 9000 });
  state.version++;
}

function wardenSpeed(state) {
  const p = state.players;
  let speed = 2.55;
  if (state.npcs.mathilde.stance === 'hostile') speed += 0.3;
  if (state.flags.pierre_saved) speed -= 0.15;
  return speed;
}

export function guardWindup(state, role, windupId) {
  const h = state.hunt;
  const p = state.players[role];
  if (!h?.active || !h.windup || !p || p.downed) return { ok: false, error: '现在没有可格挡的攻击。' };
  if (h.windup.target !== role) return { ok: false, error: '守夜人锁定的不是你。' };
  if (h.windup.id !== windupId) return { ok: false, error: '时机已过。' };
  if (Date.now() > h.windup.at + 180) return { ok: false, error: '太迟了。' };
  p.guardWindupId = windupId;
  addLog(state, role, 'guard', `${p.name} 稳住呼吸，举起了手臂。`, { hidden: true });
  state.version++;
  return { ok: true };
}

export function counterWarden(state, role) {
  const h = state.hunt;
  const p = state.players[role];
  const now = Date.now();
  if (!h?.active || !p || p.downed) return { ok: false, error: '现在无法反击。' };
  const w = h.warden;
  if (p.zone !== w.zone) return { ok: false, error: '守夜人不在这里。' };
  const d = Math.hypot(p.x - w.x, p.z - w.z);
  if (d > 3.8) return { ok: false, error: '靠得再近一些才能反杀。' };
  if (w.stunnedUntil <= now) return { ok: false, error: '守夜人没有僵直。先用 F 格挡它的攻击。' };
  if (h.counterReadyAt > now) return { ok: false, error: '反击还未蓄势完成。' };
  const hadNeedle = state.items.silver_needles || state.items.silver_needle;
  if (state.items.silver_needles) delete state.items.silver_needles;
  else if (state.items.silver_needle) delete state.items.silver_needle;
  const dormantMs = hadNeedle ? 24000 : 11000;
  w.dormantUntil = Math.max(w.dormantUntil, now + dormantMs);
  w.stunnedUntil = 0;
  h.windup = null;
  h.counterReadyAt = now + 1800;
  h.kills = (h.kills || 0) + 1;
  h.lastCounter = { role, at: now, hadNeedle };
  addLog(state, role, 'counter', `${p.name} 抓住守夜人僵直的间隙，将${hadNeedle ? '银针' : '烛台'}送入它的颈侧——反杀！守夜人退回黑暗。`);
  emit(state, 'wardenStunned', { dormant: true, until: w.dormantUntil, by: role });
  emit(state, 'toast', { text: hadNeedle ? '反杀成功 · 银针令守夜人退入黑暗' : '反杀成功 · 守夜人暂时退去', tone: 'good' });
  state.version++;
  return { ok: true };
}

export function revivePlayer(state, actorRole, targetRole) {
  const a = state.players[actorRole];
  const t = state.players[targetRole];
  if (!a || !t || actorRole === targetRole) return { ok: false, error: '无法施救。' };
  if (a.downed) return { ok: false, error: '你自己也倒下了。' };
  if (!t.downed) return { ok: false, error: '对方还站着。' };
  if (a.zone !== t.zone) return { ok: false, error: '必须靠近倒地的同伴。' };
  if (Math.hypot(a.x - t.x, a.z - t.z) > 4.2) return { ok: false, error: '离得太远了。' };
  t.downed = false;
  t.hp = 45;
  t.guardWindupId = null;
  addLog(state, actorRole, 'revive', `${a.name} 把 ${t.name} 从黑暗里拉了回来。`);
  emit(state, 'toast', { text: `${t.name} 已被救起`, tone: 'good' });
  emit(state, 'sfx', { name: 'revive' });
  state.version++;
  return { ok: true };
}

export function tickHunt(state, now = Date.now()) {
  const h = state.hunt;
  if (!h?.active || state.phase !== 'playing') return;
  if (now >= h.endsAt) {
    concludeHunt(state, false, null, 'timeout');
    return;
  }
  const w = h.warden;
  const alive = activeRoles(state).filter((r) => !state.players[r].downed);
  const inBasement = alive.filter((r) => BASEMENT_ZONES.includes(state.players[r].zone));
  if (h.windup) {
    const tw = state.players[h.windup.target];
    if (!tw || tw.downed) h.windup = null;
  }
  const stunned = w.stunnedUntil > now;
  const dormant = w.dormantUntil > now;
  if (stunned || dormant) {
    // 僵直期间不移动、不攻击；等待玩家反杀。
    return;
  }
  if (!inBasement.length) return;
  // 选择同区域的目标；若同区域没有，则短暂延迟后循声而至
  let same = inBasement.filter((r) => state.players[r].zone === w.zone);
  if (!same.length) {
    if (!h.relocateAt) h.relocateAt = now + 1600;
    if (now >= h.relocateAt) {
      const target = state.players[inBasement[0]];
      w.zone = target.zone;
      const ang = Math.random() * Math.PI * 2;
      w.x = Math.max(-9, Math.min(9, target.x + Math.cos(ang) * 5.5));
      w.z = Math.max(-8, Math.min(8, target.z + Math.sin(ang) * 5.5));
      h.relocateAt = 0;
      h.windup = null;
      h.nextAttackAt = now + 1600;
      emit(state, 'toast', { text: '烛火一暗——守夜人循着你的声音来了。', tone: 'danger', roles: inBasement });
    }
    return;
  }
  h.relocateAt = 0;
  const watch = state.settings?.huntSeconds || 150;
  same.sort((a, b) => Math.hypot(state.players[a].x - w.x, state.players[a].z - w.z) - Math.hypot(state.players[b].x - w.x, state.players[b].z - w.z));
  const targetRole = h.windup ? h.windup.target : same[0];
  const tp = state.players[targetRole];
  if (!tp || tp.downed) {
    h.windup = null;
    return;
  }
  const dx = tp.x - w.x;
  const dz = tp.z - w.z;
  const dist = Math.hypot(dx, dz) || 0.001;
  // 正在蓄力时停步；否则逼近
  if (!h.windup) {
    const speed = wardenSpeed(state);
    const step = Math.min(dist, speed * 0.18);
    w.x += (dx / dist) * step;
    w.z += (dz / dist) * step;
    if (dist < 1.9 && now >= h.nextAttackAt) {
      h.windup = { id: `w${now}_${Math.floor(Math.random() * 10000)}`, target: targetRole, at: now + 1100, startedAt: now };
      emit(state, 'wardenWindup', { windupId: h.windup.id, target: targetRole, at: h.windup.at, zone: w.zone });
      emit(state, 'sfx', { name: 'wardenWindup' });
    }
  } else if (now >= h.windup.at) {
    // 结算攻击
    const win = h.windup;
    const t = state.players[win.target];
    const dd = Math.hypot(t.x - w.x, t.z - w.z);
    h.windup = null;
    h.nextAttackAt = now + 3100;
    const guarded = t.guardWindupId === win.id || (t.guardUntil && t.guardUntil >= now);
    t.guardWindupId = null;
    if (guarded) {
      w.stunnedUntil = now + 6000;
      h.counterReadyAt = 0;
      addLog(state, win.target, 'guard', `${t.name} 精准格挡了守夜人的利爪——它僵在了烛光里！`);
      emit(state, 'guardSuccess', { by: win.target, stunnedUntil: w.stunnedUntil });
      emit(state, 'sfx', { name: 'guard' });
      emit(state, 'toast', { text: '格挡成功！趁它僵直，靠近后按 R 反杀！', tone: 'good', roles: inBasement });
    } else {
      const isJulien = win.target === 'julien';
      const dmg = isJulien ? 24 : 32;
      const before = t.hp;
      t.hp = Math.max(0, t.hp - dmg);
      h.hits = (h.hits || 0) + 1;
      addLog(state, win.target, 'hit', `守夜人的利爪撕开了 ${t.name} 的防线（${before} → ${t.hp}）。`);
      emit(state, 'jumpscare', { variant: 'warden', target: win.target, short: true });
      emit(state, 'wardenHit', { target: win.target, hp: t.hp, dmg });
      if (t.hp <= 0) {
        t.downed = true;
        t.hp = 0;
        addLog(state, win.target, 'down', `${t.name} 倒在了血泊与烛泪里。`);
        emit(state, 'toast', { text: `${t.name} 倒下了！靠近后按 E 施救。`, tone: 'danger', roles: inBasement });
        const stillAlive = activeRoles(state).filter((r) => !state.players[r].downed);
        if (!stillAlive.length) {
          concludeHunt(state, false, null, 'all_down');
        }
      }
    }
  }
}

export function concludeHunt(state, success, role = null, reason = '') {
  const h = state.hunt;
  if (!h?.active) return;
  h.active = false;
  h.windup = null;
  state.huntDone = true;
  state.flags.huntDone = true;
  const now = Date.now();
  if (success) {
    for (const r of allPresentRoles(state)) {
      const p = state.players[r];
      if (p.downed) {
        p.downed = false;
        p.hp = Math.max(p.hp, 45);
      }
    }
    if (state.chapter < 4) state.chapter = 4;
    state.flags.hunt_survived = true;
    addLog(state, null, 'chapter', '第四章 · 第十三声钟');
    addLog(state, role, 'hunt', '四音锁解开了。钟锤升起，守夜人在一声真正的钟鸣里化作灰白的蜡泪。通往钟楼的升降梯重新亮起。');
    emit(state, 'chapter', { n: 4 });
    emit(state, 'huntEnd', { success: true });
    emit(state, 'toast', { text: '逃出生天 · 钟楼已经开启', tone: 'good' });
  } else {
    state.huntFailed = true;
    for (const r of activeRoles(state)) {
      const p = state.players[r];
      if (BASEMENT_ZONES.includes(p.zone)) {
        p.hp = 0;
        p.downed = true;
      }
    }
    addLog(state, null, 'hunt', reason === 'timeout' ? '时限已尽。血雾灌满了地下，守夜人的钟声吞没了还留在下面的人。' : '地下重归死寂。守夜人拖着它的战利品，消失在钟声里。');
    emit(state, 'huntEnd', { success: false });
    const stillAlive = activeRoles(state).some((r) => !state.players[r].downed);
    if (!stillAlive) {
      resolveEnding(state, 'longnight', { reason: 'hunt_all_down' });
      return;
    }
    if (state.chapter < 4) state.chapter = 4;
    addLog(state, null, 'chapter', '第四章 · 第十三声钟');
    emit(state, 'chapter', { n: 4 });
    emit(state, 'toast', { text: '追猎失败 · 地下的人倒下了。先救起同伴，再上钟楼。', tone: 'danger', duration: 7000 });
  }
  updateDerivedStances(state);
  state.version++;
}

export function updateDerivedStances(state) {
  if (state.huntDone) {
    if (!state.flags.rose_cured && state.npcs.rose.stance !== 'lost') state.npcs.rose.stance = 'lost';
    if (!state.flags.pierre_saved && state.npcs.pierre.stance !== 'lost') state.npcs.pierre.stance = 'lost';
  }
}

function availableItemIds(state) {
  return new Set(Object.keys(state.items).filter((k) => state.items[k]));
}

export function requirementMet(state, role, req = {}) {
  if (!req) return true;
  if (req.chapterMin && state.chapter < req.chapterMin) return false;
  if (req.roles && !req.roles.includes(role)) return false;
  if (req.flags && !req.flags.every((f) => !!state.flags[f])) return false;
  if (req.notFlags && req.notFlags.some((f) => !!state.flags[f])) return false;
  if (req.items && !req.items.every((i) => !!state.items[i])) return false;
  if (req.evidence && !req.evidence.every((e) => !!state.evidence[e])) return false;
  if (req.solved && !req.solved.every((s) => !!state.solved[s])) return false;
  if (req.trustMin !== undefined) {
    const npcId = req.npc || null;
    if (npcId && (state.npcs[npcId]?.trust || 0) < req.trustMin) return false;
  }
  return true;
}

export function npcPresence(state, npcId) {
  const npc = NPCS[npcId];
  if (!npc) return { present: false, zone: null, pos: [0, 0], reason: '' };
  let present = state.phase === 'playing' || state.phase === 'ended';
  if (npc.activeChapter && state.chapter < npc.activeChapter) present = false;
  if (npc.activeFlag && !state.flags[npc.activeFlag]) present = false;
  if (npc.activeIfNot && state.flags[npc.activeIfNot.afterFlag] && !state.flags[npc.activeIfNot.flag]) present = false;
  let zone = npc.zone;
  let pos = npc.pos;
  if (npc.altZone && state.flags[npc.altZone.requires]) {
    zone = npc.altZone.zone;
    pos = npc.altZone.pos;
  }
  return { present, zone, pos, reason: present ? '' : '对方不在这里。' };
}

export function availableTopics(state, role, npcId) {
  const npc = NPCS[npcId];
  if (!npc) return [];
  const ns = state.npcs[npcId];
  return npc.topics
    .filter((t) => !(t.once && ns.used[t.id]))
    .filter((t) => requirementMet(state, role, t.requires))
    .map((t) => ({ id: t.id, label: t.label, align: t.effects?.align || null }));
}

export function talkNpc(state, role, npcId, topicId) {
  const p = state.players[role];
  const npc = NPCS[npcId];
  if (!p || !npc) return { ok: false, error: '无人应答。' };
  if (p.downed) return { ok: false, error: '你现在无法开口。' };
  const presence = npcPresence(state, npcId);
  if (!presence.present) return { ok: false, error: '对方不在这里。' };
  if (p.zone !== presence.zone) return { ok: false, error: '你离对方太远了。' };
  const topic = npc.topics.find((t) => t.id === topicId);
  if (!topic) return { ok: false, error: '没有这个话题。' };
  const ns = state.npcs[npcId];
  if (topic.once && ns.used[topicId]) return { ok: false, error: '这个话题已经谈过了。' };
  if (!requirementMet(state, role, topic.requires)) return { ok: false, error: '现在提起这件事还不太合适。' };
  const fx = topic.effects || {};
  if (fx.trust) ns.trust = Math.max(-10, Math.min(10, ns.trust + fx.trust));
  if (fx.stance) ns.stance = fx.stance;
  if (fx.flags) for (const f of fx.flags) state.flags[f] = true;
  if (fx.items) for (const i of fx.items) grantItem(state, role, i);
  if (fx.removeItems) for (const i of fx.removeItems) removeItem(state, i);
  if (fx.evidence) for (const e of fx.evidence) grantEvidence(state, role, e);
  if (fx.docs) for (const d of fx.docs) unlockDoc(state, d, role);
  if (fx.align) {
    const ch = changeFaction(state, role, fx.align, 'npc');
    if (!ch.ok) {
      // 回滚太复杂；对齐仅受 chapterMin 限制，这里直接返回错误原因
      return { ok: false, error: ch.error };
    }
  }
  if (topic.once) ns.used[topicId] = { by: role, at: Date.now() };
  addLog(state, role, 'dialogue', fx.log || `与${npc.name}交谈：${topic.label}`, { meta: { npcId, topicId } });
  state.flags[`talked_${npcId}`] = true;
  state.version++;
  return { ok: true, lines: topic.lines, npcId, topicId, effects: fx, npc: { trust: ns.trust, stance: ns.stance } };
}

export function changeFaction(state, role, factionId, source = 'journal') {
  const p = state.players[role];
  if (!p) return { ok: false, error: '角色不存在' };
  if (state.phase !== 'playing') return { ok: false, error: '此刻无法更改立场。' };
  if (!FACTIONS[factionId]) return { ok: false, error: '未知阵营' };
  if (state.chapter < 2) return { ok: false, error: '三方密使尚未现身。进入第二章后，才可以更改阵营。' };
  if (p.faction === factionId) return { ok: true, same: true };
  const from = p.faction;
  p.faction = factionId;
  state.factionHistory.push({ role, from, to: factionId, at: Date.now(), chapter: state.chapter, source });
  addLog(state, role, 'faction', `${p.name} 改换阵营：${FACTIONS[from].name} → ${FACTIONS[factionId].name}`);
  emit(state, 'toast', { text: `立场已变 · ${FACTIONS[factionId].name}`, tone: 'chapter' });
  state.version++;
  return { ok: true, from, to: factionId };
}

export function makePact(state, fromRole, toRole, kind) {
  const a = state.players[fromRole];
  const b = state.players[toRole];
  if (!a || !b) return { ok: false, error: '密约对象不存在。' };
  if (fromRole === toRole) return { ok: false, error: '不能与自己立约。' };
  if (state.phase !== 'playing') return { ok: false, error: '此刻无法立约。' };
  if (state.chapter < 2) return { ok: false, error: '密使尚未现身，现在立约毫无意义。' };
  if (!['ally', 'betray'].includes(kind)) return { ok: false, error: '未知密约。' };
  state.secretPacts = state.secretPacts.filter((p) => !(p.from === fromRole && p.kind === kind));
  const pact = { from: fromRole, to: toRole, kind, at: Date.now(), chapter: state.chapter };
  state.secretPacts.push(pact);
  addLog(state, fromRole, 'pact', kind === 'ally' ? `与 ${b.name} 立下同盟密约。` : `暗中立誓背叛 ${b.name}。`, { hidden: true });
  emit(state, 'toast', { text: kind === 'ally' ? `已与 ${b.name} 立下同盟密约` : `已记下对 ${b.name} 的背叛`, tone: kind === 'ally' ? 'good' : 'danger', roles: [fromRole] });
  state.version++;
  return { ok: true, pact };
}

export function applyReward(state, puzzle, role) {
  const p = state.players[role];
  const r = puzzle.reward || {};
  if (r.flags) for (const f of r.flags) state.flags[f] = true;
  if (r.items) for (const i of r.items) grantItem(state, role, i);
  if (r.docs) for (const d of r.docs) unlockDoc(state, d, role);
  if (r.evidence) for (const e of r.evidence) grantEvidence(state, role, e);
  if (puzzle.echo) grantEvidence(state, role, puzzle.echo);
  // 两半铜钥自动合璧
  if (state.items.half_key_top && state.items.half_key_teeth && !state.items.cellar_key) {
    grantItem(state, role, 'cellar_key', { silent: true });
    addLog(state, null, 'item', '两半铜钥在烛光下合而为一：「合璧铜钥 · 地窖」。');
    emit(state, 'toast', { text: '两半铜钥合璧 · 地窖的落门可以打开了', tone: 'evidence' });
  }
  if (checkEchoes(state) && !state.flags.echoes_complete) {
    state.flags.echoes_complete = true;
    addLog(state, null, 'system', '三枚夜莺回声齐鸣。酒窖北侧的银链门松开了。');
    emit(state, 'toast', { text: '三枚回声齐鸣 · 密仪厅的银链门已开启', tone: 'chapter' });
  }
  state.version++;
}

export function attemptPuzzle(state, role, puzzleId, answer) {
  const p = state.players[role];
  const puzzle = PUZZLES[puzzleId];
  if (!p || !puzzle) return { ok: false, error: '机关不存在。' };
  if (state.phase !== 'playing') return { ok: false, error: '此刻无法触碰机关。' };
  if (p.downed) return { ok: false, error: '你倒下了，无法操作机关。' };
  if (state.solved[puzzleId]) return { ok: false, error: '这个机关已经被解开了。', already: true };
  let ok = false;
  try {
    ok = validatePuzzle(puzzleId, answer, state, role);
  } catch {
    ok = false;
  }
  if (!ok) {
    state.flags[`wrong_${puzzleId}`] = (state.flags[`wrong_${puzzleId}`] || 0) + 1;
    return { ok: false, error: '机关纹丝不动。再检查一下线索。' };
  }
  state.solved[puzzleId] = { by: role, at: Date.now(), chapter: state.chapter, answer: deepClone(answer) };
  addLog(state, role, 'puzzle', `解开谜题「${puzzle.title}」`, { meta: { puzzleId } });
  applyReward(state, puzzle, role);
  if (puzzleId === 'p_musicbox') emit(state, 'jumpscare', { variant: 'musicbox' });
  if (puzzleId === 'p_mirror') emit(state, 'jumpscare', { variant: 'mirror' });
  emit(state, 'puzzleSolved', { puzzleId, by: role });
  if (puzzle.endsHunt) {
    concludeHunt(state, true, role, 'solved');
  }
  state.version++;
  return { ok: true, puzzle: { id: puzzle.id, title: puzzle.title }, solvedText: puzzle.solvedText, already: false };
}

// ───────────── 终局 ─────────────

export function submitFinal(state, role, payload = {}) {
  const p = state.players[role];
  if (!p) return { ok: false, error: '角色不存在。' };
  if (state.phase !== 'playing') return { ok: false, error: '终局已经落幕。' };
  if (state.chapter < 4 || !state.flags.bell_solved) return { ok: false, error: '钟锤还没有落下。先在钟楼解开配重机关。' };
  if (p.downed) return { ok: false, error: '倒在地上的人无法投下终局票。' };
  if (state.finalSubmissions[role]) return { ok: false, error: '你已经提交过终局抉择。' };
  if (!Array.isArray(payload.answers) || payload.answers.length !== TRIAL_QUESTIONS.length) return { ok: false, error: '请先回答夜莺审判的五个问题。' };
  for (let i = 0; i < TRIAL_QUESTIONS.length; i++) {
    if (!TRIAL_QUESTIONS[i].options.some((o) => o.id === payload.answers[i])) return { ok: false, error: '夜莺审判的答案不完整。' };
  }
  if (!FINAL_CHOICES[payload.choice]) return { ok: false, error: '请选择终局行动。' };
  if (!CONTINGENCIES[payload.contingency]) return { ok: false, error: '请选择终局底牌。' };
  state.finalSubmissions[role] = {
    role,
    answers: payload.answers.slice(),
    choice: payload.choice,
    contingency: payload.contingency,
    at: Date.now(),
  };
  p.finalSubmitted = true;
  addLog(state, role, 'final', `${p.name} 在夜莺审判前投下了自己的终局选择。`, { hidden: true });
  emit(state, 'toast', { text: '终局抉择已封存 · 等待其他宾客', tone: 'chapter' });
  state.version++;
  const active = activeRoles(state).filter((r) => !state.players[r].downed);
  const submitted = active.filter((r) => !!state.finalSubmissions[r]);
  if (active.length > 0 && submitted.length === active.length) {
    resolveEnding(state);
  }
  return { ok: true, resolved: state.phase === 'ended' };
}

export function forceResolve(state, actorRole) {
  if (state.phase !== 'playing') return { ok: false, error: '终局已经落幕。' };
  const actor = state.players[actorRole];
  if (!actor?.isHost) return { ok: false, error: '只有房主可以敲响终钟。' };
  if (!state.finalSubmissions[actorRole]) return { ok: false, error: '请先提交自己的终局抉择。' };
  resolveEnding(state);
  return { ok: true };
}

export function evaluateSubmissions(state) {
  const subs = state.finalSubmissions;
  const roles = Object.keys(subs);
  const active = activeRoles(state);
  const perRole = {};
  let correctTotal = 0;
  let answerCount = 0;
  for (const r of roles) {
    const s = subs[r];
    let correct = 0;
    const details = [];
    TRIAL_QUESTIONS.forEach((q, i) => {
      const ok = s.answers?.[i] === q.answer;
      if (ok) correct++;
      details.push({ q: q.id, correct: ok });
    });
    correctTotal += correct;
    answerCount += TRIAL_QUESTIONS.length;
    perRole[r] = { correct, details };
  }
  const truth = roles.length ? Math.round((correctTotal / (roles.length * TRIAL_QUESTIONS.length)) * 50) / 10 : 0; // 0..5
  // 密约、反杀与忠诚
  let loyalty = 0;
  const betrayalSet = [];
  for (const pact of state.secretPacts) {
    if (pact.kind === 'ally') loyalty += 1;
  }
  for (const pact of state.secretPacts) {
    if (pact.kind !== 'betray') continue;
    const targetSub = subs[pact.to];
    const countered = targetSub?.contingency === 'preempt';
    betrayalSet.push({ ...pact, countered });
    if (!countered) loyalty -= 1;
  }
  return { truth, correctTotal, answerCount, perRole, loyalty, betrayalSet, roles };
}

export function resolveEnding(state, forcedId = null, meta = {}) {
  if (state.phase === 'ended') return state.dossier;
  const now = Date.now();
  const evalr = evaluateSubmissions(state);
  const subs = state.finalSubmissions;
  const active = activeRoles(state);
  let truth = evalr.truth;
  let loyalty = evalr.loyalty;
  if (state.huntFailed && forcedId !== 'longnight') {
    truth = Math.max(0, truth - 1);
    loyalty -= 2;
  }
  const npcStances = {};
  for (const id of NPC_ORDER) npcStances[id] = state.npcs[id].stance;
  const allies = NPC_ALLIES.filter((id) => ['ally', 'redeemed'].includes(state.npcs[id].stance));
  const allyCount = allies.length;

  const votes = { silence: 0, dawn: 0, burn: 0, crown: 0, flee: 0, rite: 0 };
  const rawCounts = { silence: 0, dawn: 0, burn: 0, crown: 0, flee: 0, rite: 0 };
  const voteBreakdown = {};
  for (const r of Object.keys(subs)) {
    const s = subs[r];
    const p = state.players[r];
    if (!p) continue;
    const h = { role: r, name: p.name, choice: s.choice, contingency: s.contingency, base: 1, faction: 0, betrayal: 0, alliance: 0, martyr: 0, total: 0, nulled: false, countered: false };
    const bet = evalr.betrayalSet.find((b) => b.from === r);
    if (bet) {
      if (bet.countered) {
        h.nulled = true;
        h.countered = true;
      } else h.betrayal = 1;
    }
    const allyPact = state.secretPacts.find((p) => p.from === r && p.kind === 'ally' && subs[p.to] && subs[p.to].choice === s.choice);
    if (allyPact) h.alliance = 1;
    const f = p.faction;
    if ((f === 'crown' && s.choice === 'crown') || (f === 'red' && s.choice === 'burn') || (f === 'vigil' && (s.choice === 'dawn' || s.choice === 'silence')) || (f === 'unbound' && s.choice === 'flee')) h.faction = 1;
    if (s.contingency === 'martyr') h.martyr = 1;
    h.total = h.nulled ? 0 : h.base + h.betrayal + h.alliance + h.faction + h.martyr;
    votes[s.choice] += h.total;
    rawCounts[s.choice] += 1;
    voteBreakdown[r] = h;
  }

  let endingId = forcedId;
  let winningChoice = null;
  let tieBreak = null;
  if (!endingId) {
    const entries = Object.entries(votes);
    const top = Math.max(...entries.map(([, v]) => v));
    let winners = top <= 0 ? ['flee'] : entries.filter(([, v]) => v === top).map(([k]) => k);
    if (winners.length > 1) {
      const calmSet = ['dawn', 'silence'];
      if (winners.includes('dawn') && winners.includes('silence')) {
        if (npcStances.auguste === 'ally' && truth >= 4 && loyalty >= 1) winners = ['dawn'];
        else winners = ['silence'];
        tieBreak = 'dawn/silence 合并为守护钟声的意志';
      }
      if (winners.length > 1) {
        const maxCount = Math.max(...winners.map((w) => rawCounts[w]));
        winners = winners.filter((w) => rawCounts[w] === maxCount);
      }
      if (winners.length > 1) {
        const priority = ['dawn', 'silence', 'burn', 'flee', 'crown', 'crown', 'rite'];
        winners.sort((a, b) => priority.indexOf(a) - priority.indexOf(b));
        winners = [winners[0]];
      }
      tieBreak = tieBreak || `平票由支持人数与守夜优先级裁定：${winners[0]}`;
    }
    winningChoice = winners[0];
    const canDawnByDawn =
      winningChoice === 'dawn' && npcStances.auguste === 'ally' && truth >= 3 && loyalty >= 0 && !state.huntFailed;
    const canDawnBySilence =
      winningChoice === 'silence' &&
      truth >= 4 &&
      loyalty >= 0 &&
      !state.huntFailed &&
      (!!state.items.camille_locket || !!state.flags.camille_awake) &&
      (npcStances.mathilde === 'redeemed' || (npcStances.auguste === 'ally' && npcStances.faucher === 'ally'));
    const canRedDawn =
      winningChoice === 'burn' &&
      !!state.flags.pierre_saved &&
      !!state.flags.rose_cured &&
      npcStances.mathilde === 'redeemed' &&
      truth >= 3 &&
      loyalty >= 0 &&
      !state.huntFailed;
    switch (winningChoice) {
      case 'dawn':
        endingId = canDawnByDawn ? 'dawn' : truth >= 3 ? 'ashes' : 'crimson';
        break;
      case 'silence':
        endingId = canDawnBySilence ? 'dawn' : 'ashes';
        break;
      case 'burn':
        endingId = canRedDawn ? 'red_dawn' : 'red_night';
        break;
      case 'crown':
        endingId = 'iron';
        break;
      case 'flee':
        endingId = 'fog';
        break;
      case 'rite':
        endingId = 'crimson';
        break;
      default:
        endingId = 'fog';
    }
  }

  state.phase = 'ended';
  state.endedAt = now;
  state.endingId = endingId;
  state.chapter = 5;
  state.hunt.active = false;
  const metrics = {
    truth,
    rawTruth: evalr.truth,
    correctTotal: evalr.correctTotal,
    answerCount: evalr.answerCount,
    perRole: evalr.perRole,
    loyalty,
    allyCount,
    allies,
    npcStances,
    votes,
    rawCounts,
    voteBreakdown,
    winningChoice,
    tieBreak,
    forced: !!forcedId,
    forcedReason: meta.reason || null,
    huntFailed: !!state.huntFailed,
    submissions: Object.keys(subs),
    activeRoles: active,
    pacts: state.secretPacts.map((p) => ({ ...p, countered: evalr.betrayalSet.find((b) => b.at === p.at && b.from === p.from)?.countered || false })),
  };
  state.metrics = metrics;
  state.dossier = buildDossier(state, endingId, metrics);
  addLog(state, null, 'ending', `终局：${ENDINGS[endingId]?.title || endingId}`);
  emit(state, 'ending', { endingId });
  state.version++;
  return state.dossier;
}

export function getObjectives(state) {
  if (state.phase === 'lobby') return [{ id: 'lobby', title: '等待房主开启夜晚', detail: '选择一名角色；人齐后由房主开始。', done: false }];
  if (state.phase === 'ended') return [{ id: 'ended', title: '阅读属于每个人的终局卷宗', detail: '四个角色 · 四份行动记录与自我陈述。', done: true }];
  const out = [];
  if (state.chapter === 0) {
    out.push({ id: 'enter', title: '推开黑棘庄园的门', detail: '从前庭走向正门，进入门厅。', done: false });
    out.push({ id: 'meet', title: '查看四周，与同行的宾客会合', detail: '可先在庄园前庭调查。', done: false });
  } else if (state.chapter === 1) {
    out.push({
      id: 'cellar_key',
      title: '合璧地窖铜钥',
      detail: `两半铜钥：时间 ${state.items.half_key_top || state.items.cellar_key ? '✓' : '—'}　书中 ${state.items.half_key_teeth || state.items.cellar_key ? '✓' : '—'}`,
      done: !!state.items.cellar_key,
    });
    out.push({ id: 'cellar_door', title: '打开厨房西侧的地窖落门', detail: state.items.cellar_key ? '前往厨房，用合璧铜钥打开落门。' : '钥匙的一半在门厅的落地钟，另一半在伯爵书房的书架。', done: !!state.flags.cellar_unlocked });
    out.push({ id: 'side', title: '在宅邸与小镇搜集证据', detail: `已解谜题 ${Object.keys(state.solved).length} / ${Object.keys(PUZZLES).length}　已阅档案 ${Object.keys(state.docsRead).length} / ${DOCUMENTS.length}`, done: false });
  } else if (state.chapter === 2) {
    out.push({ id: 'echoes', title: '集齐三枚夜莺回声', detail: `灰 ${state.evidence.echo_ash ? '✓' : '—'}　血 ${state.evidence.echo_blood ? '✓' : '—'}　誓 ${state.evidence.echo_vow ? '✓' : '—'}`, done: checkEchoes(state) });
    out.push({ id: 'align', title: '在密使与良知之间选择立场', detail: '可在「卷宗 → 立场」随时改换阵营；也可与教堂、驳船、广场上的密使交谈。', done: false });
    out.push({ id: 'side2', title: '决定如何对待玛蒂尔德、罗丝、小皮埃尔与福歇', detail: '你的选择会改变终局里谁会站在你们这一边。', done: false });
  } else if (state.chapter === 3) {
    if (state.hunt?.active) {
      out.push({ id: 'hunt', title: '活下来 · 解开【夜莺四音锁】', detail: 'F 格挡守夜人的攻击 → 它僵直时按 R 反杀；靠近倒地同伴按 E 施救。', done: false });
    } else {
      out.push({ id: 'hunt', title: '逃出地下', detail: '调查密仪厅并寻找线索。', done: state.huntDone });
    }
  } else if (state.chapter >= 4) {
    out.push({ id: 'bell', title: '在钟楼让四枚砝码平衡', detail: state.flags.bell_solved ? '钟锤已就绪。' : '四枚砝码全部上盘，两盘各五磅。', done: !!state.flags.bell_solved });
    out.push({ id: 'trial', title: '在钟楼终坛参加「夜莺审判」', detail: '回答五个问题，选择终局行动与底牌。', done: Object.keys(state.finalSubmissions).length > 0 });
    out.push({ id: 'wait', title: `等待所有宾客提交终局抉择（${Object.keys(state.finalSubmissions).length} / ${activeRoles(state).filter((r) => !state.players[r].downed).length}）`, detail: '全部提交后自动揭晓；房主也可以提前敲响终钟，未提交者视为弃权。', done: false });
  }
  return out;
}

export function getProgress(state) {
  return {
    puzzlesSolved: Object.keys(state.solved).length,
    puzzlesTotal: Object.keys(PUZZLES).length,
    docsRead: Object.keys(state.docsRead).length,
    docsTotal: DOCUMENTS.length,
    evidence: Object.keys(state.evidence).length,
    evidenceTotal: Object.keys(EVIDENCE_CATALOG).length,
    npcAllies: NPC_ALLIES.filter((n) => ['ally', 'redeemed'].includes(state.npcs[n].stance)).length,
  };
}

export function publicState(state, forRole = null) {
  const copy = deepClone(state);
  copy.secretPacts = [];
  copy.myPacts = forRole ? deepClone(state.secretPacts.filter((p) => p.from === forRole)) : [];
  copy.log = copy.log.filter((l) => !l.hidden);
  copy.finalSubmissions = Object.fromEntries(Object.keys(state.finalSubmissions).map((r) => [r, true]));
  copy.hiddenLogCount = state.log.filter((l) => l.hidden).length;
  copy.events = []; // 事件由服务器通过 flushEvents 单独下发
  copy.role = forRole;
  return copy;
}

export function getPlayerPublic(state, role) {
  const p = state.players[role];
  if (!p) return null;
  return {
    role: p.role,
    name: p.name,
    connected: p.connected,
    isHost: p.isHost,
    zone: p.zone,
    faction: p.faction,
    hp: p.hp,
    downed: p.downed,
    finalSubmitted: !!state.finalSubmissions[role],
  };
}

export function consumeEvent(state, seq) {
  state.events = state.events.filter((e) => e.seq > seq);
}

export function applyForcedLongnight(state, role = null) {
  return resolveEnding(state, 'longnight', { reason: 'forced' });
}
