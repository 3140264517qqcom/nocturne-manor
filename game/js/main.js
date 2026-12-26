// 入口：加载、界面切换、网络事件、输入、交互、终局与主循环。
import {
  ROLES, ROLE_ORDER, ZONES, STANCE_LABEL, PUZZLES, CHAPTERS, ENDINGS,
} from '../../shared/content.js';
import { npcPresence, BASEMENT_ZONES, activeRoles } from '../../shared/engine.js';
import { Net } from './net.js';
import { audio } from './audio.js';
import { World } from './world.js';
import { HUD } from './hud.js';
import {
  $, $$, esc, assetUrl, modalIsOpen, closeAllModals, closeTopModal, setModalEmptyHandler, createModal, modalHead,
} from './ui-core.js';
import {
  toast, chapterCard, jumpscare, damageFlash, shakeGame, setLoading, hideLoading, clearChapterCard,
} from './fx.js';
import {
  initLobbyUI, renderLobby, showEntry, getEntryName, getSelectedRole, openHowto, setLobbyStatus,
} from './ui-lobby.js';
import { openPuzzle } from './puzzles-ui.js';
import { openDocument, openDialogue, openJournal } from './ui-panels.js';
import { openFinalPanel, showEnding } from './finale-ui.js';

const net = new Net();
const app = $('#app');
const canvas = $('#webgl');
let world = null;
let hud = null;
let currentScreen = 'title';
let endingShown = false;
let pendingPuzzle = null;
let inGame = false;
let lastZoneForAudio = null;
let lastHuntFlag = false;
let lastChapter = -1;
let titleCleared = false;

// ───────────── 屏幕切换 ─────────────
function setScreen(name) {
  currentScreen = name;
  app.dataset.screen = name;
  $('#title-screen')?.classList.toggle('hidden', name !== 'title');
  $('#entry-screen')?.classList.toggle('hidden', name !== 'entry');
  $('#lobby-screen')?.classList.toggle('hidden', name !== 'lobby');
  $('#game-screen')?.classList.toggle('hidden', name !== 'game');
  if (name === 'entry') showEntry();
  if (name === 'title') {
    audio.setScene('title');
    endingShown = false;
    inGame = false;
    const gm = document.getElementById('global-modal'); if (gm) { gm.classList.add('hidden'); gm.innerHTML = ''; }
  }
  if (name === 'lobby') audio.setScene('lobby');
  if (name === 'game') audio.unlock();
  syncBlocked();
}

// ───────────── 标题雨幕 ─────────────
const rainState = { drops: [], w: 0, h: 0, canvas: null, ctx: null };
function initTitleRain() {
  rainState.canvas = $('#title-rain'); if (!rainState.canvas) return;
  rainState.ctx = rainState.canvas.getContext('2d');
  resizeTitleRain();
  window.addEventListener('resize', resizeTitleRain);
  for (let i = 0; i < 110; i++) rainState.drops.push(newDrop());
}
function newDrop() {
  return { x: Math.random() * (rainState.w || 1600) + 100, y: Math.random() * (rainState.h || 900) - 200, len: 10 + Math.random() * 26, speed: 600 + Math.random() * 700, alpha: 0.05 + Math.random() * 0.14 };
}
function resizeTitleRain() {
  const c = rainState.canvas; if (!c) return;
  rainState.w = c.clientWidth || window.innerWidth; rainState.h = c.clientHeight || window.innerHeight;
  c.width = Math.round(rainState.w); c.height = Math.round(rainState.h);
}
let lastTitleRain = 0;
function drawTitleRain(now) {
  if (currentScreen !== 'title' || !rainState.ctx) return;
  const dt = Math.min(0.05, (now - lastTitleRain) / 1000 || 0.016); lastTitleRain = now;
  const c = rainState.ctx, w = rainState.w, h = rainState.h;
  c.clearRect(0, 0, w, h);
  c.lineWidth = 1;
  for (const d of rainState.drops) {
    d.y += d.speed * dt; d.x -= d.speed * 0.18 * dt;
    if (d.y > h + 30 || d.x < -50) { Object.assign(d, newDrop(), { x: Math.random() * (w + 200), y: -40 }); }
    c.strokeStyle = `rgba(195,214,226,${d.alpha})`;
    c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x - d.len * 0.18, d.y + d.len); c.stroke();
  }
  // occasional distant lightning in the upper right
  if (Math.random() < 0.0035) {
    c.fillStyle = 'rgba(178,205,228,.13)'; c.fillRect(0, 0, w, h * 0.72);
  }
}

