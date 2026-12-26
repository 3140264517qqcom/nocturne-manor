// 核心逻辑回归测试：完整四角色流程 + 各结局分支。
import assert from 'node:assert/strict';
import {
  ROLE_ORDER, ROLES, FACTIONS, PUZZLES, NPCS, FINAL_CHOICES, TRIAL_QUESTIONS, ENDINGS, DOCUMENTS, validatePuzzle,
} from '../shared/content.js';
import * as E from '../shared/engine.js';

let passed = 0;
function ok(cond, msg) {
  assert.ok(cond, msg);
  passed++;
}
function eq(a, b, msg) {
  assert.equal(a, b, msg);
  passed++;
}

function newGame() {
  const state = E.makeInitialState('TEST');
  for (const role of ROLE_ORDER) {
    const r = E.addPlayer(state, { role, name: ROLES[role].name, clientId: 'client_' + role });
    ok(r.ok, 'addPlayer ' + role);
  }
  ok(E.startGame(state, state.hostRole).ok, 'startGame');
  return state;
}

function go(state, role, zone) {
  const r = E.movePlayer(state, role, { zone });
  ok(r.ok, `move ${role} -> ${zone}: ${r.error || ''}`);
  return r;
}

function solve(state, role, id, answer) {
  const r = E.attemptPuzzle(state, role, id, answer);
  ok(r.ok, `solve ${id} by ${role}: ${r.error || ''}`);
  return r;
}

function talk(state, role, npc, topic) {
  const r = E.talkNpc(state, role, npc, topic);
  ok(r.ok, `talk ${npc}/${topic} by ${role}: ${r.error || ''}`);
  return r;
}

function answerAllCorrect() {
  return TRIAL_QUESTIONS.map((q) => q.answer);
}

function answerAllWrong() {
  return TRIAL_QUESTIONS.map((q) => q.options.find((o) => o.id !== q.answer).id);
}

