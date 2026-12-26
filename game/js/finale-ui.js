// 终局：夜莺审判（五问）+ 终局抉择 + 底牌、房主提前敲钟、终局卷宗与下载。
import {
  ROLES, ROLE_ORDER, FACTIONS, TRIAL_QUESTIONS, FINAL_CHOICES, FINAL_CHOICE_ORDER, CONTINGENCIES, ENDINGS, CHAPTERS,
} from '../../shared/content.js';
import { createModal, esc, $, $$, assetUrl, portraitStyle, factionOf, downloadText } from './ui-core.js';
import { audio } from './audio.js';
import { toast } from './fx.js';

function eligibleRoles(s) {
  return ROLE_ORDER.filter((r) => s.players?.[r] && s.players[r].connected !== false && !s.players[r].downed);
}

export function openFinalPanel({ net, onClose }) {
  let answers = TRIAL_QUESTIONS.map(() => null);
  let choice = null;
  let contingency = 'none';
  let armed = false;
  let selectedQ = 0;
  const modal = createModal('final-panel', '', {
    tag: 'final',
    onMount(panel, close, entry) {
      const render = () => {
        const s = net.state; if (!s) return;
        if (s.phase === 'ended') { close('ended'); return; }
        const you = net.you; const submitted = !!s.finalSubmissions?.[you];
        const elig = eligibleRoles(s); const subs = elig.filter((r) => s.finalSubmissions?.[r]).length;
        if (submitted) {
          const isHost = !!s.players?.[you]?.isHost;
          const waitingOthers = elig.length - subs;
          panel.innerHTML = `<div class="modal-head"><div><div class="kicker">THE THIRTEENTH TOLL</div><div class="modal-title">夜莺审判 · 抉择已封存</div></div><button class="icon-btn modal-close" data-modal-close>×</button></div>
            <div class="modal-body"><div class="final-submitted">
              <div class="kicker">YOUR VERDICT IS SEALED</div><h3>你的终局抉择已封存</h3>
              <p>票匣会一直锁到钟声落下。已有 <b style="color:var(--gold-2)">${subs} / ${elig.length}</b> 位可投票的宾客提交了终局抉择。</p>
              <p style="margin-top:8px">全部提交后，终局会自动揭晓。${isHost ? '你也可以作为房主提前敲响终钟——未提交者将视为弃权。' : '请等待其他宾客提交，或由房主提前敲响终钟。'}</p>
              <div class="huntlet" style="justify-content:center">${elig.map((r) => `<span class="pill ${s.finalSubmissions?.[r] ? 'teal' : ''}">${esc(s.players[r].name)} ${s.finalSubmissions?.[r] ? '· 已封存' : '· 思考中'}</span>`).join('')}</div>
            </div>
            ${isHost ? `<div style="text-align:center;margin-top:18px"><button class="btn ${armed ? 'btn-danger' : 'btn-primary'}" id="final-force-btn"><span>${armed ? '再点一次 · 未提交者视为弃权，敲响终钟' : '敲响终钟 · 提前揭晓结局'}</span><small>${armed ? 'THIS CANNOT BE UNDONE' : 'RING THE FINAL BELL'}</small></button></div>` : ''}
            <div class="final-waits">终局票会被以下因素加权：当前阵营与所选行动是否一致（+1）、背叛密约（+1，若被反杀则整票作废）、与同选择者的同盟密约（+1）、底牌「以己为祭」（+1）。夜莺审判的正确率与 NPC 盟友决定「破晓」「灰烬」「红莲破晓」等结局能否成立。</div>
            </div>
            <div class="modal-foot"><div class="spacer"></div><button class="btn btn-small" data-modal-close><span>回到钟楼 · 等钟声落下</span></button></div>`;
          $('#final-force-btn', panel)?.addEventListener('click', () => {
            if (!armed) { armed = true; render(); return; }
            net.forceResolve();
          });
          return;
        }
        // 表单
        const allAnswered = answers.every(Boolean);
        panel.innerHTML = `<div class="modal-head"><div><div class="kicker">THE THIRTEENTH TOLL · 终局</div><div class="modal-title">夜莺审判</div><div class="modal-sub">回答五个问题，选择你的终局行动与一张只有你自己知道的底牌。全部提交后，或由房主提前敲钟，钟声将落下。</div></div><button class="icon-btn modal-close" data-modal-close>×</button></div>
          <div class="modal-body">
            <div class="final-step-title"><span>I</span>夜莺审判 · 五问</div>
            ${TRIAL_QUESTIONS.map((q, qi) => `<div class="trial-q"><h4><i>Q${qi + 1}</i>${esc(q.q)}</h4><div class="trial-opts">${q.options.map((o) => `<button class="trial-opt ${answers[qi] === o.id ? 'selected' : ''}" data-q="${qi}" data-a="${o.id}"><b>${esc(o.label)}</b><small>${esc(o.sub || '')}</small></button>`).join('')}</div></div>`).join('')}
            <div class="final-step-title"><span>II</span>终局行动 <small style="font-size:12px;color:var(--muted);letter-spacing:0;font-family:var(--body)">（只选一项）</small></div>
            <div class="final-choice-grid">${FINAL_CHOICE_ORDER.map((id) => { const c = FINAL_CHOICES[id]; return `<button class="final-choice-card ${choice === id ? 'selected' : ''}" data-choice="${id}" style="--fc-color:${c.color}"><div class="fc-glyph">${c.glyph}</div><b>${esc(c.label)}</b><small>${esc(c.description)}</small><span class="fc-hint">${esc(c.alignHint)}</span></button>`; }).join('')}</div>
            ${choice ? `<div class="final-warning"><b>${esc(FINAL_CHOICES[choice].label)}：</b>${esc(FINAL_CHOICES[choice].detail)}</div>` : '<div class="final-wait-note" style="margin-top:10px;color:var(--muted);font-size:12.5px;line-height:1.7">先选一项终局行动。不同结局的成立条件不同——有些需要 NPC 站在你们这边，有些需要有人付出代价。</div>'}
            <div class="final-step-title"><span>III</span>你的底牌 <small style="font-size:12px;color:var(--muted);letter-spacing:0;font-family:var(--body)">（不公开，终局计票时揭晓）</small></div>
            <div class="contingency-row">${Object.values(CONTINGENCIES).map((c) => `<button class="contingency-card ${contingency === c.id ? 'selected' : ''}" data-cont="${c.id}"><span class="cg">${c.glyph}</span><span><b>${esc(c.label)}</b><small>${esc(c.description)}</small></span></button>`).join('')}</div>
            <div class="final-waits">提交后不可更改。所有未倒下的在线宾客都提交后，服务器会自动揭晓结局；房主也可以提前敲钟。同盟 / 背叛密约不需要在这里填写，它们会在计票时自动生效。</div>
          </div>
          <div class="modal-foot"><div class="foot-info">${allAnswered ? '五问已答完。' : `还剩 ${answers.filter((x) => !x).length} 个问题未答。`} ${choice ? `行动：${esc(FINAL_CHOICES[choice].label)}` : '尚未选择终局行动。'}</div><button class="btn btn-small" data-modal-close><span>暂时离开</span></button><button class="btn btn-primary" id="final-submit-btn" ${allAnswered && choice ? '' : 'disabled'}><span>封存我的终局抉择</span><small>SEAL YOUR VERDICT</small></button></div>`;
      };
      const onClick = (ev) => {
        const t = ev.target.closest('[data-q]');
        if (t) { const qi = Number(t.dataset.q); answers[qi] = t.dataset.a; audio.playSfx('pickup', 0.25); render(); return; }
        const c = ev.target.closest('[data-choice]');
        if (c) { choice = c.dataset.choice; audio.playSfx('pickup', 0.32); render(); return; }
        const ct = ev.target.closest('[data-cont]');
        if (ct) { contingency = ct.dataset.cont; audio.playSfx('pickup', 0.25); render(); return; }
        if (ev.target.closest('#final-submit-btn')) {
          const s = net.state;
          if (!answers.every(Boolean) || !choice) { toast('请先回答五个问题并选择终局行动。', 'warn'); return; }
          net.submitFinal({ answers: answers.slice(), choice, contingency });
          audio.playSfx('unlock', 0.55);
        }
      };
      panel.addEventListener('click', onClick);
      const onState = () => { if (panel.isConnected) { if (net.state?.phase === 'ended') { close('ended'); } else render(); } };
      net.addEventListener('state', onState);
      entry.onClose = () => { net.removeEventListener('state', onState); if (onClose) onClose(); };
      render();
    },
  });
  return modal;
}

