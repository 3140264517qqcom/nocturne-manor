// 档案阅读器、NPC 对话面板、卷宗（案件 / 档案 / 证物 / 人物 / 地图 / 立场 / 日志）。
import {
  ROLES, ROLE_ORDER, FACTIONS, DOCUMENTS, DOC_BY_ID, EVIDENCE, NPCS, NPC_ORDER, ZONES, MAP_GROUPS, MAP_LINKS, MAP_STAIR_NOTES,
  STANCE_LABEL, PUZZLES, ENDINGS, CHAPTERS,
} from '../../shared/content.js';
import { availableTopics, npcPresence, getObjectives, getProgress, checkEchoes, zoneAccess } from '../../shared/engine.js';
import { createModal, modalHead, esc, $, $$, assetUrl, portraitStyle, factionOf } from './ui-core.js';
import { audio } from './audio.js';
import { toast } from './fx.js';

const LOG_TYPE = { join: '入场', system: '旁白', chapter: '章节', doc: '阅读', item: '物品', evidence: '证物', unlock: '开门', dialogue: '交谈', faction: '立场', pact: '密约', puzzle: '解谜', hunt: '追猎', guard: '格挡', counter: '反杀', hit: '受创', down: '倒下', revive: '施救', final: '终局', ending: '终局' };

export function docHtml(doc, { compact = false } = {}) {
  return `<div class="doc-paper" style="padding:0;background:none">
    <div class="doc-body">${doc.body.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
    ${doc.clue ? `<div class="doc-clue"><b>线索</b>${esc(doc.clue)}</div>` : ''}
  </div>`;
}

export function openDocument(doc, opts = {}) {
  if (!doc) return null;
  return createModal('doc-panel', '', {
    tag: 'doc',
    onMount(panel, close, entry) {
      panel.innerHTML = `<div class="modal-head"><div><div class="doc-kicker">ARCHIVE · ${esc(doc.kind)}</div><div class="doc-title">${esc(doc.title)}</div><div class="doc-meta">${esc(doc.date || '未署日期')}${doc.zone ? ' · ' + esc(ZONES[doc.zone]?.short || doc.zone) : ''}${doc.evidence ? ' · 证物入册' : ''}</div></div><button class="icon-btn modal-close" data-modal-close title="合上档案">×</button></div>
        <div class="doc-paper"><div class="doc-body">${doc.body.map((p) => `<p>${esc(p)}</p>`).join('')}</div>${doc.clue ? `<div class="doc-clue"><b>线索</b>${esc(doc.clue)}</div>` : ''}</div>
        <div class="doc-foot"><span>已录入你的卷宗 · 所有宾客共享档案中的线索</span><button class="btn btn-small" data-modal-close><span>合上档案</span></button></div>
        <svg class="doc-seal" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 4"/><path d="M50 20 C58 38 65 45 80 50 C66 55 58 64 50 82 C42 64 34 55 20 50 C35 45 42 38 50 20 Z" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="50" cy="50" r="5" fill="currentColor"/></svg>`;
      audio.playSfx('paper', 0.5);
    },
  });
}