function setupToFinal({ skipAllies = false } = {}) {
  const s = newGame();
  go(s, 'eleonore', 'hall');
  eq(s.chapter, 1, 'chapter 1 on entering hall');
  ok(s.events.some((e) => e.kind === 'jumpscare' && e.variant === 'hall'), 'hall jumpscare emitted');

  // 门厅钟 + 书房书 + 晚宴座次
  go(s, 'julien', 'study');
  solve(s, 'isaac', 'p_clock', { hour: 11, minute: 47 });
  solve(s, 'julien', 'p_books', ['nightingale', 'rose', 'bell', 'key']);
  ok(!!s.items.half_key_top && !!s.items.half_key_teeth && !!s.items.cellar_key, 'two key halves combine into cellar key');
  go(s, 'seraphine', 'dining');
  solve(s, 'seraphine', 'p_dining', { 1: 'adrien', 2: 'mathilde', 3: 'auguste', 4: 'camille', 5: 'isabelle', 6: 'faucher' });
  ok(!!s.items.bedroom_key, 'bedroom key from dining puzzle');

  // 先上楼：画廊、闺房、主卧
  go(s, 'eleonore', 'landing');
  go(s, 'seraphine', 'gallery');
  solve(s, 'seraphine', 'p_gallery', ['celeste', 'isabelle', 'henri', 'annette', 'adrien']);
  ok(!!s.evidence.echo_ash, 'echo ash gained');
  ok(!!s.items.east_wing_key, 'east wing key gained');
  go(s, 'seraphine', 'camille_room');
  solve(s, 'seraphine', 'p_musicbox', [5, 3, 6, 4, 2, 5]);
  ok(!!s.items.camille_locket && !!s.docsRead.lullaby_sheet, 'locket + lullaby from music box');
  go(s, 'julien', 'count_bedroom');
  solve(s, 'julien', 'p_mirror', '1776');
  ok(!!s.items.isabelle_letter && !!s.docsRead.count_diary, 'isabelle letter and diary from mirror');

  // 蒸馏室 + 教堂
  go(s, 'isaac', 'stillroom');
  solve(s, 'isaac', 'p_alchemy', ['willow', 'poppy', 'silver']);
  ok(!!s.items.antidote, 'antidote crafted');
  go(s, 'eleonore', 'church');
  solve(s, 'eleonore', 'p_church', { shift: 3 });
  talk(s, 'eleonore', 'auguste', 'a_parish');
  talk(s, 'eleonore', 'auguste', 'a_camille');
  talk(s, 'eleonore', 'auguste', 'a_register');
  ok(!!s.evidence.echo_vow, 'echo vow gained from Auguste');
  if (!skipAllies) {
    talk(s, 'eleonore', 'auguste', 'a_promise');
    eq(s.npcs.auguste.stance, 'ally', 'auguste ally');
  }

  // 第二章：地窖 → 铜管 → 停尸间 → 尸检
  go(s, 'eleonore', 'kitchen');
  go(s, 'eleonore', 'cellar');
  eq(s.chapter, 2, 'chapter 2 on cellar enter');
  solve(s, 'isaac', 'p_pipes', [1, 2, 0, 3, 0, 0, 0, 0, 1]);
  go(s, 'eleonore', 'morgue');
  solve(s, 'eleonore', 'p_autopsy', ['poison', 'blue_nails', 'autopsy_report', 'marthe']);
  ok(!!s.evidence.echo_blood, 'echo blood gained');
  if (!skipAllies) {
    talk(s, 'eleonore', 'faucher', 'f_patient');
    talk(s, 'eleonore', 'faucher', 'f_autopsy_show');
    talk(s, 'eleonore', 'faucher', 'f_absolve');
    eq(s.npcs.faucher.stance, 'ally', 'faucher ally');
  }

  // 玛蒂尔德：释怀
  if (!skipAllies) {
    go(s, 'eleonore', 'salon');
    talk(s, 'eleonore', 'mathilde', 'm_house');
    talk(s, 'eleonore', 'mathilde', 'm_camille');
    talk(s, 'eleonore', 'mathilde', 'm_isabelle_letter');
    talk(s, 'eleonore', 'mathilde', 'm_mercy');
    eq(s.npcs.mathilde.stance, 'redeemed', 'mathilde redeemed');
    go(s, 'eleonore', 'kitchen');
    talk(s, 'eleonore', 'rose', 'r_comfort');
    talk(s, 'eleonore', 'rose', 'r_give_antidote');
    eq(s.npcs.rose.stance, 'ally', 'rose ally after antidote');
    ok(!!s.flags.rose_cured, 'rose cured');
  }

  // 回地窖，进入密仪厅触发追猎
  go(s, 'eleonore', 'kitchen');
  go(s, 'eleonore', 'cellar');
  go(s, 'eleonore', 'crypt');
  ok(s.hunt.active, 'hunt started on entering crypt');
  eq(s.chapter, 3, 'chapter 3 after crypt');
  ok(s.events.some((e) => e.kind === 'jumpscare' && e.variant === 'crypt'), 'crypt jumpscare');

  talk(s, 'eleonore', 'pierre', 'p_who');
  talk(s, 'eleonore', 'pierre', 'p_hint');
  if (!skipAllies) {
    talk(s, 'eleonore', 'pierre', 'p_free_key');
    ok(!!s.flags.pierre_saved, 'pierre saved with cage key');
  }
  go(s, 'seraphine', 'crypt');
  talk(s, 'seraphine', 'camille', 'c_name');
  talk(s, 'seraphine', 'camille', 'c_truth');
  if (!skipAllies) talk(s, 'seraphine', 'camille', 'c_musicbox');
  talk(s, 'seraphine', 'camille', 'c_locket');
  if (!skipAllies) talk(s, 'seraphine', 'camille', 'c_seraphine');

  // 在追猎计时内解开四音锁
  solve(s, 'julien', 'p_crypt_lock', [3, 1, 4, 2]);
  eq(s.chapter, 4, 'chapter 4 after crypt lock');
  eq(s.huntDone, true, 'huntDone');
  eq(s.hunt.active, false, 'hunt inactive');
  go(s, 'eleonore', 'bell_tower');
  solve(s, 'isaac', 'p_bell', { left: ['silver', 'iron'], right: ['copper', 'lead'] });
  ok(!!s.flags.bell_solved, 'bell solved');
  return s;
}

function submit(s, role, choice, contingency = 'none', answers = answerAllCorrect()) {
  const r = E.submitFinal(s, role, { answers, choice, contingency });
  ok(r.ok, `submit ${role} ${choice}: ${r.error || ''}`);
  return r;
}