// ───────────── 终局卷宗 ─────────────
function renderTags(tags) {
  return (tags || []).map((t) => `<span class="record-tag ${/背叛|反杀|未遂|失败|陨落|以己为祭/.test(t) ? 'red' : /盟友|施救|幸存|生还|破晓|净火/.test(t) ? 'teal' : 'gold'}">${esc(t)}</span>`).join('');
}

function voteSummary(rec) {
  if (!rec.vote) {
    if (rec.submission) return `选择了「${esc(rec.submission.choiceLabel)}」，底牌「${esc(rec.submission.contingencyLabel)}」；但这一票未能计入最终计票。`;
    return '没有提交终局抉择。';
  }
  const v = rec.vote; const pieces = [];
  if (v.betrayal) pieces.push('背叛密约 +1');
  if (v.alliance) pieces.push('同盟密约 +1');
  if (v.faction) pieces.push('阵营一致 +1');
  if (v.martyr) pieces.push('以己为祭 +1');
  return `行动：「<b>${esc(FINAL_CHOICES[v.choice]?.label || v.choice)}</b>」　底牌：「${esc(CONTINGENCIES[v.contingency]?.label || v.contingency)}」<br>计票权重：<b>${v.total}</b>（基础 1${pieces.length ? ' + ' + pieces.join(' + ') : ''}）${v.nulled ? `<br><span class="vote-null">你被对方「先发制人」反杀 —— 这一票整票作废。</span>` : ''}`;
}

