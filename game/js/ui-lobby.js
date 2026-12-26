// 标题 → 入场（角色选择）→ 大厅 → 操作说明。
import { ROLES, ROLE_ORDER, FACTIONS } from '../../shared/content.js';
import { $, $$, esc, assetUrl, portraitStyle, factionOf } from './ui-core.js';
import { audio } from './audio.js';

const stateUI = {
  selectedRole: sessionStorage.getItem('nocturne_role') || 'eleonore',
  name: sessionStorage.getItem('nocturne_name') || '',
  net: null,
  onChangeScreen: null,
};

export function getEntryName() {
  return ($('#entry-name')?.value || '').trim() || stateUI.name || '';
}
export function getSelectedRole() { return stateUI.selectedRole; }

function renderEntryRoles() {
  const wrap = $('#entry-roles');
  if (!wrap) return;
  wrap.innerHTML = ROLE_ORDER.map((id) => {
    const r = ROLES[id];
    return `<button type="button" class="role-pick ${stateUI.selectedRole === id ? 'selected' : ''}" data-role="${id}" style="--role-color:${r.color}">
      <div class="role-pick-img" style="${portraitStyle(r.portrait)};background-color:#1b212a"></div>
      <div class="role-color"></div>
      <b>${esc(r.name)}</b><small>${esc(r.epithet)} · ${r.age} 岁</small>
    </button>`;
  }).join('');
  $$('.role-pick', wrap).forEach((b) => b.addEventListener('click', () => {
    stateUI.selectedRole = b.dataset.role;
    sessionStorage.setItem('nocturne_role', stateUI.selectedRole);
    renderEntryRoles();
    renderEntryDetail();
    audio.playSfx('paper', 0.35);
  }));
}

function renderEntryDetail() {
  const el = $('#entry-role-detail');
  if (!el) return;
  const r = ROLES[stateUI.selectedRole];
  const f = FACTIONS[r.baseFaction];
  el.innerHTML = `<h4>${esc(r.name)} <span style="font-family:var(--latin);font-size:11px;letter-spacing:.14em;color:var(--gold-3);margin-left:8px">${esc(r.latin)}</span></h4>
    <p>${esc(r.public)}</p>
    <p class="role-power">◆ ${esc(r.strength)}：${esc(r.strengthText)}　｜　初始立场：${esc(f.name)} ${f.symbol}</p>
    <p class="role-secret">秘辛 · ${esc(r.secret)}</p>`;
}

function showEntryStatus(text, tone = 'info') {
  const el = $('#entry-status');
  if (!el) return;
  el.textContent = text || '';
  el.style.color = tone === 'danger' ? '#ea9c91' : tone === 'good' ? '#b6d0bd' : tone === 'warn' ? '#e8bf93' : '#b8ad9a';
}