// ───────────── NPC 对话 ─────────────
export function openDialogue(npcId, { net }) {
  const npc = NPCS[npcId];
  if (!npc) return null;
  let lastLines = [npc.topics[0]?.lines?.[0] || `“${npc.name}正看着你。”`];
  return createModal('dialogue-panel', '', {
    tag: 'dialogue',
    onMount(panel, close, entry) {
      const getState = () => net.state;
      const ns = () => getState()?.npcs?.[npcId] || { trust: 0, stance: npc.initialStance };
      const renderSkeleton = () => {
        panel.innerHTML = `<div class="dialogue-grid">
          <div class="dialogue-portrait" style="${portraitStyle(npc.portrait)};background-color:#151318"><img src="${assetUrl(npc.portrait)}" alt="${esc(npc.name)}" onerror="this.style.display='none'">
            <div class="dialogue-name-card"><div class="kicker">${esc(npc.latin || '')}</div><h3>${esc(npc.name)}</h3><p>${esc(npc.epithet)}</p></div>
          </div>
          <div class="dialogue-content">
            <div class="dialogue-stats" id="dlg-stats"></div>
            <div class="dialogue-lines" id="dlg-lines"></div>
            <div class="dialogue-topics" id="dlg-topics"></div>
            <div class="dialogue-note" id="dlg-note">你的每一句话都会改变信任、立场，以及这个人在终局里的去向。　<button class="icon-btn icon-small" data-modal-close style="float:right" title="结束交谈">×</button></div>
          </div>
        </div>`;
      };
      const renderInfo = () => {
        const s = getState(); if (!s) return;
        const n = ns();
        const stance = STANCE_LABEL[n.stance] || n.stance;
        const bad = ['hostile', 'broken', 'lost'].includes(n.stance);
        const good = ['ally', 'redeemed', 'awake'].includes(n.stance);
        const stats = $('#dlg-stats', panel);
        if (stats) stats.innerHTML = `${npc.faction && FACTIONS[npc.faction] ? `<span class="pill gold">${FACTIONS[npc.faction].symbol} ${esc(FACTIONS[npc.faction].name)}</span>` : ''}<span class="pill ${good ? 'teal' : bad ? 'red' : ''}">${esc(stance)}</span><span class="pill">信任 ${n.trust > 0 ? '+' : ''}${n.trust}</span>`;
        const topicsEl = $('#dlg-topics', panel);
        if (!topicsEl) return;
        const topics = availableTopics(s, net.you, npcId);
        if (!topics.length) {
          topicsEl.innerHTML = `<div class="puzzle-note" style="padding:6px 2px">对方已经没有更多想说的了。${['pierre', 'camille'].includes(npcId) ? '她/他还在等你做出选择。' : ''}</div>`;
        } else {
          topicsEl.innerHTML = topics.map((t) => `<button class="topic-btn ${t.align ? 'align' : ''}" data-topic="${esc(t.id)}">${esc(t.label)}</button>`).join('');
        }
        const desc = $('#dlg-desc', panel);
      };
      const renderLines = (lines) => {
        const l = $('#dlg-lines', panel); if (!l) return;
        l.innerHTML = lines.map((p) => `<p>${esc(p)}</p>`).join('');
        l.scrollTop = l.scrollHeight;
      };
      renderSkeleton(); renderInfo(); renderLines(lastLines);
      const onState = () => { if (panel.isConnected) renderInfo(); };
      const onDialogue = (ev) => {
        const d = ev.detail;
        if (d.npcId !== npcId) return;
        lastLines = d.lines || lastLines;
        renderLines(lastLines);
        audio.playSfx('paper', 0.3);
      };
      const onNotice = (ev) => {
        if (!panel.isConnected) return;
        const d = ev.detail || {};
        if (d.tone === 'warn' || d.tone === 'danger') {
          const note = $('#dlg-note', panel);
          if (note) { note.style.color = '#e5aa9d'; note.firstChild && (note.firstChild.textContent = d.text + '　'); setTimeout(() => { if (note.isConnected) { note.style.color = ''; note.firstChild && (note.firstChild.textContent = '你的每一句话都会改变信任、立场，以及这个人在终局里的去向。　'); } }, 2500); }
          $$('.topic-btn', panel).forEach((b) => { b.disabled = false; });
        }
      };
      panel.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-topic]'); if (!b) return;
        const topicId = b.dataset.topic;
        if (b.disabled) return;
        if (npcId === 'camille' && topicId === 'c_final') { /* normal dialogue */ }
        $$('.topic-btn', panel).forEach((x) => { x.disabled = true; });
        lastLines = ['……'];
        renderLines(lastLines);
        net.npcTalk(npcId, topicId);
        setTimeout(() => { $$('.topic-btn', panel).forEach((x) => { x.disabled = false; }); }, 1400);
      });
      net.addEventListener('state', onState); net.addEventListener('dialogue', onDialogue); net.addEventListener('notice', onNotice);
      entry.onClose = () => { net.removeEventListener('state', onState); net.removeEventListener('dialogue', onDialogue); net.removeEventListener('notice', onNotice); };
    },
  });
}