function bondsHtml(rec) {
  const b = rec.bonds || {}; const rows = [];
  for (const a of b.allies || []) rows.push(`<div class="pact-item ${a.sameChoice ? 'ally' : ''}">与 <b>${esc(a.name)}</b> 的同盟密约 · ${a.sameChoice ? '终局投向了同一边，各 +1 票' : '终局各走各路，未产生同盟加权'}</div>`);
  for (const x of b.betrayalsMade || []) rows.push(`<div class="pact-item ${x.countered ? '' : 'betray'}">背叛 <b>${esc(x.name)}</b> · ${x.countered ? '被「先发制人」反杀，票作废' : '未被察觉，多得一票'}</div>`);
  for (const x of b.betrayalsReceived || []) rows.push(`<div class="pact-item ${x.countered ? 'ally' : 'betray'}">被 <b>${esc(x.name)}</b> 背叛 · ${x.countered ? '你早有防备：先发制人，反杀成功' : '你没有防住这一刀'}</div>`);
  return rows.length ? `<div class="pact-reveal-list">${rows.join('')}</div>` : '<p class="puzzle-note" style="margin-top:8px">没有与任何同席者立下密约。一个人来，一个人把票投完。</p>';
}

export function recordFullHtml(rec, dossier, opts = {}) {
  const portrait = opts.portraitOverride || assetUrl(rec.portrait);
  const empty = !rec.present;
  const stats = rec.stats || {};
  const statBoxes = empty ? [] : [
    [stats.docs ?? 0, '份档案阅读'], [stats.puzzles ?? 0, '道亲手解谜'], [stats.firstSolves ?? 0, '道首解 / 关键解'],
    [stats.dialogues ?? 0, '次情感互动'], [stats.revives ?? 0, '次救起同伴'], [stats.counters ?? 0, '次反杀守夜人'],
    [stats.factionChanges ?? 0, '次阵营更替'], [stats.truthCorrect === null || stats.truthCorrect === undefined ? '—' : `${stats.truthCorrect}/5`, '夜莺审判答对'], [stats.alliesMade ?? 0, '份同盟密约'],
  ];
  return `<div class="record-hero"><div class="record-portrait-big" style="background-image:url('${portrait}')"></div>
    <div class="record-hero-text"><div class="rh-kicker">${empty ? 'ABSENT GUEST' : 'GUEST RECORD'} · ${esc(rec.latin || '')}</div><h2>${esc(rec.name)}</h2><div class="rh-sub">${esc(rec.epithet)}${empty ? ' · 空席' : ` · 末了立场：${esc(rec.factionName || '')}`}</div>
      <div class="rh-outcome">${esc(rec.endingTitle)}</div><div class="record-tags"><span class="record-tag gold">${esc(rec.status)}</span>${renderTags(rec.tags)}</div></div></div>
    <div class="record-section-title">专属结局</div><div class="record-epilogue">${rec.epilogue.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
    <div class="record-section-title">自我陈述</div><div class="statement-block">${rec.statement.map((p) => `<p>${esc(p)}</p>`).join('')}<div class="statement-sign">—— ${esc(rec.name)}${empty ? '' : '，于霜月十八日黎明'}</div></div>
    ${empty ? '' : `<div class="record-section-title">数据与终局票</div><div class="record-grid"><div class="stat-grid">${statBoxes.map(([n, l]) => `<div class="stat-box"><b>${esc(n)}</b><span>${esc(l)}</span></div>`).join('')}</div>
      <div><div class="record-vote">${voteSummary(rec)}</div><div class="record-section-title" style="margin-top:16px">密约解封</div>${bondsHtml(rec)}</div></div>`}
    <div class="record-section-title">行动记录 · ${empty ? '缺席' : `${(rec.actions || []).length} 条`}</div>
    <div class="action-log">${(rec.actions || []).map((a) => `<div class="action-item"><span class="at">${esc(a.t)}</span><span class="aty">${esc(a.type)}</span><span class="ate">${esc(a.text)}</span></div>`).join('')}</div>`;
}