export function initLobbyUI({ net, onChangeScreen }) {
  stateUI.net = net;
  stateUI.onChangeScreen = onChangeScreen;
  const nameInput = $('#entry-name');
  if (nameInput) {
    nameInput.value = stateUI.name;
    nameInput.addEventListener('input', () => {
      stateUI.name = nameInput.value.trim();
      sessionStorage.setItem('nocturne_name', stateUI.name);
      showEntryStatus('');
    });
  }
  renderEntryRoles();
  renderEntryDetail();
  const params = new URLSearchParams(location.search);
  const invitedCode = params.get('room');
  if (invitedCode) {
    const codeInput = $('#entry-room-code');
    if (codeInput) codeInput.value = invitedCode.toUpperCase().slice(0, 6);
  }
  $('#btn-enter')?.addEventListener('click', () => { audio.unlock(); onChangeScreen('entry'); });
  $('#btn-quick-solo')?.addEventListener('click', () => {
    audio.unlock();
    // 直接以当前（或上次）选择进入单人房间并自动开始
    const role = ROLES[stateUI.selectedRole] ? stateUI.selectedRole : 'eleonore';
    const name = stateUI.name || '无名宾客';
    stateUI.name = name;
    net.quickStart = true;
    if (!net.createRoom({ name, role })) showEntryStatus('正在连接服务器，请稍候…', 'warn');
  });
  $('#btn-howto')?.addEventListener('click', () => openHowto());
  $('#btn-entry-back')?.addEventListener('click', () => onChangeScreen('title'));
  $('#btn-create-room')?.addEventListener('click', () => {
    audio.unlock();
    const name = getEntryName() || '无名宾客';
    stateUI.name = name;
    if (nameInput) nameInput.value = name;
    sessionStorage.setItem('nocturne_name', name);
    const code = ($('#entry-room-code')?.value || '').trim();
    if (code) showEntryStatus('你填写了房间号 —— 如果想加入已有房间，请点「加入房间」。', 'warn');
    showEntryStatus('正在创建房间并点灯…', 'info');
    net.quickStart = false;
    if (!net.createRoom({ name, role: stateUI.selectedRole })) showEntryStatus('正在连接服务器…请稍候再试。', 'warn');
  });
  $('#btn-join-room')?.addEventListener('click', () => {
    audio.unlock();
    const code = ($('#entry-room-code')?.value || '').trim().toUpperCase();
    if (!code) { showEntryStatus('请输入五位房间号。', 'warn'); return; }
    const name = getEntryName() || '无名宾客';
    stateUI.name = name;
    if (nameInput) nameInput.value = name;
    sessionStorage.setItem('nocturne_name', name);
    showEntryStatus('正在叩响房门…', 'info');
    net.quickStart = false;
    if (!net.joinRoom({ roomCode: code, name, role: stateUI.selectedRole })) showEntryStatus('正在连接服务器…请稍候再试。', 'warn');
  });
  $('#entry-room-code')?.addEventListener('input', (e) => {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  });
  $('#entry-room-code')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#btn-join-room')?.click(); });
  nameInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { (($('#entry-room-code')?.value || '').trim() ? $('#btn-join-room') : $('#btn-create-room'))?.click(); }
  });
  $('#btn-lobby-leave')?.addEventListener('click', () => { net.leave(); net.connect(); onChangeScreen('title'); });
  $('#lobby-code')?.addEventListener('click', copyInvite);
  $('#btn-copy-link')?.addEventListener('click', copyInvite);
  $('#btn-start-game')?.addEventListener('click', () => net.start());
  net.addEventListener('notice', (ev) => {
    const d = ev.detail || {};
    if (!$('#entry-screen')?.classList.contains('hidden')) showEntryStatus(d.text || '', d.tone || 'info');
    else if (!$('#lobby-screen')?.classList.contains('hidden')) setLobbyStatus(d.text || '', d.tone || 'info');
  });
  net.addEventListener('joined', () => {
    showEntryStatus('');
    if (net.quickStart) {
      setTimeout(() => { if (net.state?.phase === 'lobby' && net.isHost) net.start(); }, 250);
    }
  });
  net.addEventListener('chat', () => {});
}

function copyInvite() {
  const code = stateUI.net?.roomCode;
  if (!code) return;
  const link = `${location.origin}${location.pathname}?room=${code}`;
  const text = `来玩《夜莺挽歌：黑棘庄园》吧——房间号 ${code}，打开 ${link} 选择一名尚未入座的角色即可。`;
  const done = () => setLobbyStatus('房间号与邀请链接已复制。把它发给另外三位宾客吧。', 'good');
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done).catch(() => { fallbackCopy(text); done(); });
  else { fallbackCopy(text); done(); }
}
function fallbackCopy(text) {
  const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-1000px';
  document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch {} ta.remove();
}

export function setLobbyStatus(text, tone = 'info') {
  const el = $('#lobby-status');
  if (!el) return;
  el.textContent = text || '';
  el.style.color = tone === 'danger' ? '#e7a49c' : tone === 'good' ? '#b7d0bb' : tone === 'warn' ? '#e5bd8f' : '#cbbda4';
}

