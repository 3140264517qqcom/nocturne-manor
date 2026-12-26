// 所有谜题的游戏内交互界面。提交后通过 checkAnswer 与服务器校验。
import { ROLES } from '../../shared/content.js';
import { pipeConnectors } from '../../shared/puzzles.js';
import { createModal, modalHead, esc, $, $$ } from './ui-core.js';
import { audio } from './audio.js';
import { toast } from './fx.js';

const PIPE_DIRS = {
  N: [60, 60, 60, 10], E: [60, 60, 110, 60], S: [60, 60, 60, 110], W: [60, 60, 10, 60],
};

function pipeSvg(shape, rot, color = '#5aa09b', dim = false) {
  const dirs = pipeConnectors(shape, rot);
  const lines = dirs.map((d) => { const [x1, y1, x2, y2] = PIPE_DIRS[d]; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0a0e12" stroke-width="26" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="15" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="rgba(255,255,255,.24)" stroke-width="3" stroke-linecap="round" transform="translate(-3 -3)"/>`; }).join('');
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="34" fill="#18212a" stroke="#0a0e12" stroke-width="3"/><circle cx="60" cy="60" r="19" fill="${dim ? '#252e35' : '#263c42'}" stroke="${color}" stroke-width="3"/>${lines}</svg>`;
}

function reachablePipes(rotations, data) {
  const conn = data.base.map((row, r) => row.map((shape, c) => new Set(pipeConnectors(shape, Number(rotations[r * 3 + c]) || 0))));
  const seen = new Set(); const queue = [data.entry]; seen.add(data.entry.join(','));
  const D = { N: [-1, 0], E: [0, 1], S: [1, 0], W: [0, -1] }; const OPP = { N: 'S', E: 'W', S: 'N', W: 'E' };
  while (queue.length) { const [r, c] = queue.shift(); for (const d of conn[r][c]) { const nr = r + D[d][0], nc = c + D[d][1]; if (nr < 0 || nr > 2 || nc < 0 || nc > 2) continue; if (!conn[nr][nc].has(OPP[d])) continue; const k = nr + ',' + nc; if (!seen.has(k)) { seen.add(k); queue.push([nr, nc]); } } }
  return seen;
}

export function openPuzzle(puzzle, opts) {
  const { role, checkAnswer, onClose } = opts;
  const p = puzzle;
  let solved = false;

  const shell = (bodyHtml, footHtml = '') => `${modalHead(p.kicker, p.title, esc(p.intro), { role })}<div class="puzzle-body">${bodyHtml}</div><div class="puzzle-foot">${footHtml}</div>`;

  const modal = createModal('puzzle-panel', '', {
    tag: 'puzzle',
    onMount(panel, close, entry) {
      panel.innerHTML = `<div class="puzzle-head"><div><div class="puzzle-kicker">${esc(p.kicker)}</div><div class="puzzle-title">${esc(p.title)}</div><div class="puzzle-intro">${esc(p.intro)}</div></div><button class="icon-btn modal-close" data-modal-close title="关闭 (Esc)">×</button></div>
        <div class="puzzle-body"><div class="puzzle-prompt">${esc(p.prompt)}</div><div id="pz-stage"></div><div id="pz-error" class="puzzle-error"></div></div>
        <div class="puzzle-foot"><div id="pz-hint" class="puzzle-hint-text hidden"></div><div id="pz-rolehint" class="puzzle-hint-text role-hint"></div><div class="spacer"></div><div class="puzzle-actions"><button id="pz-hint-btn" class="btn btn-small"><span>机关旁注</span></button><button id="pz-clear-btn" class="btn btn-small"><span>重来</span></button><button id="pz-cancel-btn" class="btn btn-small"><span>先离开</span></button><button id="pz-submit-btn" class="btn btn-primary btn-small"><span>验证答案</span></button></div></div>`;
      const stage = $('#pz-stage', panel);
      const errEl = $('#pz-error', panel);
      const hintEl = $('#pz-hint', panel);
      const roleHint = p.roleHints?.[role];
      const rhEl = $('#pz-rolehint', panel);
      if (roleHint && rhEl) rhEl.innerHTML = `<span class="hint-role-mark">${esc(ROLES[role]?.strength || '专长')} · 旁注</span> ${esc(roleHint)}`; else rhEl?.classList.add('hidden');
      $('#pz-hint-btn', panel)?.addEventListener('click', () => { hintEl.textContent = p.hint || '仔细阅读档案里的线索。'; hintEl.classList.toggle('hidden'); });
      $('#pz-cancel-btn', panel)?.addEventListener('click', () => close());
      let getAnswer = () => null; let reset = () => {};
      let answerEl = null;
      const submitBtn = $('#pz-submit-btn', panel);
      const clearBtn = $('#pz-clear-btn', panel);
      let busy = false;
      const showError = (msg) => { if (errEl) errEl.textContent = msg || ''; };
      const finish = async () => {
        if (busy || solved) return;
        busy = true; showError(''); submitBtn.disabled = true;
        const ans = getAnswer();
        try {
          const res = await checkAnswer(ans);
          if (res?.ok) {
            solved = true;
            const pb = panel.querySelector('.puzzle-body'), pf = panel.querySelector('.puzzle-foot');
            if (pb) pb.innerHTML = `<div class="puzzle-success"><div class="kicker">THE MECHANISM YIELDS</div><h3>${esc(res.title || p.title)}</h3><p>${esc(res.solvedText || p.solvedText || '机关打开了。')}</p></div>`;
            if (pf) pf.innerHTML = `<div class="spacer"></div><div class="puzzle-actions"><button id="pz-done-btn" class="btn btn-primary btn-small"><span>收下线索 · 继续</span></button></div>`;
            $('#pz-done-btn', panel)?.addEventListener('click', () => close('solved'));
            audio.playSfx('puzzle_success', 0.8);
          } else {
            showError(res?.error || '机关纹丝不动。再检查一下线索。');
            audio.playSfx('puzzle_fail', 0.65);
            panel.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 220 });
          }
        } catch (e) {
          showError('服务器没有回应。请稍后再试。');
        } finally { busy = false; if (submitBtn) submitBtn.disabled = false; }
      };
      submitBtn?.addEventListener('click', finish);
      clearBtn?.addEventListener('click', () => { showError(''); reset(); });

      const api = buildStage(p, stage, { role, onChange: () => {}, onKey: () => {} });
      getAnswer = api.getAnswer; reset = api.reset;

      const onKeyDown = (ev) => {
        if (solved || busy) return;
        if (ev.target && ['INPUT', 'TEXTAREA'].includes(ev.target.tagName)) return;
        if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); finish(); return; }
        api.onKey?.(ev);
      };
      window.addEventListener('keydown', onKeyDown);
      entry.onClose = (reason) => { window.removeEventListener('keydown', onKeyDown); if (onClose) onClose(reason, solved); };
    },
  });
  return modal;
}

function buildStage(p, el, { role }) {
  const type = p.type; const d = p.data || {};
  switch (type) {
    case 'clock': return buildClock(el, d);
    case 'books':
    case 'order': return buildOrder(el, d.items || d.books, d.answer.length);
    case 'seating': return buildSeating(el, d);
    case 'sequence': return buildSequence(el, d);
    case 'melody': return buildMelody(el, d, role);
    case 'code': return buildCode(el, d);
    case 'cipher': return buildCipher(el, d);
    case 'pipes': return buildPipes(el, d);
    case 'deduce': return buildDeduce(el, d);
    case 'rings': return buildRings(el, d);
    case 'weights': return buildWeights(el, d);
    case 'symbols': return buildSymbols(el, d);
    default:
      el.innerHTML = '<p class="puzzle-note">这个机关暂时无法辨认。</p>';
      return { getAnswer: () => null, reset() {} };
  }
}

function buildClock(el, d) {
  let hour = 9, minute = 15;
  el.innerHTML = `<div class="clock-stage">
    <div class="clock-face-ui" id="clk-face">
      <div class="clock-pin"></div>
      <div class="clock-hand-ui clock-hand-hour" id="clk-hour"></div>
      <div class="clock-hand-ui clock-hand-minute" id="clk-minute"></div>
    </div>
    <div class="clock-controls">
      <div class="clock-readout" id="clk-readout">09:15</div>
      <div class="clock-ctrl-row"><span>时针</span><div><button class="puzzle-icon-btn" data-clk="h-1">−1</button><button class="puzzle-icon-btn" data-clk="h+1">+1</button></div></div>
      <div class="clock-ctrl-row"><span>分针</span><div><button class="puzzle-icon-btn" data-clk="m-10">−10</button><button class="puzzle-icon-btn" data-clk="m-1">−1</button><button class="puzzle-icon-btn" data-clk="m+1">+1</button><button class="puzzle-icon-btn" data-clk="m+10">+10</button></div></div>
      <p class="puzzle-note">钟摆还在走，指针却死死停住。把时间拨回那场大火开始的那一刻。</p>
    </div>
  </div>`;
  const face = $('#clk-face', el);
  for (let k = 0; k < 60; k++) {
    const t = document.createElement('div'); t.className = 'tickmark'; t.style.transform = `rotate(${k * 6}deg) translateY(0px)`; t.style.height = k % 5 === 0 ? '11px' : '5px'; t.style.top = '6px'; if (k % 5 !== 0) t.style.opacity = '.45';
    // tick marks must pivot from center: simpler using CSS transform on wrapper positioned center
    t.style.left = '50%'; t.style.top = '50%'; t.style.transformOrigin = '0 0'; t.style.transform = `rotate(${k * 6}deg) translateY(-124px)`; t.style.marginLeft = '-1px'; t.style.marginTop = '0';
    face.appendChild(t);
  }
  for (let n = 1; n <= 12; n++) {
    const a = n * Math.PI / 6; const num = document.createElement('div'); num.className = 'clock-num'; num.textContent = String(n);
    num.style.transform = `translate(${Math.sin(a) * 98}px, ${-Math.cos(a) * 98}px)`; face.appendChild(num);
  }
  const hourHand = $('#clk-hour', face), minuteHand = $('#clk-minute', face), readout = $('#clk-readout', el);
  const render = () => {
    hour = ((hour - 1) % 12 + 12) % 12 + 1; minute = ((minute % 60) + 60) % 60;
    const ma = minute * 6; const ha = ((hour % 12) + minute / 60) * 30;
    hourHand.style.transform = `rotate(${ha}deg)`; minuteHand.style.transform = `rotate(${ma}deg)`;
    readout.textContent = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  };
  const h = (ev) => { const b = ev.target.closest('[data-clk]'); if (!b) return; const k = b.dataset.clk; if (k === 'h-1') hour--; else if (k === 'h+1') hour++; else if (k === 'm-10') minute -= 10; else if (k === 'm-1') minute--; else if (k === 'm+1') minute++; else if (k === 'm+10') minute += 10; render(); audio.playSfx('pickup', 0.25); };
  el.addEventListener('click', h);
  render();
  return { getAnswer: () => ({ hour, minute }), reset: () => { hour = 9; minute = 15; render(); }, onKey: (ev) => { if (ev.key === 'ArrowUp') { hour++; render(); } else if (ev.key === 'ArrowDown') { hour--; render(); } else if (ev.key === 'ArrowRight') { minute++; render(); } else if (ev.key === 'ArrowLeft') { minute--; render(); } } };
}

function buildOrder(el, items, need) {
  let selected = [];
  const gridClass = items.length === 5 ? 'cols-5' : '';
  const render = () => {
    el.innerHTML = `<div class="option-grid ${gridClass}">${items.map((it, i) => {
      const idx = selected.indexOf(it.id);
      const cls = it.id && String(it.id).length && (it.sub?.includes('夜莺') || it.id === 'nightingale') ? 'book' : '';
      return `<button class="option-card ${cls} ${idx >= 0 ? 'selected' : ''}" data-id="${esc(it.id)}" style="--card-color:${it.color || '#9f8259'};${it.bg ? `--card-bg:${it.bg};` : ''}">
        <span class="option-index">${idx >= 0 ? '0' + (idx + 1) : ''}</span>
        <b>${esc(it.name || it.label)}</b><small>${esc(it.sub || it.hint || '')}</small>
      </button>`;
    }).join('')}</div>
    <div class="order-sequence">${selected.length ? selected.map((id) => { const it = items.find((x) => x.id === id); return `<span class="seq-chip">${esc(it?.name || it?.label || id)}</span>`; }).join('<span class="seq-arrow">→</span>') : `<span>按顺序点击 ${need} 项；点击已选项可撤回。</span>`}</div>`;
  };
  const click = (ev) => {
    const b = ev.target.closest('[data-id]'); if (!b) return;
    const id = b.dataset.id; const pos = selected.indexOf(id);
    if (pos >= 0) selected.splice(pos, 1); else if (selected.length < need) selected.push(id);
    if (selected.length > need) selected.shift();
    audio.playSfx('pickup', 0.32); render();
  };
  el.addEventListener('click', click); render();
  return { getAnswer: () => selected.slice(), reset: () => { selected = []; render(); } };
}

function buildSeating(el, d) {
  const guests = d.guests; let assignment = {}; let selectedGuest = null;
  guests.forEach((g) => { assignment[g.id] = null; });
  const positions = [];
  for (let seat = 1; seat <= 6; seat++) { const a = -Math.PI / 2 + (seat - 1) * Math.PI / 3; positions.push({ x: 50 + Math.cos(a) * 44, y: 50 + Math.sin(a) * 44 }); }
  const render = () => {
    const seated = Object.entries(assignment).filter(([, v]) => v);
    el.innerHTML = `<div class="seating-ui">
      <div class="seat-table-wrap">
        <div class="seat-table"><div class="seat-table-center">冬至晚宴<br><small style="font-family:var(--latin);font-size:11px;letter-spacing:.1em;color:var(--gold)">1792 · 霜月</small></div></div>
        ${positions.map((pos, i) => {
          const num = i + 1; const gid = assignment[num]; const g = guests.find((x) => x.id === gid);
          return `<button class="seat-slot ${g ? 'occupied' : ''}" data-seat="${num}" style="left:${pos.x}%;top:${pos.y}%"><small>${num} 号席</small><b>${g ? esc(g.name) : '空席'}</b></button>`;
        }).join('')}
      </div>
      <div class="seating-side">
        <h4>宾客名牌 <small style="font-size:11px;color:var(--muted);font-family:var(--body)">${selectedGuest ? '已拿起一张名牌，点击席位放下' : '点击名牌，再点击席位'}</small></h4>
        <div class="guest-list">${guests.map((g) => { const placed = seated.some(([, v]) => v === g.id); return `<button class="guest-chip ${placed ? 'placed' : ''} ${selectedGuest === g.id ? 'selected' : ''}" data-guest="${g.id}" ${placed ? 'disabled' : ''}><b>${esc(g.name)}</b><small>${esc(g.sub)}</small></button>`; }).join('')}</div>
        <h4 style="margin-top:14px">席位图线索</h4>
        <ol class="seating-rules">${d.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>
      </div>
    </div>`;
  };
  const click = (ev) => {
    const guestBtn = ev.target.closest('[data-guest]');
    if (guestBtn && !guestBtn.disabled) { selectedGuest = selectedGuest === guestBtn.dataset.guest ? null : guestBtn.dataset.guest; audio.playSfx('pickup', 0.3); render(); return; }
    const seatBtn = ev.target.closest('[data-seat]');
    if (!seatBtn) return;
    const seat = Number(seatBtn.dataset.seat); const current = assignment[seat];
    if (selectedGuest) {
      for (const k of Object.keys(assignment)) if (assignment[k] === selectedGuest) assignment[k] = null;
      if (current) assignment[seat] = null;
      assignment[seat] = selectedGuest; selectedGuest = null;
    } else if (current) { assignment[seat] = null; selectedGuest = current; }
    audio.playSfx('pickup', 0.3); render();
  };
  el.addEventListener('click', click); render();
  return { getAnswer: () => Object.fromEntries(Object.entries(assignment).filter(([, v]) => v).map(([k, v]) => [k, v])), reset: () => { assignment = {}; guests.forEach((g) => { assignment[g.id] = null; }); selectedGuest = null; render(); } };
}

function buildSequence(el, d) {
  let order = [];
  const render = () => {
    el.innerHTML = `<div class="ingredient-grid">${d.ingredients.map((it) => `<button class="ingredient-chip ${order.includes(it.id) ? 'selected' : ''}" data-ing="${it.id}" style="--ing-color:${it.color}"><span class="ing-glyph">${esc(it.glyph)}</span><span><b>${esc(it.name)}</b><small>${esc(it.sub)}</small></span></button>`).join('')}</div>
      <div class="sequence-tray">${[0, 1, 2].map((i) => { const id = order[i]; const it = d.ingredients.find((x) => x.id === id); return `<button class="tray-slot ${it ? 'filled' : ''}" data-slot="${i}" style="${it ? `--slot-color:${it.color}55;border-color:${it.color}` : ''}" title="${it ? '点击撤回' : ''}">${it ? esc(it.glyph) : i + 1}</button>`; }).join('<span class="seq-arrow">→</span>')}<span style="margin-left:8px;font-size:12px;color:var(--muted)">按顺序加入蒸馏瓶</span></div>`;
  };
  const click = (ev) => {
    const ing = ev.target.closest('[data-ing]'); if (ing) { const id = ing.dataset.ing; if (!order.includes(id) && order.length < 3) { order.push(id); audio.playSfx('pickup', 0.35); render(); } return; }
    const slot = ev.target.closest('[data-slot]'); if (slot) { const i = Number(slot.dataset.slot); if (order[i]) { order.splice(i, 1); render(); } }
  };
  el.addEventListener('click', click); render();
  return { getAnswer: () => order.slice(), reset: () => { order = []; render(); } };
}

function buildMelody(el, d, role) {
  let notes = []; const freqs = { 1: 261.63, 2: 293.66, 3: 329.63, 4: 349.23, 5: 392.0, 6: 440.0, 7: 493.88 };
  const render = () => {
    el.innerHTML = `<div class="melody-ui">
      <div class="melody-display">${Array.from({ length: 6 }).map((_, i) => { const n = notes[i]; const k = d.keys.find((x) => x.n === n); return `<div class="melody-note-chip ${n ? '' : 'empty'}">${k ? k.label : '·'}</div>`; }).join('')}</div>
      <div class="melody-keys">${d.keys.map((k) => `<button class="melody-key" data-note="${k.n}" data-freq="${freqs[k.n]}"><b>${k.label}</b><small>${k.cn}</small></button>`).join('')}</div>
      <p class="puzzle-note">${esc(d.hint || '按下音键试听并记录旋律；六个音之后自动停止录入。')}</p>
    </div>`;
  };
  const click = (ev) => {
    const k = ev.target.closest('[data-note]'); if (!k) return;
    const n = Number(k.dataset.note); const f = Number(k.dataset.freq);
    audio.tone(f, 0.9, 'sine', 0.14); audio.tone(f * 2.01, 0.4, 'sine', 0.045);
    k.classList.add('pressed'); setTimeout(() => k.classList.remove('pressed'), 120);
    if (notes.length < 6) { notes.push(n); render(); }
  };
  el.addEventListener('click', click); render();
  return { getAnswer: () => notes.slice(), reset: () => { notes = []; render(); }, onKey: (ev) => { if (ev.key === 'Backspace' && notes.length) { notes.pop(); render(); } } };
}

function buildCode(el, d) {
  const len = d.length || 4; let digits = '';
  const render = () => {
    el.innerHTML = `<div class="code-ui"><div class="code-display">${Array.from({ length: len }).map((_, i) => `<div class="code-slot ${i === digits.length ? 'active' : ''}">${digits[i] ?? '·'}</div>`).join('')}</div>
      <div class="numpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-digit="${n}">${n}</button>`).join('')}<button class="wide" data-act="back">退格</button><button data-digit="0">0</button><button data-act="clear">清除</button></div>
      <p class="puzzle-note">${esc(d.glyphs || '输入密码')} · 也可以直接用键盘输入数字</p></div>`;
  };
  const press = (digit) => { if (digits.length < len) { digits += String(digit); audio.tone(520 + Number(digit) * 28, 0.14, 'triangle', 0.08); render(); } };
  const click = (ev) => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.digit) press(b.dataset.digit); else if (b.dataset.act === 'back') { digits = digits.slice(0, -1); render(); } else if (b.dataset.act === 'clear') { digits = ''; render(); } };
  el.addEventListener('click', click); render();
  return { getAnswer: () => digits, reset: () => { digits = ''; render(); }, onKey: (ev) => { if (/^[0-9]$/.test(ev.key)) press(ev.key); else if (ev.key === 'Backspace') { digits = digits.slice(0, -1); render(); } } };
}

function buildCipher(el, d) {
  let shift = 0; const cipher = d.cipherText || 'ODSLV';
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  el.innerHTML = `<div class="cipher-ui">
    <div class="cipher-wheel" id="cipher-wheel"><div class="cipher-pointer"></div></div>
    <div class="cipher-side">
      <div class="kicker" style="margin-bottom:6px">密文 · CIPHER</div>
      <div class="cipher-text" id="cipher-text">${esc(cipher)}</div>
      <div class="kicker" style="margin-bottom:6px">译文 · PLAINTEXT</div>
      <div class="cipher-plain" id="cipher-plain">……</div>
      <div class="cipher-slider-row"><button class="puzzle-icon-btn" data-shift="-1">−</button><input id="cipher-range" type="range" min="0" max="25" step="1" value="0"><button class="puzzle-icon-btn" data-shift="1">+</button><span class="cipher-shift" id="cipher-shift">0</span></div>
      <p class="puzzle-note">每个字母向前移动相同的格数，直到它译成一个有意义的拉丁词。</p>
    </div>
  </div>`;
  const wheel = $('#cipher-wheel', el);
  const outer = [], inner = [];
  for (let i = 0; i < 26; i++) {
    const outerLetter = document.createElement('div'); outerLetter.className = 'cipher-letter'; outerLetter.textContent = letters[i];
    const a = i * 360 / 26; outerLetter.style.transform = `rotate(${a}deg) translateY(-100px) rotate(${-a}deg)`; wheel.appendChild(outerLetter); outer.push(outerLetter);
  }
  const innerRing = document.createElement('div'); innerRing.style.cssText = 'position:absolute;inset:0;transform-origin:50% 50%;transition:transform .25s ease'; wheel.appendChild(innerRing);
  for (let i = 0; i < 26; i++) {
    const l = document.createElement('div'); l.className = 'cipher-letter outer'; l.textContent = letters[i];
    const a = i * 360 / 26; l.style.transform = `rotate(${a}deg) translateY(-68px) rotate(${-a}deg)`; innerRing.appendChild(l); inner.push(l);
  }
  const plainEl = $('#cipher-plain', el), shiftEl = $('#cipher-shift', el), range = $('#cipher-range', el);
  let plain = '';
  const render = () => {
    shift = ((shift % 26) + 26) % 26;
    plain = [...cipher].map((ch) => { const idx = letters.indexOf(ch.toUpperCase()); return idx >= 0 ? letters[(idx - shift + 26) % 26] : ch; }).join('');
    plainEl.textContent = plain; shiftEl.textContent = String(shift); range.value = String(shift);
    innerRing.style.transform = `rotate(${-shift * 360 / 26}deg)`;
  };
  range.addEventListener('input', () => { shift = Number(range.value); render(); });
  el.addEventListener('click', (ev) => { const b = ev.target.closest('[data-shift]'); if (!b) return; shift += Number(b.dataset.shift); render(); audio.playSfx('pickup', 0.2); });
  render();
  return { getAnswer: () => ({ shift }), reset: () => { shift = 0; render(); }, onKey: (ev) => { if (ev.key === 'ArrowRight') { shift++; render(); } else if (ev.key === 'ArrowLeft') { shift--; render(); } } };
}

function buildPipes(el, d) {
  let rotations = d.initial.flat().slice();
  const render = () => {
    const reach = reachablePipes(rotations, d);
    el.innerHTML = `<div class="pipes-ui">
      <div class="pipes-board">${rotations.map((rot, i) => { const r = Math.floor(i / 3), c = i % 3; const shape = d.base[r][c]; const isReach = reach.has(r + ',' + c); const color = isReach ? '#62b1a7' : '#4d666d'; return `<button class="pipe-cell" data-i="${i}" title="点击顺时针旋转铜管">${pipeSvg(shape, rot, color, !isReach)}<span class="pipe-foot">${r + 1}·${c + 1}</span></button>`; }).join('')}</div>
      <div class="pipe-legend">
        <p><span class="pipe-swatch swatch-blue"></span> 蓝色药管：从左侧入口进入，通向右下角出口。</p>
        <p><span class="pipe-swatch swatch-red"></span> 红色支管：废弃的“育婴室”供药管，不要接通。</p>
        <p>点击任意一格，使铜管顺时针旋转 90°。当蓝色管路首尾相连，铁闩就会自行弹开。</p>
        <p style="color:var(--gold-3);font-size:12px">提示：入口在左中（第 2 行第 1 列），出口在右下（第 3 行第 3 列）。</p>
      </div>
    </div>`;
  };
  const click = (ev) => { const b = ev.target.closest('[data-i]'); if (!b) return; const i = Number(b.dataset.i); rotations[i] = (rotations[i] + 1) % 4; audio.tone(170 + i * 14, 0.18, 'square', 0.045); audio.playSfx('chain', 0.22); render(); };
  el.addEventListener('click', click); render();
  return { getAnswer: () => ({ rotations: rotations.slice() }), reset: () => { rotations = d.initial.flat().slice(); render(); } };
}

function buildDeduce(el, d) {
  let answers = d.questions.map(() => null);
  const render = () => {
    el.innerHTML = `<div class="deduce-ui">${d.questions.map((q, qi) => `<div class="deduce-q"><h4><span>0${qi + 1}</span>${esc(q.q)}</h4><div class="deduce-options">${q.options.map((o) => `<button class="deduce-option ${answers[qi] === o.id ? 'selected' : ''}" data-q="${qi}" data-o="${o.id}"><b>${esc(o.label)}</b><small>${esc(o.sub || '')}</small></button>`).join('')}</div></div>`).join('')}</div>`;
  };
  const click = (ev) => { const b = ev.target.closest('[data-q]'); if (!b) return; answers[Number(b.dataset.q)] = b.dataset.o; audio.playSfx('pickup', 0.24); render(); };
  el.addEventListener('click', click); render();
  return { getAnswer: () => answers.slice(), reset: () => { answers = d.questions.map(() => null); render(); } };
}

function buildRings(el, d) {
  let vals = d.answer.map(() => 1);
  const render = () => {
    el.innerHTML = `<div class="rings-ui">${d.labels.map((label, i) => `<div class="ring-row"><span class="ring-label">${esc(label)}</span><button class="puzzle-icon-btn" data-ring="${i}" data-d="-1">−</button><span class="ring-dial">${['一', '二', '三', '四'][vals[i] - 1] || vals[i]}</span><button class="puzzle-icon-btn" data-ring="${i}" data-d="1">+</button></div>`).join('')}
      <p class="rings-caption">四枚银环分别对应 1、2、3、4 四个音级；从上到下拨到摇篮曲真正的音序。</p></div>`;
  };
  const click = (ev) => { const b = ev.target.closest('[data-ring]'); if (!b) return; const i = Number(b.dataset.ring); vals[i] = ((vals[i] - 1 + Number(b.dataset.d) + 4) % 4) + 1; audio.tone(260 + vals[i] * 55 + i * 20, 0.25, 'triangle', 0.08); render(); };
  el.addEventListener('click', click); render();
  return { getAnswer: () => vals.slice(), reset: () => { vals = d.answer.map(() => 1); render(); } };
}

function buildWeights(el, d) {
  const weights = d.weights; const place = Object.fromEntries(weights.map((w) => [w.id, null])); let selected = null;
  const sum = (side) => weights.filter((w) => place[w.id] === side).reduce((n, w) => n + w.value, 0);
  const render = () => {
    const l = sum('left'), r = sum('right'); const diff = Math.max(-10, Math.min(10, (r - l) * 2.4));
    el.innerHTML = `<div class="weights-ui">
      <div class="scale-stage">
        <div class="scale-post"></div><div class="scale-base"></div><div class="scale-pivot"></div>
        <div class="scale-beam" style="transform:rotate(${diff}deg)"></div>
        <div class="scale-pan left" data-pan="left"><small style="position:absolute;top:-20px;color:var(--muted);font-size:11px">左盘 · ${l} 磅</small>${weights.filter((w) => place[w.id] === 'left').map((w) => `<button class="pan-weight" data-remove="${w.id}" style="--weight-color:${w.color}" title="点击取下">${esc(w.name)} ${w.value}</button>`).join('') || '<span class="pan-empty">点击砝码，再点击此盘</span>'}</div>
        <div class="scale-pan right" data-pan="right"><small style="position:absolute;top:-20px;color:var(--muted);font-size:11px">右盘 · ${r} 磅</small>${weights.filter((w) => place[w.id] === 'right').map((w) => `<button class="pan-weight" data-remove="${w.id}" style="--weight-color:${w.color}" title="点击取下">${esc(w.name)} ${w.value}</button>`).join('') || '<span class="pan-empty">点击砝码，再点击此盘</span>'}</div>
      </div>
      <div class="weights-tray">${weights.map((w) => { const where = place[w.id]; return `<button class="weight-chip ${selected === w.id ? 'selected' : ''}" data-weight="${w.id}" style="--weight-color:${w.color};${where ? 'opacity:.38' : ''}" ${where ? 'disabled' : ''}><span class="w-dot"></span><span><b>${w.name} · ${w.value} 磅</b><small>${where === 'left' ? '已在左盘' : where === 'right' ? '已在右盘' : '点击选中'}</small></span></button>`; }).join('')}</div>
      <p class="puzzle-note" style="text-align:center">四枚砝码必须全部上盘。当前：左 ${l} 磅 / 右 ${r} 磅。两盘各重 5 磅时，钟锤才会落下。</p>
    </div>`;
  };
  const click = (ev) => {
    const rem = ev.target.closest('[data-remove]'); if (rem) { place[rem.dataset.remove] = null; selected = null; render(); return; }
    const pan = ev.target.closest('[data-pan]'); if (pan && selected) { place[selected] = pan.dataset.pan; audio.playSfx('pickup', 0.35); selected = null; render(); return; }
    const chip = ev.target.closest('[data-weight]'); if (chip && !chip.disabled) { selected = selected === chip.dataset.weight ? null : chip.dataset.weight; render(); }
  };
  el.addEventListener('click', click); render();
  return { getAnswer: () => ({ left: weights.filter((w) => place[w.id] === 'left').map((w) => w.id), right: weights.filter((w) => place[w.id] === 'right').map((w) => w.id) }), reset: () => { weights.forEach((w) => { place[w.id] = null; }); selected = null; render(); } };
}

function buildSymbols(el, d) {
  const opts = d.options; let vals = d.answer.map((_, i) => [1, 4, 5, 2][i % 4] ?? 0);
  // 避免开局恰好等于答案
  if (vals.every((v, i) => opts[v]?.id === d.answer[i])) vals = vals.map((v, i) => (v + 1 + (i % 2)) % opts.length);
  const render = () => {
    el.innerHTML = `<div class="symbols-ui"><div class="symbol-dials">${vals.map((v, i) => { const o = opts[v]; return `<div class="symbol-dial"><span class="dial-index">第 ${i + 1} 象</span><div class="symbol-glyph">${esc(o.glyph)}</div><div class="symbol-name">${esc(o.name)}</div><div class="dial-btns"><button class="puzzle-icon-btn" data-sym="${i}" data-d="-1">◀</button><button class="puzzle-icon-btn" data-sym="${i}" data-d="1">▶</button></div></div>`; }).join('')}</div>
      <p class="puzzle-note" style="text-align:center">转动四只石盘，让它们从左到右排成口诀所说的四象。</p></div>`;
  };
  const click = (ev) => { const b = ev.target.closest('[data-sym]'); if (!b) return; const i = Number(b.dataset.sym); vals[i] = (vals[i] + Number(b.dataset.d) + opts.length) % opts.length; audio.tone(210 + i * 44, 0.2, 'triangle', 0.07); render(); };
  el.addEventListener('click', click); render();
  return { getAnswer: () => vals.map((v) => opts[v].id), reset: () => { vals = vals.map(() => 0); render(); } };
}