function recordTabHtml(rec, active, you) {
  return `<button class="record-tab ${active ? 'active' : ''} ${rec.present ? '' : 'absent'}" data-record="${rec.roleId}">
    <span class="rt-portrait" style="${portraitStyle(rec.portrait)}"></span>
    <span><span class="rt-name">${esc(rec.present && rec.roleId === you ? rec.name + '（你）' : rec.present ? rec.name : ROLES[rec.roleId].name)}</span><span class="rt-role">${esc(rec.epithet)}</span><span class="rt-state">${esc(rec.present ? rec.endingTitle : '未至者的结局')}</span></span>
  </button>`;
}

function globalTruthHtml(d) {
  const m = d.metrics;
  return `<div class="record-section-title">夜莺审判 · 五问</div><div class="truth-table"><div class="truth-row head"><span>问题</span><span>正确答案</span><span>答对者 / 说明</span></div>${d.truthTable.map((t) => `<div class="truth-row"><span class="tq">${esc(t.q)}</span><span class="ta">${esc(t.correctAnswer)}</span><span class="te">${t.correctBy.length ? '答对：' + t.correctBy.map(esc).join('、') : '无人答对'}<br>${esc(t.explain)}</span></div>`).join('')}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px"><div><div class="record-section-title">密约解封</div>${d.pactsRevealed.length ? `<div class="pact-reveal-list">${d.pactsRevealed.map((x) => `<div class="pact-reveal-item ${x.kind === 'betray' ? 'betray' : ''} ${x.countered ? 'countered' : ''}"><b>${esc(x.fromName)}</b> ${x.kind === 'ally' ? '与' : '暗中立誓背叛'} <b>${x.toName}</b>${x.kind === 'ally' ? '立下同盟密约' : ''}。${x.countered ? ' —— 被对方先发制人，终局票作废。' : x.kind === 'betray' ? ' —— 未被察觉，终局票 +1。' : ''}</div>`).join('')}</div>` : '<p class="puzzle-note">没有人立下密约。至少在这一夜，大家把牌摊在了桌面上。</p>'}</div>
      <div><div class="record-section-title">终局计票</div><div class="record-vote">${Object.entries(m.votes || {}).filter(([, v]) => v > 0).map(([k, v]) => `${esc(FINAL_CHOICES[k]?.label || k)}：<b>${v}</b> 票`).join('　·　') || '无有效票'}<br>${m.winningChoiceLabel ? `计票领先：<b>${esc(m.winningChoiceLabel)}</b>` : ''}${m.tieBreak ? ` · ${esc(m.tieBreak)}` : ''}<br>忠诚值 <b>${m.loyalty}</b>　·　NPC 盟友 <b>${m.allyCount}</b> 位${m.allyNames?.length ? `（${m.allyNames.map(esc).join('、')}）` : ''}${m.huntFailed ? '　·　追猎失败：-1 真相 / -2 忠诚' : ''}</div></div></div>`;
}

