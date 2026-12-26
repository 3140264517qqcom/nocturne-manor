// 四客户端真实联机端到端测试：四个独立浏览器页面 → 同一房间 → 完整流程 → 破晓结局与终局卷宗。
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT = 'D:/AI/NocturneManor';
const SHOTS = path.join(ROOT, 'screenshots'); fs.mkdirSync(SHOTS, { recursive: true });
const SAVES = path.join(ROOT, 'saves'); fs.mkdirSync(SAVES, { recursive: true });
const BASE = process.env.GAME_URL || 'http://127.0.0.1:8787';
const ROLES = ['eleonore', 'julien', 'seraphine', 'isaac'];
const NAMES = { eleonore: '艾莉诺玩家', julien: '朱利安玩家', seraphine: '赛拉菲娜玩家', isaac: '以撒玩家' };
const TRIAL = ['plague', 'faucher_pulse', 'mathilde_fire', 'mimic', 'name_and_dawn'];

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true,
  args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--enable-webgl', '--no-sandbox', '--disable-gpu-sandbox', '--force_high_performance_gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--window-size=1440,900'],
});
const pages = {}, contexts = {}, logs = [];
let hostLogs = [];

function attachLogs(role, page) {
  page.on('pageerror', (e) => logs.push(`[${role}] PAGEERROR ${e.message} :: ${(e.stack || '').split('\n').slice(1, 4).join(' | ')}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) logs.push(`[${role}] CONSOLE ${m.text()}`); });
}

async function loadPage(role, lite = true) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  contexts[role] = context;
  const page = await context.newPage(); pages[role] = page; attachLogs(role, page);
  await page.goto(`${BASE}/?${lite ? 'lite=1&' : ''}e2e=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => document.querySelector('#loading-screen')?.classList.contains('hidden'), null, { timeout: 90000 });
  await page.click('#btn-enter');
  await page.waitForSelector('#entry-screen:not(.hidden)', { timeout: 5000 });
  await page.fill('#entry-name', NAMES[role]);
  await page.click(`.role-pick[data-role="${role}"]`);
  await page.waitForTimeout(100);
}

async function call(role, method, ...args) {
  await pages[role].evaluate(({ method, args }) => { window.__NOCTURNE__.net[method](...args); }, { method, args });
}
async function hostWait(fn, arg = null, timeout = 12000) {
  await pages.eleonore.waitForFunction(fn, arg, { timeout });
}
async function solved(id) { await hostWait((id) => !!window.__NOCTURNE__.net.state.solved[id], id); }
async function flag(name) { await hostWait((n) => window.__NOCTURNE__.net.state.flags[n] === true, name); }
async function item(name) { await hostWait((n) => window.__NOCTURNE__.net.state.items[n] === true, name); }
async function evidence(name) { await hostWait((n) => !!window.__NOCTURNE__.net.state.evidence[n], name); }
async function npcStance(npc, stance) { await hostWait(({ npc, stance }) => window.__NOCTURNE__.net.state.npcs[npc]?.stance === stance, { npc, stance }); }
async function take(role, file) { await pages[role].screenshot({ path: path.join(SHOTS, file) }); console.log('screenshot', file); }

try {
  console.log('— 1. 四名玩家分别打开页面并入场 —');
  await loadPage('eleonore', false); // 主机使用完整画质，负责截图
  await pages.eleonore.click('#btn-create-room');
  await pages.eleonore.waitForSelector('#lobby-screen:not(.hidden)', { timeout: 15000 });
  await pages.eleonore.waitForTimeout(500);
  const code = (await pages.eleonore.locator('#lobby-code').textContent()).trim();
  console.log('room code:', code);
  assert.match(code, /^[A-Z0-9]{5}$/);
  for (const role of ROLES.slice(1)) {
    await loadPage(role, true);
    await pages[role].fill('#entry-room-code', code);
    await pages[role].click('#btn-join-room');
    await pages[role].waitForSelector('#lobby-screen:not(.hidden)', { timeout: 15000 });
    await pages[role].waitForTimeout(400);
  }
  await hostWait(() => Object.keys(window.__NOCTURNE__.net.state.players).length === 4, null, 10000);
  await pages.eleonore.waitForTimeout(700);
  await take('eleonore', 'e2e_lobby_4p.png');

  console.log('— 2. 主机开始；四名角色进入前庭 —');
  await pages.eleonore.click('#btn-start-game');
  for (const role of ROLES) await pages[role].waitForFunction(() => document.querySelector('#app')?.dataset.screen === 'game', null, { timeout: 20000 });
  await pages.eleonore.waitForTimeout(3200);
  const presence = await pages.eleonore.evaluate(() => { const w = window.__NOCTURNE__.world; return { zone: w.currentZone, local: w.local, remotes: Object.keys(w.remoteChars), players: Object.keys(window.__NOCTURNE__.net.state.players) }; });
  console.log('presence:', JSON.stringify(presence));
  assert.equal(presence.players.length, 4);
  assert.equal(presence.remotes.length, 3, 'host world should render 3 remote characters');
  await take('eleonore', 'e2e_forecourt_4p.png');
  // 后续大部分操作以网络请求驱动；关闭辅助页面的重渲染以加速测试
  for (const role of ROLES) {
    await pages[role].evaluate(() => { const w = window.__NOCTURNE__.world; w.update = () => {}; w.render = () => {}; w.enterZone = () => {}; w.onState = () => {}; w.getNearestInteraction = () => null; w.currentInteract = null; });
  }

  console.log('— 3. 第一章：门厅、铜钥两半、晚宴座次、画廊、闺房、主卧、蒸馏室、教堂 —');
  await call('eleonore', 'move', { zone: 'hall', x: 0, z: 8.3, yaw: Math.PI });
  await hostWait(() => window.__NOCTURNE__.net.state.chapter >= 1);
  await call('isaac', 'solvePuzzle', 'p_clock', { hour: 11, minute: 47 }); await solved('p_clock');
  await call('julien', 'solvePuzzle', 'p_books', ['nightingale', 'rose', 'bell', 'key']); await item('cellar_key');
  await call('seraphine', 'solvePuzzle', 'p_dining', { 1: 'adrien', 2: 'mathilde', 3: 'auguste', 4: 'camille', 5: 'isabelle', 6: 'faucher' }); await item('bedroom_key');
  await call('seraphine', 'solvePuzzle', 'p_gallery', ['celeste', 'isabelle', 'henri', 'annette', 'adrien']); await evidence('echo_ash');
  await call('seraphine', 'solvePuzzle', 'p_musicbox', [5, 3, 6, 4, 2, 5]); await item('camille_locket');
  await call('julien', 'solvePuzzle', 'p_mirror', '1776'); await item('isabelle_letter');
  await call('isaac', 'solvePuzzle', 'p_alchemy', ['willow', 'poppy', 'silver']); await item('antidote');
  await call('eleonore', 'solvePuzzle', 'p_church', { shift: 3 }); await flag('church_cipher_solved');

  await call('eleonore', 'move', { zone: 'church', x: 0, z: 10, yaw: Math.PI });
  await hostWait(() => window.__NOCTURNE__.net.state.players.eleonore.zone === 'church');
  await pages.eleonore.evaluate(() => { const n = window.__NOCTURNE__.net; n.npcTalk('auguste', 'a_parish'); n.npcTalk('auguste', 'a_camille'); n.npcTalk('auguste', 'a_register'); n.npcTalk('auguste', 'a_promise'); });
  await evidence('echo_vow'); await npcStance('auguste', 'ally');

  console.log('— 4. 第二章：地窖、铜管、尸检、玛蒂尔德、罗丝、福歇 —');
  await call('eleonore', 'move', { zone: 'cellar', x: 0, z: 8.2, yaw: Math.PI });
  await hostWait(() => window.__NOCTURNE__.net.state.chapter >= 2);
  await call('isaac', 'solvePuzzle', 'p_pipes', [1, 2, 0, 3, 0, 0, 0, 0, 1]); await flag('pipes_solved');
  await call('eleonore', 'move', { zone: 'morgue', x: 0, z: 2.5, yaw: Math.PI });
  await hostWait(() => window.__NOCTURNE__.net.state.players.eleonore.zone === 'morgue');
  await call('eleonore', 'solvePuzzle', 'p_autopsy', ['poison', 'blue_nails', 'autopsy_report', 'marthe']); await evidence('echo_blood');
  await pages.eleonore.evaluate(() => { const n = window.__NOCTURNE__.net; n.npcTalk('faucher', 'f_patient'); n.npcTalk('faucher', 'f_autopsy_show'); n.npcTalk('faucher', 'f_absolve'); });
  await npcStance('faucher', 'ally');

  await call('eleonore', 'move', { zone: 'salon', x: 0, z: 2, yaw: Math.PI });
  await hostWait(() => window.__NOCTURNE__.net.state.players.eleonore.zone === 'salon');
  await pages.eleonore.evaluate(() => { const n = window.__NOCTURNE__.net; n.npcTalk('mathilde', 'm_house'); n.npcTalk('mathilde', 'm_camille'); n.npcTalk('mathilde', 'm_isabelle_letter'); n.npcTalk('mathilde', 'm_mercy'); });
  await npcStance('mathilde', 'redeemed');
  await call('eleonore', 'move', { zone: 'kitchen', x: 0, z: 2, yaw: Math.PI });
  await hostWait(() => window.__NOCTURNE__.net.state.players.eleonore.zone === 'kitchen');
  await pages.eleonore.evaluate(() => { const n = window.__NOCTURNE__.net; n.npcTalk('rose', 'r_comfort'); n.npcTalk('rose', 'r_give_antidote'); });
  await npcStance('rose', 'ally'); await flag('rose_cured');

  console.log('— 5. 第三章：密仪厅追猎 → 四音锁（逃杀计时内） → 第四章 —');
  await call('eleonore', 'move', { zone: 'crypt', x: 0, z: 8.3, yaw: Math.PI });
  await hostWait(() => window.__NOCTURNE__.net.state.chapter >= 3 && window.__NOCTURNE__.net.state.hunt?.active === true);
  // 追猎计时内先救出皮埃尔与卡米耶——一旦解开四音锁，未救者会随密仪厅一同沉没
  await pages.eleonore.evaluate(() => { const n = window.__NOCTURNE__.net; n.npcTalk('pierre', 'p_who'); n.npcTalk('pierre', 'p_hint'); n.npcTalk('pierre', 'p_free_key'); });
  await call('seraphine', 'move', { zone: 'crypt', x: 0, z: 5.0, yaw: Math.PI });
  await pages.seraphine.evaluate(() => { const n = window.__NOCTURNE__.net; n.npcTalk('camille', 'c_name'); n.npcTalk('camille', 'c_truth'); n.npcTalk('camille', 'c_musicbox'); n.npcTalk('camille', 'c_locket'); n.npcTalk('camille', 'c_seraphine'); });
  await hostWait(() => window.__NOCTURNE__.net.state.flags.pierre_saved === true && window.__NOCTURNE__.net.state.flags.camille_awake === true, null, 5000);
  // 朱利安在追猎开始后立刻解开四音锁（模拟队伍配合）
  await call('julien', 'solvePuzzle', 'p_crypt_lock', [3, 1, 4, 2]);
  await hostWait(() => window.__NOCTURNE__.net.state.huntDone === true && window.__NOCTURNE__.net.state.chapter >= 4);
  await flag('crypt_lock_solved');

  await call('isaac', 'solvePuzzle', 'p_bell', { left: ['silver', 'iron'], right: ['copper', 'lead'] });
  await flag('bell_solved');

  console.log('— 6. 阵营改换与密约 —');
  await call('julien', 'changeFaction', 'vigil');
  await hostWait(() => window.__NOCTURNE__.net.state.players.julien.faction === 'vigil');
  await call('seraphine', 'changeFaction', 'unbound');
  await hostWait(() => window.__NOCTURNE__.net.state.players.seraphine.faction === 'unbound');
  await call('seraphine', 'changeFaction', 'red');
  await hostWait(() => window.__NOCTURNE__.net.state.players.seraphine.faction === 'red');
  await pages.eleonore.evaluate(() => { const n = window.__NOCTURNE__.net; n.makePact('seraphine', 'ally'); n.makePact('julien', 'ally'); });
  await pages.seraphine.evaluate(() => window.__NOCTURNE__.net.makePact('eleonore', 'ally'));
  await pages.isaac.evaluate(() => window.__NOCTURNE__.net.makePact('julien', 'ally'));
  await pages.julien.evaluate(() => window.__NOCTURNE__.net.makePact('isaac', 'ally'));
  await pages.eleonore.waitForTimeout(600);

  console.log('— 7. 终局：夜莺审判 UI（艾莉诺）→ 其他三人提交 → 破晓 —');
  await pages.eleonore.evaluate(() => window.__NOCTURNE__.handleInteract({ kind: 'final', id: 'final_altar', label: '终坛' }));
  await pages.eleonore.waitForSelector('.final-panel', { timeout: 6000 });
  await pages.eleonore.waitForTimeout(350);
  await take('eleonore', 'e2e_final_ui.png');
  for (let qi = 0; qi < 5; qi++) { await pages.eleonore.click(`.trial-opt[data-q="${qi}"][data-a="${TRIAL[qi]}"]`); await pages.eleonore.waitForTimeout(60); }
  await pages.eleonore.click('.final-choice-card[data-choice="dawn"]'); await pages.eleonore.waitForTimeout(100);
  await pages.eleonore.click('.contingency-card[data-cont="none"]'); await pages.eleonore.waitForTimeout(100);
  assert.equal(await pages.eleonore.locator('#final-submit-btn').isDisabled(), false);
  await pages.eleonore.click('#final-submit-btn');
  await pages.eleonore.waitForSelector('.final-submitted', { timeout: 6000 });
  await pages.eleonore.waitForTimeout(300);
  await take('eleonore', 'e2e_final_waiting.png');
  assert.equal(await pages.eleonore.locator('#final-force-btn').count(), 1, 'host should see force-resolve button');
  assert.equal(await pages.eleonore.locator('.ending-screen').count(), 0, 'should not resolve before all submit');

  await call('julien', 'submitFinal', { answers: TRIAL, choice: 'dawn', contingency: 'none' });
  await call('seraphine', 'submitFinal', { answers: TRIAL, choice: 'silence', contingency: 'none' });
  await call('isaac', 'submitFinal', { answers: TRIAL, choice: 'dawn', contingency: 'none' });
  for (const role of ROLES) await pages[role].waitForSelector('.ending-screen', { timeout: 15000 });
  await pages.eleonore.waitForTimeout(900);
  const summary = await pages.eleonore.evaluate(() => { const s = window.__NOCTURNE__.net.state; return { phase: s.phase, endingId: s.endingId, records: s.dossier?.records?.map((r) => ({ role: r.roleId, present: r.present, title: r.endingTitle, status: r.status, epi: r.epilogue.length, stat: r.statement.length, act: r.actions.length })), metrics: s.dossier?.metrics }; });
  console.log('ENDING:', summary.endingId, summary.records?.map((r) => `${r.role}:${r.title}(${r.act}条)`).join(' / '));
  assert.equal(summary.phase, 'ended'); assert.equal(summary.endingId, 'dawn'); assert.equal(summary.records.length, 4);
  for (const r of summary.records) { assert.equal(r.present, true, r.role + ' present'); assert.ok(r.epi >= 2 && r.stat >= 4 && r.act >= 3, r.role + ' dossier completeness'); }
  assert.equal(await pages.eleonore.locator('.record-tab').count(), 4);
  const fullText = await pages.eleonore.locator('.ending-screen').innerText();
  assert.ok(!fullText.includes('undefined'), 'ending screen must not contain undefined');
  assert.ok(fullText.includes('破晓之钟'));
  await pages.eleonore.evaluate(() => window.scrollTo(0, 0));
  await pages.eleonore.evaluate(() => { const el = document.querySelector('.ending-screen'); el.scrollTop = 0; });
  await take('eleonore', 'e2e_ending_top.png');
  // 记录面板截图 + 逐个角色标签检查
  await pages.eleonore.evaluate(() => { const el = document.querySelector('.ending-screen'); const tabs = document.querySelector('#record-tabs'); el.scrollTop = tabs.offsetTop - 20; });
  await pages.eleonore.waitForTimeout(250);
  await take('eleonore', 'e2e_ending_record_eleonore.png');
  for (const role of ['julien', 'seraphine', 'isaac']) {
    await pages.eleonore.click(`.record-tab[data-record="${role}"]`);
    await pages.eleonore.waitForTimeout(250);
    const stmt = await pages.eleonore.locator('.statement-block').innerText();
    assert.ok(stmt.length > 100, role + ' statement long enough');
    assert.ok((await pages.eleonore.locator('.statement-block p').count()) >= 4, role + ' statement paragraphs');
    if (role === 'julien') await take('eleonore', 'e2e_ending_record_julien.png');
  }
  // 下载 JSON 与 HTML 卷宗
  await pages.eleonore.evaluate(() => { const el = document.querySelector('.ending-screen'); const btn = document.querySelector('#ending-download-json'); el.scrollTop = btn.getBoundingClientRect().top + el.scrollTop - 300; });
  await pages.eleonore.waitForTimeout(200);
  const [dlJson] = await Promise.all([pages.eleonore.waitForEvent('download', { timeout: 10000 }), pages.eleonore.click('#ending-download-json')]);
  const jsonPath = path.join(SAVES, 'e2e-export-dossier.json'); await dlJson.saveAs(jsonPath);
  const exported = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  assert.equal(exported.dossier.records.length, 4); assert.equal(exported.dossier.ending.id, 'dawn');
  const [dlHtml] = await Promise.all([pages.eleonore.waitForEvent('download', { timeout: 20000 }), pages.eleonore.click('#ending-download-html')]);
  const htmlPath = path.join(SAVES, 'e2e-export-dossier.html'); await dlHtml.saveAs(htmlPath);
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.ok(html.length > 60000 && html.includes('破晓之钟') && html.includes('自我陈述') && html.includes('朱利安'));
  console.log('exports saved:', fs.statSync(jsonPath).size, fs.statSync(htmlPath).size);
  await pages.eleonore.evaluate(() => { const el = document.querySelector('.ending-screen'); el.scrollTop = el.scrollHeight; });
  await pages.eleonore.waitForTimeout(200);
  await take('eleonore', 'e2e_ending_bottom.png');

  console.log('— 8. 校验服务器归档与全部页面状态 —');
  for (const role of ROLES) {
    const info = await pages[role].evaluate(() => ({ ending: window.__NOCTURNE__.net.state.endingId, hasEnding: !!document.querySelector('.ending-screen'), tabs: document.querySelectorAll('.record-tab').length }));
    assert.equal(info.ending, 'dawn'); assert.ok(info.hasEnding); assert.equal(info.tabs, 4);
  }
  const files = fs.readdirSync(SAVES).filter((f) => f.startsWith(code) && f.endsWith('.json'));
  console.log('server archive files:', files);
  assert.ok(files.length >= 1, 'server should save dossier JSON into saves/');
  console.log('\nE2E RESULT: PASS');
  console.log('page errors:', logs.length ? logs.join('\n') : 'none');
  assert.equal(logs.length, 0, 'no console/page errors expected');
} catch (err) {
  console.error('\nE2E FAILED:', err.message);
  if (logs.length) console.error('LOGS:\n' + logs.join('\n'));
  for (const role of Object.keys(pages)) {
    try { await take(role, `e2e_fail_${role}.png`); } catch {}
  }
  try { console.error('host state snippet:', await pages.eleonore.evaluate(() => { const s = window.__NOCTURNE__.net.state; return { chapter: s.chapter, solved: Object.keys(s.solved || {}), flags: s.flags, errors: document.body.innerText.slice(-500) }; })); } catch {}
  process.exitCode = 1;
} finally {
  await browser.close();
}