// ───────────── 弹窗与阻止移动状态 ─────────────
function syncBlocked() {
  if (!world) return;
  const blocked = currentScreen !== 'game' || modalIsOpen() || endingShown || !net.state || net.state.phase !== 'playing';
  if (blocked && world.blocked !== true) world.keys.clear();
  world.blocked = blocked;
}
setModalEmptyHandler(() => syncBlocked());

// ───────────── 进入游戏 ─────────────
function enterGameFromState(state) {
  if (!state || !net.you) return;
  inGame = true;
  endingShown = false;
  clearChapterCard();
  setScreen('game');
  world.setLocalRole(net.you);
  world.stateRef = state;
  const p = state.players[net.you];
  world.enterZone(p.zone, [p.x, p.z]);
  world.onState(state, net.you);
  hud.setState(state, net.you);
  audio.setScene(p.zone, { hunt: !!state.hunt?.active });
  world.blocked = false;
  lastZoneForAudio = p.zone; lastHuntFlag = !!state.hunt?.active; lastChapter = state.chapter;
}

function onWorldZoneChange(zoneId) {
  const s = net.state; if (!s) return;
  audio.setScene(zoneId, { hunt: !!s.hunt?.active, ended: s.phase === 'ended' });
  const z = ZONES[zoneId];
  if (z) toast(`${z.name} — ${z.blurb}`, 'info', 3800);
  hud?.updateAll();
}

// ───────────── 网络事件 ─────────────
net.addEventListener('connection', (ev) => {
  if (!ev.detail.connected && inGame) toast('与服务器的连接断开了，正在尝试重连…', 'danger', 4200);
});
net.addEventListener('joined', () => {
  inGame = false; endingShown = false;
  setScreen('lobby');
  if (net.state) { renderLobby(net.state, net.you, net.isHost); audio.setScene('lobby'); }
});
net.addEventListener('state', (ev) => handleState(ev.detail));
net.addEventListener('notice', (ev) => {
  const d = ev.detail || {};
  if (pendingPuzzle) { const p = pendingPuzzle; pendingPuzzle = null; clearTimeout(p.timer); p.resolve({ ok: false, error: d.text || p.errorDefault || '答案不对。' }); return; }
  if (currentScreen === 'game' && !endingShown) {
    // 谜题验证失败由谜题面板自己显示；仅在没有面板时使用 toast
    toast(d.text || '', d.tone || 'info', d.tone === 'danger' ? 5200 : 3600);
  }
});
net.addEventListener('puzzleResult', (ev) => {
  if (pendingPuzzle) { const p = pendingPuzzle; pendingPuzzle = null; clearTimeout(p.timer); p.resolve({ ok: true, solvedText: ev.detail.solvedText, title: ev.detail.title }); }
});
net.addEventListener('hunt', () => {
  if (!hud || !net.state) return;
  hud.updateHuntBanner();
  if (net.state.hunt?.active !== lastHuntFlag) {
    lastHuntFlag = !!net.state.hunt?.active;
    if (lastHuntFlag) audio.setScene(world?.currentZone || net.state.players[net.you].zone, { hunt: true });
    else if (net.state.phase === 'playing') audio.setScene(world?.currentZone || net.state.players[net.you].zone, { hunt: false, ended: false });
  }
});
net.addEventListener('correctZone', (ev) => {
  const d = ev.detail || {};
  world?.correctZone(d); if (d.error) toast(d.error, 'warn', 3600);
});
net.addEventListener('chat', (ev) => {
  if (currentScreen !== 'game') return;
  const c = ev.detail;
  if (c.role !== net.you && (!hud || !hud.chatOpen)) toast(`队伍密语 · ${c.name}：${c.text}`, 'info', 3600);
});
net.addEventListener('event', (ev) => handleEvent(ev.detail));