export async function buildDossierDocument(dossier) {
  let css = '';
  try { css = await fetch('/game/css/style.css').then((r) => r.text()); } catch {}
  let hero = ''; try { hero = await fileToDataUrl(assetUrl(dossier.ending.art)); } catch {}
  const records = [];
  for (const rec of dossier.records) {
    let p = ''; try { p = await fileToDataUrl(assetUrl(rec.portrait)); } catch {}
    records.push(`<section class="record-panel" style="margin:22px 0"><div class="record-tab active" style="margin-bottom:14px;pointer-events:none"><span class="rt-portrait" style="background-image:url('${p}')"></span><span><span class="rt-name">${esc(rec.name)}</span><span class="rt-role">${esc(rec.epithet)}</span><span class="rt-state">${esc(rec.endingTitle)}</span></span></div>${recordFullHtml(rec, dossier, { portraitOverride: p })}</section>`);
  }
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(dossier.ending.title)} · 夜莺挽歌 终局卷宗</title><style>${css}\nhtml,body{overflow:auto!important;height:auto!important;background:#06070a!important;user-select:text!important}.ending-screen{position:static!important;overflow:visible!important}.wrap{width:min(1260px,94vw);margin:0 auto;padding:26px 0 60px}.record-panel{page-break-inside:avoid}</style></head><body><div class="ending-screen" style="--ending-color:${dossier.ending.color}"><div class="ending-hero" style="background-image:url('${hero}')"><div class="ending-hero-inner"><div class="ending-kicker">${esc(dossier.ending.kicker)}</div><div class="ending-title">${esc(dossier.ending.title)}</div><div class="ending-latin">${esc(dossier.ending.latin)}</div><div class="ending-sub">${esc(dossier.ending.subtitle)}</div><div class="ending-summary">${esc(dossier.ending.summary)}</div><div class="ending-epigraph">${esc(dossier.ending.epigraph)}</div></div></div><div class="wrap">${records.join('')}<div class="record-panel">${globalTruthHtml(dossier)}<div class="record-section-title">全局行动年表</div><div class="action-log">${(dossier.timeline || []).map((a) => `<div class="action-item ${a.hidden ? 'pact-reveal' : ''}"><span class="at">${esc(a.t)}</span><span class="aty">${esc(a.actorName)} · ${esc(a.type)}</span><span class="ate">${esc(a.text)}</span></div>`).join('')}</div></div><p class="ending-foot">《夜莺挽歌：黑棘庄园》· 房间 ${esc(dossier.roomCode)} · 生成于 ${new Date(dossier.generatedAt).toLocaleString('zh-CN')}<br>每个人的名字，都应当被完整地念出。</p></div></div></body></html>`;
}

async function fileToDataUrl(url) {
  const res = await fetch(url); if (!res.ok) throw new Error('fetch failed');
  const blob = await res.blob();
  return await new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(blob); });
}