// ───────── 1. 全部谜题标准答案校验 ─────────
const validators = {
  p_clock: { hour: 11, minute: 47 },
  p_books: ['nightingale', 'rose', 'bell', 'key'],
  p_dining: { 1: 'adrien', 2: 'mathilde', 3: 'auguste', 4: 'camille', 5: 'isabelle', 6: 'faucher' },
  p_alchemy: ['willow', 'poppy', 'silver'],
  p_gallery: ['celeste', 'isabelle', 'henri', 'annette', 'adrien'],
  p_musicbox: [5, 3, 6, 4, 2, 5],
  p_mirror: '1776',
  p_church: { shift: 3 },
  p_pipes: [1, 2, 0, 3, 0, 0, 0, 0, 1],
  p_autopsy: ['poison', 'blue_nails', 'autopsy_report', 'marthe'],
  p_crypt_lock: [3, 1, 4, 2],
  p_bell: { left: ['silver', 'iron'], right: ['copper', 'lead'] },
  p_safe: '7409',
  p_crate: ['moon', 'bell', 'key', 'flame'],
  p_well: ['rose', 'bell', 'moon', 'key'],
};
eq(Object.keys(validators).length, Object.keys(PUZZLES).length, 'all puzzles covered');
for (const [id, ans] of Object.entries(validators)) {
  ok(validatePuzzle(id, ans, {}, 'eleonore'), 'valid answer for ' + id);
  ok(!validatePuzzle(id, { hour: 1, minute: 2 }, {}, 'eleonore'), 'invalid rejected for ' + id);
}

// ───────── 2. 完整四角色真结局路线 ─────────
{
  const s = setupToFinal();
  eq(s.npcs.mathilde.stance, 'redeemed');
  eq(s.npcs.auguste.stance, 'ally');
  eq(s.npcs.faucher.stance, 'ally');
  eq(s.npcs.rose.stance, 'ally');
  eq(s.npcs.pierre.stance, 'ally');
  eq(s.npcs.camille.stance, 'awake');
  ok(!!(s.evidence.echo_ash && s.evidence.echo_blood && s.evidence.echo_vow), 'all three echoes present');
  ok(Object.keys(s.solved).length >= 11, '11+ puzzles solved');
  // 阵营切换 + 同盟密约
  ok(E.changeFaction(s, 'julien', 'vigil').ok);
  ok(E.changeFaction(s, 'seraphine', 'unbound').ok);
  ok(E.changeFaction(s, 'seraphine', 'red').ok); // 改换两次也允许
  ok(E.makePact(s, 'eleonore', 'seraphine', 'ally').ok);
  ok(E.makePact(s, 'seraphine', 'eleonore', 'ally').ok);
  ok(E.makePact(s, 'isaac', 'julien', 'ally').ok);
  ok(E.makePact(s, 'julien', 'isaac', 'ally').ok);
  let res = submit(s, 'eleonore', 'dawn');
  ok(!res.resolved, 'not resolved before all submit');
  res = submit(s, 'julien', 'dawn');
  res = submit(s, 'seraphine', 'silence');
  ok(!res.resolved, 'still waiting for isaac');
  res = submit(s, 'isaac', 'dawn');
  ok(res.resolved, 'auto resolves on final submission');
  eq(s.phase, 'ended');
  eq(s.endingId, 'dawn', 'best ending dawn');
  const d = s.dossier;
  eq(d.records.length, 4);
  for (const r of d.records) {
    ok(r.present, 'record present ' + r.roleId);
    ok(r.epilogue.length >= 2, 'epilogue exists ' + r.roleId);
    ok(r.statement.length >= 4, 'self statement exists ' + r.roleId);
    ok(r.actions.length >= 3, 'action log exists ' + r.roleId);
    ok(r.endingTitle && r.status, 'outcome title/status ' + r.roleId);
    ok(r.portrait.startsWith('assets/'), 'portrait path ' + r.roleId);
  }
  eq(d.metrics.truth, 5, 'truth 5');
  eq(d.ending.id, 'dawn');
  ok(d.timeline.length > 20, 'timeline long');
  console.log('DAWN summary:', d.ending.title, '| truth', d.metrics.truth, '| allies', d.metrics.allyNames.join('+'), '| votes', JSON.stringify(d.metrics.votes));
  console.log('Sample statement (Eleonore):', d.records[0].statement.slice(0, 2).join(' / '));
}