function handleState(state) {
  if (!state) return;
  if (state.phase === 'lobby') {
    if (currentScreen !== 'lobby' && currentScreen !== 'entry') setScreen('lobby');
    renderLobby(state, net.you, net.isHost);
    return;
  }
  if (state.phase === 'playing') {
    if (endingShown) return;
    if (currentScreen !== 'game') { enterGameFromState(state); return; }
    const lp = state.players?.[net.you];
    if (lp && world.currentZone !== lp.zone) {
      world.enterZone(lp.zone, [lp.x, lp.z]);
    }
    world.onState(state, net.you);
    hud.setState(state, net.you);
    const z = lp?.zone;
    const hunt = !!state.hunt?.active;
    if (z !== lastZoneForAudio || hunt !== lastHuntFlag) {
      lastZoneForAudio = z; lastHuntFlag = hunt;
      audio.setScene(z, { hunt });
    }
    if (state.chapter !== lastChapter) lastChapter = state.chapter;
    syncBlocked();
    return;
  }
  if (state.phase === 'ended' && state.dossier) {
    if (endingShown) return;
    endingShown = true; inGame = false;
    closeAllModals('ended'); clearChapterCard();
    const g = $('#jumpscare'); if (g) g.classList.add('hidden');
    audio.setScene(null, { ended: true }); audio.stopOverlay('heartbeat'); audio.setHuntDanger(0);
    if (world) { world.blocked = true; world.keys.clear(); }
    hud?.updateDowned();
    showEnding(state.dossier, { net });
    const s = $('#game-screen'); // keep game behind, ending overlay is fixed on top
    syncBlocked();
  }
}

function handleEvent(ev) {
  if (!ev) return;
  switch (ev.kind) {
    case 'chapter':
      if (ev.n !== 3) chapterCard(ev.n);
      else toast('第三章 · 地下追猎', 'danger', 3600);
      break;
    case 'jumpscare':
      if (ev.target && ev.target !== net.you) break;
      jumpscare(ev.variant || 'hall', { short: !!ev.short, text: ev.text });
      break;
    case 'toast':
      if (ev.roles && !ev.roles.includes(net.you)) break;
      toast(ev.text || '', ev.tone || 'info', ev.duration || 4200);
      break;
    case 'huntStart': {
      lastHuntFlag = true;
      audio.setScene(world?.currentZone || net.state?.players?.[net.you]?.zone, { hunt: true });
      const z = world?.local?.zone;
      if (z && BASEMENT_ZONES.includes(z) && modalIsOpen()) closeAllModals('hunt'); // 追猎开始，别让卷宗挡住逃生
      shakeGame(700);
      hud?.updateAll();
      break;
    }
    case 'huntEnd':
      lastHuntFlag = false;
      if (net.state?.phase === 'playing') audio.setScene(world?.currentZone || net.state.players[net.you]?.zone, { hunt: false });
      audio.setHuntDanger(0); audio.stopOverlay('heartbeat');
      hud?.updateAll();
      break;
    case 'wardenWindup':
      audio.playSfx('warden_windup', ev.target === net.you ? 0.85 : 0.45);
      break;
    case 'wardenHit':
      if (ev.target === net.you) { damageFlash(1); shakeGame(380); audio.playSfx('warden_attack', 0.9); }
      else audio.playSfx('warden_attack', 0.35);
      break;
    case 'guardSuccess':
      audio.playSfx('guard', ev.by === net.you ? 0.9 : 0.45);
      break;
    case 'wardenStunned':
      if (ev.dormant) audio.playSfx('warden_roar', 0.5);
      if (ev.by === net.you) audio.playSfx('counter', 0.8);
      break;
    case 'sfx': {
      const map = { wardenWindup: 'warden_windup', revive: 'revive', guard: 'guard', counter: 'counter' };
      audio.playSfx(map[ev.name] || ev.name, 0.65);
      break;
    }
    case 'puzzleSolved':
      if (ev.by !== net.you) toast(`${ROLES[ev.by]?.epithet || '同伴'}解开了「${PUZZLES[ev.puzzleId]?.title || '机关'}」`, 'info', 3000);
      break;
    default: break;
  }
}