export function showEnding(dossier, { net = null } = {}) {
  if (!dossier) return;
  const root = document.getElementById('global-modal');
  if (!root) return;
  root.classList.remove('hidden');
  root.innerHTML = '';
  const ending = dossier.ending;
  const you = net?.you;
  let activeRole = (you && dossier.records.some((r) => r.roleId === you && r.present)) ? you : (dossier.records.find((r) => r.present)?.roleId || dossier.records[0].roleId);
  const m = dossier.metrics;
  const totalVotes = Object.values(m.votes || {}).reduce((a, b) => a + b, 0) || 0;
  const html = `<div class="ending-screen" style="--ending-color:${ending.color}">
    <div class="ending-hero" style="background-image:url('${assetUrl(ending.art)}')"><div class="ending-hero-inner">
      <div class="ending-kicker">${esc(ending.kicker)} · ${esc(ending.latin)}</div>
      <div class="ending-title">${esc(ending.title)}</div>
      <div class="ending-sub">${esc(ending.subtitle)}</div>
      <div class="ending-summary">${esc(ending.summary)}</div>
      <div class="ending-epigraph">${esc(ending.epigraph)}</div>
    </div></div>
    <div class="ending-metrics">
      <div class="emetric"><span>夜莺审判 · TRUTH</span><b>${m.truth} / 5</b><small>共答对 ${m.correctTotal || 0} / ${m.answerCount || 0} 题</small></div>
      <div class="emetric"><span>终局票数 · VOTES</span><b>${m.winningChoiceLabel ? esc(m.winningChoiceLabel) : '—'}</b><small>${Object.entries(m.votes || {}).filter(([, v]) => v > 0).map(([k, v]) => `${esc(FINAL_CHOICES[k]?.short || k)} ${v}`).join(' · ') || '无有效票'}　共 ${totalVotes} 票</small></div>
      <div class="emetric"><span>NPC 盟友 · ALLIES</span><b>${m.allyCount} / 5</b><small>${m.allyNames?.length ? esc(m.allyNames.join('、')) : '无人站在你们这边'}</small></div>
      <div class="emetric"><span>忠诚与密约 · LOYALTY</span><b>${m.loyalty > 0 ? '+' : ''}${m.loyalty}</b><small>${dossier.pactsRevealed.length} 份密约解封 · ${m.huntFailed ? '追猎失败' : '追猎完成'}</small></div>
      <div class="emetric"><span>终局 · FINALE</span><b>${esc(ending.title)}</b><small>${esc(ending.kicker)}</small></div>
    </div>
    <div class="ending-dossier">
      <div class="record-tabs" id="record-tabs">${dossier.records.map((rec) => recordTabHtml(rec, rec.roleId === activeRole, you)).join('')}</div>
      <div class="record-panel" id="record-panel"></div>
      ${globalTruthHtml(dossier)}
      <div class="ending-actions">
        <button class="btn btn-primary" id="ending-download-html"><span>下载终局卷宗 · HTML</span><small>ARCHIVE THE NIGHT</small></button>
        <button class="btn" id="ending-download-json"><span>下载 JSON 卷宗</span><small>RAW DOSSIER</small></button>
        <button class="btn" id="ending-copy-summary"><span>复制终局摘要</span><small>COPY SUMMARY</small></button>
        <button class="btn btn-ghost" id="ending-again"><span>重新入夜</span><small>RETURN TO TITLE</small></button>
      </div>
      <p class="ending-foot">《夜莺挽歌：黑棘庄园》· 房间 ${esc(dossier.roomCode || '')} · ${new Date(dossier.generatedAt).toLocaleString('zh-CN')}<br>每个人的名字，都应当被完整地念出。</p>
    </div>
  </div>`;
  root.innerHTML = html;
  const renderRecord = () => {
    const rec = dossier.records.find((r) => r.roleId === activeRole) || dossier.records[0];
    const panel = $('#record-panel', root); if (panel) panel.innerHTML = recordFullHtml(rec, dossier);
    $$('.record-tab', root).forEach((b) => b.classList.toggle('active', b.dataset.record === activeRole));
  };
  renderRecord();
  root.querySelector('#record-tabs')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-record]'); if (!b) return;
    activeRole = b.dataset.record; renderRecord(); audio.playSfx('paper', 0.35);
    root.querySelector('#record-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('#ending-download-html', root)?.addEventListener('click', async () => {
    try { const doc = await buildDossierDocument(dossier); downloadText(`夜莺挽歌-终局卷宗-${ending.title}.html`, doc, 'text/html;charset=utf-8'); toast('终局卷宗 HTML 已生成', 'good'); }
    catch (err) { console.warn(err); downloadText(`夜莺挽歌-终局卷宗-${ending.title}.html`, `<pre>${esc(JSON.stringify(dossier, null, 2))}</pre>`, 'text/html;charset=utf-8'); }
  });
  $('#ending-download-json', root)?.addEventListener('click', () => {
    const meta = { exportedAt: new Date().toISOString(), game: '夜莺挽歌：黑棘庄园', version: '1.0.0', dossier };
    downloadText(`夜莺挽歌-终局卷宗-${ending.title}.json`, JSON.stringify(meta, null, 2)); toast('终局卷宗 JSON 已生成', 'good');
  });
  $('#ending-copy-summary', root)?.addEventListener('click', () => {
    const text = `《夜莺挽歌：黑棘庄园》终局「${ending.title}」\n${ending.subtitle}\n真相 ${m.truth}/5 · NPC 盟友 ${m.allyCount}/5 · 票数 ${JSON.stringify(m.votes)}\n` + dossier.records.map((r) => `${r.name}：${r.endingTitle}`).join('\n');
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => toast('终局摘要已复制', 'good')).catch(() => {}); else toast('无法访问剪贴板', 'warn');
  });
  $('#ending-again', root)?.addEventListener('click', () => { location.href = location.pathname; });
}