// ───────── 3. 其他结局分支 ─────────
{
  const s = setupToFinal();
  submit(s, 'eleonore', 'rite'); submit(s, 'julien', 'rite'); submit(s, 'seraphine', 'rite');
  const res = submit(s, 'isaac', 'rite');
  ok(res.resolved); eq(s.endingId, 'crimson', 'rite -> crimson');
  eq(s.dossier.records.length, 4);
}
{
  const s = setupToFinal();
  submit(s, 'eleonore', 'crown'); submit(s, 'julien', 'crown'); submit(s, 'seraphine', 'crown');
  submit(s, 'isaac', 'crown');
  eq(s.endingId, 'iron', 'crown -> iron');
}
{
  const s = setupToFinal();
  submit(s, 'eleonore', 'flee'); submit(s, 'julien', 'flee'); submit(s, 'seraphine', 'flee');
  submit(s, 'isaac', 'flee');
  eq(s.endingId, 'fog', 'flee -> fog');
}
{
  const s = setupToFinal();
  submit(s, 'eleonore', 'burn'); submit(s, 'julien', 'burn'); submit(s, 'seraphine', 'burn');
  submit(s, 'isaac', 'burn');
  eq(s.endingId, 'red_dawn', 'prepared burn -> red_dawn');
}
{
  const s = setupToFinal({ skipAllies: true });
  // 未救任何人的焚庄
  submit(s, 'eleonore', 'burn'); submit(s, 'julien', 'burn'); submit(s, 'seraphine', 'burn');
  submit(s, 'isaac', 'burn');
  eq(s.endingId, 'red_night', 'unprepared burn -> red_night');
  ok(s.dossier.metrics.allyCount === 0, 'no allies in red_night variant');
}
{
  const s = setupToFinal({ skipAllies: true });
  const wrong = answerAllWrong();
  submit(s, 'eleonore', 'silence', 'none', wrong); submit(s, 'julien', 'silence', 'none', wrong);
  submit(s, 'seraphine', 'silence', 'none', wrong);
  submit(s, 'isaac', 'silence', 'none', wrong);
  eq(s.endingId, 'ashes', 'unprepared silence -> ashes');
  eq(s.metrics.truth, 0, 'truth 0');
}

// ───────── 4. 背叛、反杀、殉道与阵营加权 ─────────
{
  const s = setupToFinal();
  ok(E.makePact(s, 'isaac', 'eleonore', 'betray').ok);
  ok(E.makePact(s, 'eleonore', 'julien', 'ally').ok);
  submit(s, 'eleonore', 'silence', 'preempt');
  submit(s, 'julien', 'dawn', 'none');
  submit(s, 'seraphine', 'silence', 'none');
  const r = submit(s, 'isaac', 'crown', 'none');
  ok(r.resolved);
  const d = s.dossier;
  const eRecord = d.records.find((x) => x.roleId === 'eleonore');
  const iRecord = d.records.find((x) => x.roleId === 'isaac');
  ok(eRecord.tags.includes('反杀成功'), 'Eleonore gets counter-kill tag');
  ok(iRecord.tags.includes('背叛未遂'), 'Isaac gets failed betrayal tag');
  eq(s.metrics.voteBreakdown.isaac.total, 0, 'countered traitor vote nullified');
  ok(iRecord.statement.some((p) => p.includes('背叛')), 'traitor statement mentions betrayal');
  ok(eRecord.statement.some((p) => p.includes('先发制人')), 'counter statement mentions preempt');
  console.log('Counter test ending:', s.endingId, 'votes', JSON.stringify(d.metrics.votes), 'loyalty', d.metrics.loyalty);
}
{
  const s = setupToFinal();
  ok(E.makePact(s, 'seraphine', 'julien', 'ally').ok);
  submit(s, 'eleonore', 'dawn', 'none');
  submit(s, 'julien', 'dawn', 'none');
  submit(s, 'seraphine', 'dawn', 'martyr');
  submit(s, 'isaac', 'dawn', 'none');
  const r = s.dossier.records.find((x) => x.roleId === 'seraphine');
  ok(r.sacrificed, 'martyr status applied');
  ok(r.epilogue[0].includes('摇篮曲'), 'sacrifice epilogue present');
  eq(s.endingId, 'dawn', 'martyr dawn');
  console.log('Martyr record:', r.endingTitle, '|', r.status);
}