// ───────────── 输入与交互 ─────────────
function isTyping(ev) {
  const t = ev.target;
  return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
}
window.addEventListener('keydown', (e) => {
  if (currentScreen !== 'game') return;
  if (e.key === 'Escape') { if (closeTopModal()) { e.preventDefault(); syncBlocked(); } return; }
  if (isTyping(e)) return;
  if (endingShown) return;
  if (e.key === 'Tab') { e.preventDefault(); if (!modalIsOpen()) { openJournalPanel('case'); } return; }
  if (e.key === 'm' || e.key === 'M') { e.preventDefault(); if (!modalIsOpen()) openJournalPanel('map'); else if (hud.chatOpen) { /* ignore */ } return; }
  if (e.key === 'Enter') {
    if (modalIsOpen()) return;
    if (hud.chatOpen) { $('#chat-input')?.focus(); e.preventDefault(); }
    else { hud.toggleChat(true); e.preventDefault(); }
    return;
  }
  if (modalIsOpen()) return;
  if (e.repeat) { if (e.code === 'KeyE' || e.code === 'KeyF' || e.code === 'KeyR') e.preventDefault(); return; }
  if (e.code === 'KeyE') {
    const it = world?.currentInteract;
    if (it) { e.preventDefault(); handleInteract(it); }
  } else if (e.code === 'KeyF') {
    const s = net.state;
    if (s?.hunt?.active && s.hunt.windup && s.hunt.windup.target === net.you) { e.preventDefault(); net.guard(s.hunt.windup.id); }
  } else if (e.code === 'KeyR') {
    if (net.state?.hunt?.active) { e.preventDefault(); net.counter(); }
  }
});

function handleInteract(it) {
  if (!it) return;
  if (it.kind === 'portal') {
    const res = world.tryPortal(it.data);
    if (!res.ok) toast(res.error, 'warn', 4200);
  } else if (it.kind === 'doc') {
    net.readDoc(it.id);
    openDocument(it.data);
    audio.playSfx('paper', 0.55);
  } else if (it.kind === 'puzzle') {
    openPuzzle(it.data, { role: net.you, checkAnswer: (answer) => solveRequest(it.data, answer) });
  } else if (it.kind === 'npc') {
    openDialogue(it.id, { net });
  } else if (it.kind === 'final') {
    openFinalPanel({ net, onClose: () => { syncBlocked(); } });
  } else if (it.kind === 'revive') {
    net.revive(it.data.target);
  }
  syncBlocked();
}

function solveRequest(puzzle, answer) {
  if (pendingPuzzle) pendingPuzzle.resolve({ ok: false, error: '上一个操作尚未结束。' });
  return new Promise((resolve) => {
    const timer = setTimeout(() => { if (pendingPuzzle) { pendingPuzzle = null; resolve({ ok: false, error: '机关没有回应。请再检查一次，或稍后重试。' }); } }, 12000);
    pendingPuzzle = { resolve, timer, errorDefault: '机关纹丝不动。再检查一下线索。' };
    net.solvePuzzle(puzzle.id, answer);
  });
}

function openJournalPanel(tab = 'case') {
  openJournal({ net, initialTab: tab, world });
  audio.playSfx('paper', 0.45);
  syncBlocked();
}

// 顶栏按钮
$('#btn-journal')?.addEventListener('click', () => openJournalPanel('case'));
$('#btn-map')?.addEventListener('click', () => openJournalPanel('map'));
$('#hud-objective')?.addEventListener('click', () => openJournalPanel('case'));
$('#btn-leave-game')?.addEventListener('click', () => openLeaveConfirm());

function openLeaveConfirm() {
  if (modalIsOpen()) return;
  createModal('narrow', '', {
    tag: 'leave',
    onMount(panel, close) {
      const s = net.state; const started = s?.phase === 'playing';
      panel.innerHTML = `${modalHead('LEAVE THE MANOR', '要离开黑棘庄园吗？', '')}
        <div class="modal-body"><p style="font-size:15px;line-height:1.85;color:#c2b6a3">${started ? '离开后，你的席位会被标记为失联，其他宾客仍可继续。若你是房主，房主身份会转交给下一位宾客。' : '你将退出当前房间并返回标题画面。'}</p><p style="font-size:13px;line-height:1.7;color:var(--muted);margin-top:8px">若只是暂时离开，可以直接关闭浏览器标签页，稍后重新打开同一房间号即可重连。</p></div>
        <div class="modal-foot"><button class="btn btn-small" id="leave-cancel"><span>继续留下</span></button><button class="btn btn-danger" id="leave-confirm"><span>离开房间 · 返回标题</span></button></div>`;
      $('#leave-cancel', panel)?.addEventListener('click', () => close());
      $('#leave-confirm', panel)?.addEventListener('click', () => { close(); try { net.leave(); } catch {} setTimeout(() => { location.href = location.pathname; }, 120); });
    },
  });
  syncBlocked();
}