// ───────────── 卷宗 ─────────────
const NPC_UNLOCK = {
  mathilde: (s) => s.npcs.mathilde.used?.m_isabelle_letter || s.npcs.mathilde.used?.m_mercy || s.npcs.mathilde.stance === 'redeemed',
  auguste: (s) => s.npcs.auguste.used?.a_register || s.npcs.auguste.stance === 'ally',
  faucher: (s) => s.npcs.faucher.used?.f_autopsy_show || s.npcs.faucher.used?.f_absolve,
  rose: (s) => s.flags.rose_cured || s.npcs.rose.used?.r_pierre,
  pierre: (s) => s.npcs.pierre.used?.p_who || s.flags.pierre_saved,
  camille: (s) => s.npcs.camille.used?.c_truth || s.npcs.camille.used?.c_locket || s.npcs.camille.stance === 'awake',
  mercier: (s) => s.npcs.mercier.used?.mer_offer,
  violette: (s) => s.npcs.violette.used?.vio_offer,
};

export function openJournal({ net, initialTab = 'case', world = null }) {
  let activeTab = initialTab;
  let mapGroup = null;
  let selectedDoc = null;
  let pendingFaction = null;
  const getS = () => net.state;
  const modal = createModal('journal-panel', '', {
    tag: 'journal',
    onClose() { net.removeEventListener('state', onState); net.removeEventListener('notice', onNotice); },
    onMount(panel, close, entry) {
      panel.innerHTML = `<div class="modal-head"><div><div class="kicker">THE DOSSIER · 霜月十七日</div><div class="modal-title">夜莺卷宗</div><div class="modal-sub" id="j-sub">所有宾客共享证物与线索 · 档案会记住每个人做过什么</div></div><button class="icon-btn modal-close" data-modal-close title="关闭 (Esc)">×</button></div>
        <div class="journal-shell"><nav class="journal-nav" id="j-nav"></nav><div class="journal-content" id="j-content"></div></div>`;
      const nav = $('#j-nav', panel), content = $('#j-content', panel);
      const tabs = [
        ['case', '案件', 'CASE'], ['docs', '档案', 'ARCHIVE'], ['evidence', '证物', 'EVIDENCE'], ['people', '人物', 'PERSONS'],
        ['map', '地图', 'MAP'], ['faction', '立场', 'ALLEGIANCE'], ['log', '日志', 'CHRONICLE'],
      ];
      const renderNav = () => {
        const s = getS(); if (!s) return;
        nav.innerHTML = tabs.map(([id, label, en]) => {
          let count = '';
          if (id === 'docs') count = `<small>${Object.keys(s.docsRead || {}).length}</small>`;
          if (id === 'evidence') count = `<small>${Object.keys(s.evidence || {}).length}</small>`;
          if (id === 'log') count = `<small>${(s.log || []).length}</small>`;
          if (id === 'case') count = `<small>${getObjectives(s).filter((o) => !o.done).length}</small>`;
          return `<button class="jnav-btn ${activeTab === id ? 'active' : ''}" data-tab="${id}"><span>${label}</span>${count || `<small>${en}</small>`}</button>`;
        }).join('') + '<div class="jnav-sep"></div><div style="padding:8px 10px;color:var(--muted);font-size:11.5px;line-height:1.65">Tab 开关卷宗<br>Esc 关闭弹窗<br>M 直接打开地图</div>';
      };
      const currentZone = () => getS()?.players?.[net.you]?.zone || 'forecourt';

      const renderCase = (s) => {
        const objs = getObjectives(s), prog = getProgress(s), role = ROLES[net.you], p = s.players[net.you];
        const f = factionOf(p.faction);
        return `<div class="journal-heading"><h3>案件 · ${esc(CHAPTERS[Math.min(s.chapter, 5)]?.kicker)} ${esc(CHAPTERS[Math.min(s.chapter, 5)]?.title)}</h3><p>当前位于 ${esc(ZONES[p.zone]?.name || '')}</p></div>
          <div class="progress-strip"><span class="pill gold">谜题 ${prog.puzzlesSolved} / ${prog.puzzlesTotal}</span><span class="pill gold">档案 ${prog.docsRead} / ${prog.docsTotal}</span><span class="pill">证物 ${prog.evidence} / ${prog.evidenceTotal}</span><span class="pill teal">NPC 盟友 ${prog.npcAllies} / 5</span><span class="pill">立场 ${f.glyph} ${esc(f.name)}</span></div>
          <div class="two-col">
            <div>
              ${objs.map((o) => `<div class="obj-card ${o.done ? 'done' : ''}"><div class="obj-mark">${o.done ? '✓' : '◇'}</div><div><h4>${esc(o.title)}</h4><p>${esc(o.detail)}</p></div></div>`).join('')}
              <div class="howto-card" style="margin-top:12px"><h4>此刻的提示</h4><p>${esc(CHAPTERS[Math.min(s.chapter, 5)]?.summary || '')}</p></div>
            </div>
            <div>
              <div class="journal-heading" style="margin-bottom:10px"><h3 style="font-size:23px">你的席位 · ${esc(role.name)}</h3></div>
              <div class="howto-card">
                <p style="color:var(--gold-2);font-family:var(--serif);font-size:19px;margin-bottom:6px">${esc(role.epithet)} · ${role.age} 岁 · ${esc(role.latin)}</p>
                <p>${esc(role.public)}</p>
                <p style="margin-top:8px;color:#c7b599"><b style="color:var(--gold);font-weight:400">专长 · ${esc(role.strength)}：</b>${esc(role.strengthText)}</p>
                <p style="margin-top:8px;color:#b9a18f;font-style:italic">秘辛 · ${esc(role.secret)}</p>
                <p style="margin-top:8px;color:#a99d8d">关系 · ${esc(role.relationship)}</p>
              </div>
              <div class="howto-card" style="margin-top:10px"><h4>队伍近况</h4>
                ${ROLE_ORDER.filter((r) => s.players[r]).map((r) => { const pl = s.players[r]; return `<p style="display:flex;justify-content:space-between;gap:8px"><span>${esc(pl.name)} · ${esc(ROLES[r].epithet)}</span><span style="color:${pl.downed ? '#e09a94' : 'var(--gold)'}">${pl.connected === false ? '失联' : pl.downed ? '倒地' : `${pl.hp} HP`} · ${factionOf(pl.faction).name}</span></p>`; }).join('')}
              </div>
            </div>
          </div>`;
      };

      const renderDocs = (s) => {
        const ids = DOCUMENTS.filter((d) => s.docsRead?.[d.id]).map((d) => d.id);
        if (!ids.length) return `<div class="journal-heading"><h3>档案</h3><p>已阅 0 份</p></div><div class="doc-empty">尚未阅读任何档案。<br>走到发光的纸张、书册与铭牌旁，按 <kbd>E</kbd> 阅读。</div>`;
        if (!selectedDoc || !ids.includes(selectedDoc)) selectedDoc = ids[ids.length - 1];
        const doc = DOC_BY_ID[selectedDoc];
        return `<div class="journal-heading"><h3>档案</h3><p>已阅 ${ids.length} / ${DOCUMENTS.length} 份 · 点击左侧档案在右侧阅读</p></div>
          <div class="two-col" style="grid-template-columns:minmax(220px,.78fr) minmax(0,1.22fr)">
            <div class="doc-list">${ids.map((id) => { const d = DOC_BY_ID[id]; return `<button class="doc-list-item ${id === selectedDoc ? 'active' : ''}" data-doc="${id}"><b>${esc(d.title)}</b><small>${esc(d.kind)}</small></button>`; }).join('')}</div>
            <div class="doc-preview"><div class="doc-kicker">ARCHIVE · ${esc(doc.kind)}</div><div class="doc-title">${esc(doc.title)}</div><div class="doc-meta">${esc(doc.date || '未署日期')}${doc.zone ? ' · ' + esc(ZONES[doc.zone]?.short || doc.zone) : ''}</div><div class="doc-body">${doc.body.map((p) => `<p>${esc(p)}</p>`).join('')}</div>${doc.clue ? `<div class="doc-clue"><b>线索</b>${esc(doc.clue)}</div>` : ''}</div>
          </div>`;
      };

      const renderEvidence = (s) => {
        const all = Object.values(EVIDENCE);
        return `<div class="journal-heading"><h3>证物</h3><p>${Object.keys(s.evidence || {}).length} / ${all.length} 件入册 · 三枚「夜莺回声」是打开密仪厅的钥匙</p></div>
          <div class="evidence-grid">${all.map((ev) => {
            const has = !!s.evidence[ev.id]; const echo = !!ev.echo;
            return `<div class="evidence-card ${has ? '' : 'locked'} ${echo ? 'echo' : ''}"><div class="ev-symbol">${echo ? '✦' : has ? '◆' : '？'}</div><div><h4>${has ? esc(ev.name) : echo ? `夜莺回声 · ${ev.id === 'echo_ash' ? '灰' : ev.id === 'echo_blood' ? '血' : '誓'}（未获得）` : '尚未入册的证物'}</h4><p>${has ? esc(ev.summary) : echo ? '在探索中寻找这枚回声。' : '继续调查庄园与圣奥班镇。'}</p>${has ? `<small>来源 · ${esc(ev.source || '调查所得')}</small>` : ''}</div></div>`;
          }).join('')}</div>`;
      };

      const renderPeople = (s) => {
        return `<div class="journal-heading"><h3>人物</h3><p>NPC 会记住你的选择：信任、立场与秘密都会影响终局</p></div>
          <div class="npc-grid">${NPC_ORDER.map((id) => {
            const npc = NPCS[id], ns = s.npcs[id] || { trust: 0, stance: npc.initialStance }; const talked = !!s.flags[`talked_${id}`];
            const pres = npcPresence(s, id); const unlocked = !!NPC_UNLOCK[id]?.(s); const stance = STANCE_LABEL[ns.stance] || ns.stance;
            const good = ['ally', 'redeemed', 'awake'].includes(ns.stance), bad = ['hostile', 'broken', 'lost'].includes(ns.stance);
            return `<div class="npc-card-j ${talked ? '' : 'locked'}"><div class="npc-thumb" style="${portraitStyle(npc.portrait)}"></div><div><h4>${esc(npc.name)}</h4><div class="npc-epithet">${esc(npc.epithet)} · ${esc(pres.present ? (ZONES[pres.zone]?.short || '') : '此刻不在')}</div>${talked ? `<p>${esc(npc.description)}</p><div class="npc-trust"><span class="pill ${good ? 'teal' : bad ? 'red' : 'gold'}">${esc(stance)}</span><span class="pill">信任 ${ns.trust > 0 ? '+' : ''}${ns.trust}</span></div>${unlocked ? `<div class="npc-secret">秘辛 · ${esc(npc.secret)}</div>` : ''}` : '<p>尚未交谈。去庄园或小镇里找这个人谈谈。</p>'}</div></div>`;
          }).join('')}</div>`;
      };

      const renderMap = (s) => {
        const p = s.players[net.you]; const z = p?.zone || 'forecourt'; const cur = ZONES[z];
        if (!mapGroup) mapGroup = cur?.group || 'town';
        const nodes = Object.values(ZONES).filter((n) => n.group === mapGroup);
        const ids = new Set(nodes.map((n) => n.id));
        const links = (MAP_LINKS[mapGroup] || []).filter(([a, b]) => ids.has(a) && ids.has(b));
        const visited = s.visited || {}; const nodeHtml = nodes.map((n) => {
          const known = !!visited[n.id] || n.id === z; const cls = n.id === z ? 'current' : known ? 'visited' : 'locked';
          return `<g class="map-node ${cls}" transform="translate(${n.map.x},${n.map.y})"><rect width="${n.map.w}" height="${n.map.h}" rx="7"/><text x="${n.map.w / 2}" y="${n.map.h / 2 - 2}" text-anchor="middle">${esc(n.short)}</text><text class="node-sub" x="${n.map.w / 2}" y="${n.map.h / 2 + 14}" text-anchor="middle">${esc(n.en)}</text></g>`;
        }).join('');
        const linkHtml = links.map(([a, b]) => { const na = ZONES[a], nb = ZONES[b]; const x1 = na.map.x + na.map.w / 2, y1 = na.map.y + na.map.h / 2, x2 = nb.map.x + nb.map.w / 2, y2 = nb.map.y + nb.map.h / 2; return `<line class="map-link" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }).join('');
        return `<div class="journal-heading"><h3>地图</h3><p>当前位于 ${esc(cur.name)} · 暗色地点尚未踏足</p></div>
          <div class="map-tabs">${MAP_GROUPS.map((g) => `<button class="map-tab ${mapGroup === g.id ? 'active' : ''}" data-mapgroup="${g.id}">${esc(g.name)}</button>`).join('')}</div>
          <div class="map-canvas"><svg viewBox="0 0 800 480" role="img" aria-label="地图">${linkHtml}${nodeHtml}</svg></div>
          <p class="map-note">${esc(MAP_STAIR_NOTES[mapGroup] || '')}<br>${esc(MAP_GROUPS.find((g) => g.id === mapGroup)?.hint || '')}</p>
          <div class="map-legend"><span><i></i>未踏足</span><span><i class="vis"></i>已探索</span><span><i class="cur"></i>当前位置</span><span>点击页签切换楼层 / 区域</span></div>`;
      };

      const renderFaction = (s) => {
        const p = s.players[net.you]; const f = FACTIONS[p.faction]; const alignAllowed = s.chapter >= 2 && s.phase === 'playing';
        const others = ROLE_ORDER.filter((r) => r !== net.you && s.players[r]);
        const myPacts = s.myPacts || [];
        return `<div class="journal-heading"><h3>立场与密约</h3><p>${alignAllowed ? '第二章已开启：可随时改换阵营。终局时，阵营与你的选择一致会多一票权重。' : '进入第二章、见过三方密使后，才可改换阵营与立约。'}</p></div>
          <div class="faction-grid">
            <div>
              ${Object.values(FACTIONS).map((fa) => {
                const current = p.faction === fa.id; const confirming = pendingFaction === fa.id;
                return `<div class="faction-card ${current ? 'current' : ''}" data-faction-card="${fa.id}" style="--faction-color:${fa.color}">
                  ${current ? '<span class="f-badge">当前立场</span>' : ''}
                  <span class="f-symbol">${fa.symbol}</span><h4>${esc(fa.name)}</h4><span class="f-latin">${esc(fa.latin)}</span>
                  <p class="f-motto">“${esc(fa.motto)}”</p><p>${esc(fa.description)}</p><p style="color:var(--gold-3)">终局倾向：${esc(fa.finalHint)}</p>
                  ${!current ? `<div style="margin-top:9px">${confirming ? `<button class="btn btn-danger btn-small" data-faction-confirm="${fa.id}" ${alignAllowed ? '' : 'disabled'}><span>${alignAllowed ? `再点一次 · 改换为${esc(fa.name)}` : '进入第二章后可改换'}</span></button>` : `<button class="btn btn-small" data-faction-pick="${fa.id}" ${alignAllowed ? '' : 'disabled'}><span>${alignAllowed ? `改换为${esc(fa.name)}` : '尚未开启'}</span></button>`}</div>` : ''}
                </div>`;
              }).join('')}
            </div>
            <div>
              <div class="pact-box">
                <h4>密约 · 只对你可见</h4>
                <p>你可以与一名同席者立下「同盟」或「背叛」。对方不会收到通知，密约将在终局卷宗里解封。<br>同盟：若终局与对方投给同一选项，各 +1 票。背叛：你的终局票权重 +1，但会降低「忠诚」；若对方选择了「先发制人」底牌，你的票会被反杀作废。<br>每一种密约只能保留一份，新的会替换旧的。</p>
                <div class="pact-row"><select id="pact-target">${others.map((r) => `<option value="${r}">${esc(s.players[r].name)} · ${esc(ROLES[r].epithet)}</option>`).join('') || '<option value="">没有其他宾客</option>'}</select><select id="pact-kind"><option value="ally">同盟密约</option><option value="betray">背叛密约</option></select><button class="btn btn-small" id="pact-submit" ${alignAllowed && others.length ? '' : 'disabled'}><span>封存密约</span></button></div>
                <div class="pact-list">${myPacts.length ? myPacts.map((x) => `<div class="pact-item ${x.kind === 'betray' ? 'betray' : 'ally'}">${x.kind === 'ally' ? '同盟' : '背叛'} → <b>${esc(s.players[x.to]?.name || x.to)}</b>　<span style="opacity:.65">（终局解封）</span></div>`).join('') : '<div class="pact-item">尚未立下任何密约。</div>'}</div>
              </div>
              <div class="howto-card" style="margin-top:10px"><h4>你的当前影响力</h4><p>立场：${f.glyph} ${esc(f.name)}<br>若终局选择「${esc(f.finalHint.replace(/[「」]/g, ''))}」倾向，将获得额外权重。<br>已改换立场 ${s.factionHistory?.filter((h) => h.role === net.you).length || 0} 次。密约只有在钟楼终坛才会生效。</p></div>
              <div class="howto-card" style="margin-top:10px"><h4>记住</h4><p>终局卷宗会公开每个人的行动记录与自我陈述——包括你试图隐瞒的密约。</p></div>
            </div>
          </div>`;
      };

      const renderLog = (s) => {
        const logs = (s.log || []).slice(-160);
        return `<div class="journal-heading"><h3>日志</h3><p>公开行动记录 · 密约等隐秘行动会在终局卷宗解封</p></div><div class="log-list">${logs.map((l) => `<div class="log-item ${l.type}"><span class="lt">${esc(l.t)}</span><span class="lt-type">${esc(LOG_TYPE[l.type] || l.type)}</span><span class="lt-text">${esc(l.text)}</span></div>`).join('') || '<div class="doc-empty">长夜尚未留下任何记录。</div>'}</div>${s.hiddenLogCount ? `<p class="puzzle-note" style="margin-top:10px">另有 ${s.hiddenLogCount} 条隐秘记录已封存，等待终局解封。</p>` : ''}`;
      };

      const renderContent = () => {
        const s = getS(); if (!s) return;
        renderNav();
        if (activeTab === 'case') content.innerHTML = renderCase(s);
        else if (activeTab === 'docs') content.innerHTML = renderDocs(s);
        else if (activeTab === 'evidence') content.innerHTML = renderEvidence(s);
        else if (activeTab === 'people') content.innerHTML = renderPeople(s);
        else if (activeTab === 'map') content.innerHTML = renderMap(s);
        else if (activeTab === 'faction') content.innerHTML = renderFaction(s);
        else if (activeTab === 'log') { content.innerHTML = renderLog(s); const c = content; setTimeout(() => { c.scrollTop = c.scrollHeight; }, 0); }
        content.scrollTop = activeTab === 'log' ? content.scrollHeight : 0;
      };

      const onClick = (ev) => {
        const tabBtn = ev.target.closest('[data-tab]');
        if (tabBtn) { activeTab = tabBtn.dataset.tab; pendingFaction = null; audio.playSfx('paper', 0.25); renderContent(); return; }
        const docBtn = ev.target.closest('[data-doc]');
        if (docBtn) { selectedDoc = docBtn.dataset.doc; renderContent(); audio.playSfx('paper', 0.25); return; }
        const mg = ev.target.closest('[data-mapgroup]');
        if (mg) { mapGroup = mg.dataset.mapgroup; renderContent(); return; }
        const pick = ev.target.closest('[data-faction-pick]');
        if (pick) { pendingFaction = pick.dataset.factionPick; renderContent(); return; }
        const confirm = ev.target.closest('[data-faction-confirm]');
        if (confirm) { const f = confirm.dataset.factionConfirm; pendingFaction = null; net.changeFaction(f); renderContent(); return; }
        if (ev.target.closest('#pact-submit')) {
          const target = $('#pact-target', panel)?.value; const kind = $('#pact-kind', panel)?.value; if (!target) { toast('没有其他宾客可立约。', 'warn'); return; }
          net.makePact(target, kind); audio.playSfx('chain', 0.3); return;
        }
      };
      panel.addEventListener('click', onClick);
      const onState = () => { if (panel.isConnected) renderContent(); };
      const onNotice = (ev) => { if (panel.isConnected) { const d = ev.detail || {}; if (d.tone === 'warn' || d.tone === 'danger' || d.tone === 'good') toast(d.text, d.tone || 'info'); } };
      net.addEventListener('state', onState); net.addEventListener('notice', onNotice);
      renderContent();
      entry.onClose = () => { net.removeEventListener('state', onState); net.removeEventListener('notice', onNotice); };
    },
  });
  return modal;
}