export function renderLobby(state, you, isHost) {
  if (!state) return;
  const code = state.roomCode || stateUI.net?.roomCode || '-----';
  const codeEl = $('#lobby-code'); if (codeEl) codeEl.textContent = code;
  const seats = $('#lobby-seats');
  if (seats) {
    seats.innerHTML = ROLE_ORDER.map((roleId) => {
      const role = ROLES[roleId];
      const p = state.players[roleId];
      if (p) {
        return `<div class="seat-card ${roleId === you ? 'you' : ''}" style="${portraitStyle(role.portrait)}">
          <div class="seat-bg" style="${portraitStyle(role.portrait)}"></div>
          <span class="seat-filled-tag">${roleId === you ? '你的席位' : (p.isHost ? '房主' : '已入席')}</span>
          <div class="seat-info">
            <div class="seat-role">${esc(role.epithet)} · ${role.age} 岁</div>
            <h3>${esc(role.name)}</h3>
            <div class="seat-player">宾客：<b>${esc(p.name)}</b>${p.isHost ? '　· 房主' : ''}</div>
          </div>
        </div>`;
      }
      return `<button class="seat-card empty" data-empty-role="${roleId}">
        <span class="empty-plus">＋</span>
        <span class="empty-name">${esc(role.epithet)}</span>
        <span class="empty-sub">空缺席位 · ${roleId === you ? '' : '点击选择此角色'}</span>
      </button>`;
    }).join('');
    $$('.seat-card.empty', seats).forEach((b) => b.addEventListener('click', () => {
      const r = b.dataset.emptyRole;
      if (!r) return;
      if (state.phase !== 'lobby') return;
      stateUI.net.switchRole(r, stateUI.net.state?.players?.[you]?.name || stateUI.name || '无名宾客');
      audio.playSfx('paper', 0.35);
    }));
  }
  const seated = ROLE_ORDER.filter((r) => state.players[r]).length;
  const host = state.players[state.hostRole];
  const btn = $('#btn-start-game');
  const status = $('#lobby-status');
  const hint = $('#lobby-hint');
  if (btn) {
    btn.disabled = !isHost || state.phase !== 'lobby';
    btn.innerHTML = isHost ? `<span>让钟声开始</span><small>${seated >= 4 ? '四位宾客已齐 · BEGIN' : seated > 1 ? `以 ${seated} 位宾客开始 · BEGIN` : '独自入夜 · BEGIN'}</small>` : '<span>等待房主开始…</span><small>WAITING FOR THE HOST</small>';
  }
  if (status) {
    if (isHost) {
      status.textContent = seated >= 4 ? '四位宾客均已入席。可以开始这一夜了。' : seated > 1 ? `已有 ${seated} 位宾客入席；其余空缺席位会在终局中成为「未至者」。` : '目前只有你一位宾客。你也可以独自开始完整流程；空缺席位将写入终局卷宗。';
      status.style.color = '#cbbda4';
    } else {
      status.textContent = host ? `房主是「${host.name}」。请等待房主敲响开场的钟声。` : '正在等待房主…';
      status.style.color = '#cbbda4';
    }
  }
  if (hint) {
    hint.textContent = isHost
      ? '把房间号告诉另外三位宾客；点击空缺席位可更换你的角色。同一台电脑上多开浏览器窗口也会被视为不同宾客。'
      : '你可以点击空缺席位更换角色；进入庄园后角色不可再更换。';
  }
}

export function showEntry() {
  const nameInput = $('#entry-name');
  if (nameInput) nameInput.value = stateUI.name;
  renderEntryRoles(); renderEntryDetail(); showEntryStatus('');
}