// ───────────── 主循环 ─────────────
function syncAudioDanger() {
  if (!net.state) { audio.setHuntDanger(0); return; }
  if (!net.state.hunt?.active) { audio.setHuntDanger(0); return; }
  const w = net.state.hunt.warden; const local = world?.local;
  let level = 0;
  if (w && local && w.zone === local.zone) {
    const d = Math.hypot(w.x - local.x, w.z - local.z);
    level = Math.max(0, Math.min(1, 1 - d / 11));
  }
  audio.setHuntDanger(level);
}

let lastFrame = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const rawDt = Math.max(0.001, (now - lastFrame) / 1000); lastFrame = now;
  const dt = Math.min(0.05, rawDt);
  drawTitleRain(now);
  if (!world || !world.ready) return;
  if (world.currentZone && (currentScreen === 'game' || endingShown)) {
    syncBlocked();
    world.update(dt);
    if (currentScreen === 'game' && !endingShown) world.reportFrameTime(rawDt);
    if (hud) {
      hud.tickDefense(world);
      if (currentScreen === 'game' && !endingShown) {
        hud.setPrompt(modalIsOpen() ? null : world.currentInteract);
        hud.updateDowned();
      } else hud.setPrompt(null);
      if (net.state?.phase === 'playing') syncAudioDanger();
    }
    world.render();
  }
}

const QUALITY_SMALL = { auto: 'AUTO', high: 'HIGH', smooth: 'SMOOTH' };
function refreshQualityButton(info) {
  const b = $('#btn-quality'); if (!b || !info) return;
  const label = b.querySelector('b'), small = b.querySelector('small');
  if (label) label.textContent = info.modeLabel;
  if (small) small.textContent = QUALITY_SMALL[info.mode] || 'AUTO';
  b.dataset.mode = info.mode;
  b.title = `画质：${info.modeLabel}（${info.profileName}档 · 内部渲染 ${Math.round(info.pixelRatio * 100)}% · ${Math.round(1000 / Math.max(1, world?._frameEma || 16.7))} FPS 估算）\n点击循环切换：自动 → 精细 → 流畅\n自动档使用 ${info.tier === 'low' ? '流畅优先' : '均衡'}预设；${info.gpu}`;
}

// ───────────── 启动 ─────────────
async function boot() {
  initTitleRain();
  net.connect();
  initLobbyUI({ net, onChangeScreen: (name) => { if (name === 'entry') setScreen('entry'); else if (name === 'title') setScreen('title'); } });
  hud = new HUD(net);

  const unlock = () => { audio.unlock(); if (currentScreen === 'title') audio.setScene('title'); else if (currentScreen === 'lobby') audio.setScene('lobby'); };
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });

  setLoading(0.02, '正在唤醒服务器上的钟…', '“钟声响起之前，没有人是无辜的。”');
  try {
    const res = await fetch('/api/health'); if (res.ok) { const h = await res.json(); if (!h.ok) throw new Error('bad health'); }
  } catch (err) { console.warn('health check', err); }

  world = new World(canvas, net);
  world.onZoneChange = onWorldZoneChange;
  await world.init((frac, text) => setLoading(0.05 + frac * 0.93, text));
  world.onQualityChange = (info) => refreshQualityButton(info);
  $('#btn-quality')?.addEventListener('click', () => {
    const mode = world.cycleQualityMode();
    const info = world.getQualityInfo();
    toast(`画质：${info.modeLabel} · 内部渲染 ${Math.round(info.pixelRatio * 100)}%${info.mode === 'auto' ? '（会根据帧率自动调节）' : ''}`, 'info', 3000);
  });
  refreshQualityButton(world.getQualityInfo());
  setLoading(1, '钟声即将响起…');
  setScreen('title');
  audio.setScene('title');
  // 尝试在用户手势前就播放（会被浏览器拦截，第一次点击后自动恢复）
  audio.playMusic('theme', 0.5);
  setTimeout(() => hideLoading(), 350);
  requestAnimationFrame(loop);
  // 暴露给调试 / 自动化测试
  window.__NOCTURNE__ = { net, world, hud, audio, setScreen, handleInteract, openJournalPanel };
}

boot().catch((err) => {
  console.error(err);
  const lt = document.getElementById('loading-text');
  if (lt) lt.textContent = '加载失败：' + (err?.message || err);
  const tip = document.getElementById('loading-tip');
  if (tip) tip.textContent = '请刷新页面重试；若问题持续，请检查服务器终端是否仍在运行。';
});