// ───────── 5. 追猎机制：格挡、反杀、倒地、团灭 ─────────
{
  const s = newGame();
  go(s, 'eleonore', 'hall');
  solve(s, 'isaac', 'p_clock', { hour: 11, minute: 47 });
  solve(s, 'julien', 'p_books', ['nightingale', 'rose', 'bell', 'key']);
  go(s, 'eleonore', 'cellar');
  solve(s, 'isaac', 'p_pipes', [1, 2, 0, 3, 0, 0, 0, 0, 1]);
  go(s, 'eleonore', 'morgue');
  solve(s, 'eleonore', 'p_autopsy', ['poison', 'blue_nails', 'autopsy_report', 'marthe']);
  go(s, 'eleonore', 'church');
  solve(s, 'eleonore', 'p_church', { shift: 3 });
  talk(s, 'eleonore', 'auguste', 'a_parish');
  talk(s, 'eleonore', 'auguste', 'a_register');
  E.grantEvidence(s, 'julien', 'echo_ash', { silent: true });
  go(s, 'eleonore', 'crypt');
  ok(s.hunt.active);
  // 所有人进入 crypt，靠近守夜人
  for (const role of ROLE_ORDER) {
    if (role !== 'eleonore') {
      // 测试直接放置（正常游戏通过门）
      s.players[role].zone = 'crypt';
    }
    s.players[role].x = 2 + ROLE_ORDER.indexOf(role) * 0.4;
    s.players[role].z = 4;
  }
  const now0 = Date.now();
  // 推进直到第一次 windup
  let now = now0;
  for (let i = 0; i < 100 && !s.hunt.windup; i++) {
    now += 200;
    E.tickHunt(s, now);
  }
  ok(!!s.hunt.windup, 'warden starts windup');
  const target = s.hunt.windup.target;
  ok(E.guardWindup(s, target, s.hunt.windup.id).ok, 'guardWindup accepted');
  now = Math.max(now, s.hunt.windup.at) + 50;
  E.tickHunt(s, now);
  ok(s.hunt.warden.stunnedUntil > now, 'guarded -> warden stunned');
  ok(s.players[target].guardWindupId === null, 'guard cleared');
  const g = E.guardWindup;
  ok(E.counterWarden(s, target).ok, 'counter accepted after guard');
  ok(s.hunt.warden.dormantUntil > now, 'warden dormant after counter');
  ok(s.log.some((l) => l.actor === target && l.type === 'counter'), 'counter logged');
  // 再等到醒来后，让所有人被打倒（不格挡）
  s.players[target].zone = 'morgue'; // 测试错误：追猎时禁止离开地下室以外，但可以让一人在其他地下室
  // 把所有人放回 crypt 近处，集中模拟
  for (const role of ROLE_ORDER) {
    s.players[role].zone = 'crypt'; s.players[role].x = 2; s.players[role].z = 4; s.players[role].downed = false; s.players[role].hp = 100;
  }
  now = s.hunt.warden.dormantUntil + 100;
  for (let i = 0; i < 900 && s.phase === 'playing'; i++) {
    now += 200;
    E.tickHunt(s, now);
  }
  eq(s.phase, 'ended', 'all downed ends game');
  eq(s.endingId, 'longnight', 'all downed -> longnight');
  eq(s.dossier.records.length, 4);
  ok(s.dossier.records.every((r) => r.epilogue.length >= 2), 'longnight dossier complete');
  console.log('Hunt test ended:', s.endingId, 'at ticks, kills', s.hunt.kills, 'hits', s.hunt.hits);
}

// ───────── 6. 未至者记录 & 单人流程 ─────────
{
  const s = E.makeInitialState('SOLO');
  E.addPlayer(s, { role: 'seraphine', name: '独行者', clientId: 'solo' });
  ok(E.startGame(s, 'seraphine').ok);
  go(s, 'seraphine', 'hall');
  E.resolveEnding(s, 'fog');
  eq(s.dossier.records.length, 4, 'solo dossier still has 4 records');
  const absent = s.dossier.records.filter((r) => !r.present);
  eq(absent.length, 3, 'three absent records');
  ok(absent.every((r) => r.statement.length >= 2 && r.actions[0].type === '缺席'), 'absent statements + action placeholder');
  console.log('Solo fog dossier present:', s.dossier.records.filter((r) => r.present).map((r) => r.name).join(','));
}

// ───────── 7. publicState 隐藏密约 ─────────
{
  const s = setupToFinal();
  E.makePact(s, 'isaac', 'julien', 'betray');
  const pub = E.publicState(s, 'julien');
  eq(pub.secretPacts.length, 0, 'secretPacts hidden');
  eq(pub.myPacts.length, 0, 'target does not see plots against them');
  ok(pub.log.every((l) => !l.hidden), 'hidden logs not leaked');
  const pub2 = E.publicState(s, 'isaac');
  eq(pub2.myPacts.length, 1, 'owner sees own pact');
}

console.log(`\nALL CORE TESTS PASSED — ${passed} assertions`);