export function openHowto(rootSel = '#global-modal') {
  const root = document.querySelector(rootSel);
  if (!root) return;
  root.classList.remove('hidden');
  root.innerHTML = `<div class="modal-backdrop" style="position:relative;background:rgba(2,3,6,.82)">
    <div class="modal-panel narrow" style="width:min(900px,96vw)">
      <div class="modal-head"><div><div class="kicker">HOW TO PLAY</div><div class="modal-title">宾客须知</div><div class="modal-sub">《夜莺挽歌：黑棘庄园》· 四人联机哥特恐怖推理</div></div><button class="icon-btn" id="howto-close">×</button></div>
      <div class="modal-body">
        <div class="howto-grid">
          <div class="howto-card"><h4>操作</h4><ul>
            <li><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 行走，<kbd>Shift</kbd> 疾行；拖拽鼠标环视，滚轮缩放。</li>
            <li><kbd>E</kbd> 与最近的人物、档案、谜题或门交互；<kbd>Enter</kbd> 打开队伍交谈。</li>
            <li><kbd>Tab</kbd> 打开卷宗（目标、档案、证物、人物、地图、立场、日志），<kbd>M</kbd> 直接看地图。</li>
            <li>追逐中：<kbd>F</kbd> 格挡守夜人的攻击；它僵直时靠近按 <kbd>R</kbd> 反杀；靠近倒地同伴按 <kbd>E</kbd> 救起。</li>
          </ul></div>
          <div class="howto-card"><h4>四人联机</h4><ul>
            <li>一名玩家创建房间，其余三人用房间号 / 邀请链接加入。每位玩家只能选择一名不重复的角色。</li>
            <li>同一 Wi-Fi 下的朋友请使用启动服务器时显示的局域网地址；也可在同一台电脑上打开最多四个浏览器窗口。</li>
            <li>人数不足时仍可开始：空缺席位会成为「未至者」，终局卷宗仍会为四个角色各写一份记录。</li>
          </ul></div>
          <div class="howto-card"><h4>推理与阵营</h4><ul>
            <li>阅读 66 份档案、调查证物、解开 15 道机关谜题与终局「夜莺审判」的五问。你翻过的每一份档案都会进入个人行动记录。</li>
            <li>进入第二章后，可在卷宗「立场」页随时改换阵营：守夜人、赤灯会、铁钥会或无旗者。不同阵营的终局票权重不同。</li>
            <li>你可以与一名同伴立下同盟密约，也可以暗中立誓背叛。背叛会增加你的终局票权重，但被「先发制人」的底牌反杀时，你的票会作废。</li>
          </ul></div>
          <div class="howto-card"><h4>结局与卷宗</h4><ul>
            <li>结局由夜莺审判的正确率、NPC 盟友、密约与忠诚、终局票权重共同决定；共有八种结局。</li>
            <li>NPC 会记住你的选择：玛蒂尔德、神父、医生、罗丝、小皮埃尔与卡米耶的最终立场都会改写结局与个人尾声。</li>
            <li>终局后会生成一份每个人的专属记录：结局、行动记录与第一人称自我陈述，可下载 JSON 或 HTML 卷宗。</li>
          </ul></div>
        </div>
        <p style="color:#898579;font-size:12px;margin-top:14px;line-height:1.7">内容提示：本作包含突然惊吓、心理恐怖、死亡与背叛主题；不含血腥画面特写。建议佩戴耳机，在安静且光线充足的环境中游玩。音乐与音效均为原创合成。</p>
      </div>
      <div class="modal-foot"><button class="btn btn-primary" id="howto-close2"><span>明白了</span></button></div>
    </div>
  </div>`;
  const close = () => { root.classList.add('hidden'); root.innerHTML = ''; };
  $('#howto-close', root)?.addEventListener('click', close);
  $('#howto-close2', root)?.addEventListener('click', close);
  root.querySelector('.modal-backdrop')?.addEventListener('mousedown', (e) => { if (e.target === root.querySelector('.modal-backdrop')) close(); });
}
