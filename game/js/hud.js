// 游戏内 HUD：地点/目标、队伍、交互提示、追猎计时与格挡环、倒地遮罩、聊天。
import { ROLES, ROLE_ORDER, FACTIONS, CHAPTERS, ZONES, STANCE_LABEL, gameClock } from '../../shared/content.js';
import { getObjectives, getProgress, activeRoles } from '../../shared/engine.js';
import { $, $$, esc, assetUrl, portraitStyle, factionOf, fmtClock } from './ui-core.js';
import { audio } from './audio.js';
import { toast } from './fx.js';

export class HUD {
  constructor(net, handlers = {}) {
    this.net = net;
    this.handlers = handlers;
    this.you = null;
    this.state = null;
    this.chatOpen = false;
    this.unread = 0;
    this.lastRenderedChats = 0;
    this._bind();
    audio.addEventListener('mutechange', () => this.refreshSoundButton());
  }

  _bind() {
    $('#btn-sound')?.addEventListener('click', () => {
      const m = audio.toggleMute();
      toast(m ? '声音已静音' : '声音已恢复', 'info', 1800);
    });
    $('#btn-chat-toggle')?.addEventListener('click', () => this.toggleChat());
    $('#btn-chat-close')?.addEventListener('click', () => this.toggleChat(false));
    $('#chat-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('#chat-input');
      const text = (input?.value || '').trim();
      if (!text) return;
      this.net.chat(text);
      input.value = '';
    });
    $('#btn-guard')?.addEventListener('click', () => {
      const w = this.state?.hunt?.windup;
      if (w && w.target === this.you) this.net.guard(w.id);
      else toast('守夜人还没有向你扑来。', 'warn', 1600);
    });
    $('#btn-counter')?.addEventListener('click', () => this.net.counter());
    this.refreshSoundButton();
    this.net.addEventListener('chat', (ev) => {
      this.renderChats();
      if (!this.chatOpen) { this.unread++; this.updateUnread(); }
    });
  }

  refreshSoundButton() {
    const b = $('#btn-sound');
    if (!b) return;
    b.querySelector('b').textContent = audio.muted ? '静音' : '音';
    b.title = audio.muted ? '点击恢复声音' : '点击静音';
  }

  setState(state, you) {
    this.state = state;
    this.you = you;
    if (!state) return;
    this.updateAll();
  }

  updateAll() {
    const s = this.state, you = this.you;
    if (!s) return;
    const p = s.players?.[you];
    const zone = ZONES[p?.zone] || ZONES.forecourt;
    const ch = CHAPTERS[Math.min(s.chapter ?? 0, CHAPTERS.length - 1)] || CHAPTERS[0];
    const floor = $('#hud-floor'); if (floor) floor.textContent = `${zone.group === 'town' ? '圣奥班' : '黑棘庄园'} · ${zone.floor}`;
    const zn = $('#hud-zone'); if (zn) zn.textContent = zone.short || zone.name;
    const hc = $('#hud-chapter'); if (hc) hc.textContent = `${ch.kicker} · ${ch.title}`;
    const hr = $('#hud-room'); if (hr) hr.textContent = `房间 ${this.net.roomCode || '-----'}`;
    const clock = $('#hud-clock'); if (clock) clock.textContent = s.phase === 'playing' ? gameClock(s) : s.phase === 'ended' ? '黎明' : '子时';
    // objectives
    const objs = getObjectives(s);
    const primary = objs.find((o) => !o.done) || objs[objs.length - 1] || objs[0];
    const prog = getProgress(s);
    const ot = $('#objective-text'); if (ot) ot.textContent = primary ? primary.title : '自由探索';
    const od = $('#objective-detail');
    if (od) {
      const extras = objs.filter((o) => o !== primary && !o.done).map((o) => o.title).join('　·　');
      od.textContent = `${primary?.detail || ''}${extras ? '　｜　' + extras : ''}`;
    }
    this.renderParty(s, you);
    // sound / downed / prompts
    this.updateDowned();
    this.updateHuntBanner();
    const ctr = $('#hud-controls');
    if (ctr) {
      ctr.innerHTML = s.hunt?.active
        ? '<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 奔跑</span><span><kbd>F</kbd> 格挡</span><span><kbd>R</kbd> 反杀</span><span><kbd>E</kbd> 救起同伴</span><span><kbd>Tab</kbd> 卷宗</span>'
        : '<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 行走</span><span><kbd>Shift</kbd> 疾行</span><span><kbd>拖拽鼠标</kbd> 环视</span><span><kbd>E</kbd> 交互</span><span><kbd>Tab</kbd> 卷宗</span><span><kbd>Enter</kbd> 交谈</span>';
    }
    this.renderChats();
  }

  renderParty(s, you) {
    const panel = $('#party-panel');
    if (!panel) return;
    const order = ROLE_ORDER.filter((r) => s.players?.[r]);
    panel.innerHTML = order.map((r) => {
      const p = s.players[r];
      const role = ROLES[r];
      const f = factionOf(p.faction || role.baseFaction);
      const offline = p.connected === false;
      const dead = p.downed;
      const hp = Math.max(0, Math.min(100, p.hp ?? 100));
      const status = offline ? '失联' : dead ? '倒地' : '';
      return `<div class="party-card ${r === you ? 'you' : ''} ${dead ? 'dead' : ''} ${offline ? 'offline' : ''}" data-role="${r}">
        <div class="party-avatar" style="${portraitStyle(role.portrait)}"></div>
        <div class="party-main">
          <div class="party-name"><span>${esc(p.name || role.name)}${r === you ? '（你）' : ''}</span><i>${f.glyph} ${esc(f.name)}</i></div>
          <div class="party-role">${esc(role.epithet)}${status ? ` · <span class="party-dead-tag">${status}</span>` : ''}</div>
          <div class="party-hp"><i class="${hp >= 60 ? 'full' : ''}" style="width:${hp}%"></i></div>
        </div>
      </div>`;
    }).join('');
  }

  setPrompt(interact) {
    const el = $('#interact-prompt');
    if (!el) return;
    if (!interact) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    const label = $('#interact-label'), detail = $('#interact-detail'), key = el.querySelector('.keycap');
    if (key) key.textContent = interact.kind === 'revive' ? 'E' : 'E';
    if (label) label.textContent = interact.label;
    if (detail) detail.textContent = interact.detail || '';
  }

  updateDowned() {
    const s = this.state, you = this.you;
    const p = s?.players?.[you];
    const overlay = $('#downed-overlay');
    if (!overlay) return;
    if (s?.phase === 'playing' && p?.downed) {
      overlay.classList.remove('hidden');
      const title = $('#downed-title'), desc = $('#downed-desc');
      if (title) title.textContent = s.hunt?.active ? '守夜人将你拖入了黑暗' : '你倒下了';
      if (desc) desc.innerHTML = s.hunt?.active
        ? '你还能听见钟声。等待同伴靠近并按 <kbd>E</kbd> 将你救起——若所有人倒下，长夜将不再结束。'
        : '等待同伴靠近并按 <kbd>E</kbd> 将你救起。';
    } else overlay.classList.add('hidden');
  }

  timeRemainMs() {
    const h = this.state?.hunt;
    if (!h?.active) return 0;
    return Math.max(0, Math.min((this.state.settings?.huntSeconds || 150) * 1000, h.endsAt - (this.state.serverNow || Date.now())));
  }

  updateHuntBanner() {
    const s = this.state; const banner = $('#hunt-banner'); if (!banner) return;
    if (!s?.hunt?.active) { banner.classList.add('hidden'); $('#quick-actions')?.classList.add('hidden'); $('#defense-hud')?.classList.add('hidden'); return; }
    banner.classList.remove('hidden');
    const total = (s.settings?.huntSeconds || 150) * 1000;
    const rem = this.timeRemainMs();
    const mm = Math.floor(rem / 60000), ss = Math.floor((rem % 60000) / 1000);
    const timer = $('#hunt-timer'); if (timer) timer.textContent = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
    const bar = $('#hunt-progress'); if (bar) bar.style.width = `${Math.max(0, Math.min(100, rem / total * 100))}%`;
    const qa = $('#quick-actions');
    if (qa) {
      const p = s.players?.[this.you];
      if (p?.downed) qa.classList.add('hidden'); else qa.classList.remove('hidden');
    }
  }

  tickDefense(world) {
    const s = this.state, you = this.you;
    if (!s || s.phase !== 'playing') return;
    const hunt = s.hunt;
    const defense = $('#defense-hud');
    const qa = $('#quick-actions');
    if (!hunt?.active) {
      if (defense) defense.classList.add('hidden');
      if (qa) qa.classList.add('hidden');
      return;
    }
    this.updateHuntBanner();
    const now = Date.now(); // 注意：windup.at 来自服务器时钟；同一台电脑下无偏差，局域网另一台设备至多误差几十毫秒时仍可接受
    const w = hunt.windup;
    const local = world?.local;
    if (w && w.target === you && local?.zone === hunt.warden?.zone) {
      const dur = Math.max(300, w.at - w.startedAt);
      const k = Math.max(0, Math.min(1, (now - w.startedAt) / dur));
      defense?.classList.remove('hidden');
      const arc = $('#defense-ring-arc');
      if (arc) arc.setAttribute('stroke-dashoffset', String(213.6 * (1 - k)));
      const title = $('#defense-title'), desc = $('#defense-desc');
      if (title) title.textContent = k < 0.35 ? '守夜人扑来了！' : k < 0.78 ? '看准时机 ——' : '现在！';
      if (desc) desc.textContent = '按 F 格挡 · 格挡成功后趁僵直靠近按 R 反杀';
    } else {
      defense?.classList.add('hidden');
    }
    const p = s.players?.[you];
    if (qa) {
      if (p?.downed) qa.classList.add('hidden');
      else {
        qa.classList.remove('hidden');
        const guardBtn = $('#btn-guard'), counterBtn = $('#btn-counter');
        const wd = hunt.warden;
        const stunned = wd && wd.stunnedUntil > Date.now() && wd.zone === local?.zone;
        const near = wd && local && Math.hypot(wd.x - local.x, wd.z - local.z) < 4.6;
        if (guardBtn) { guardBtn.disabled = !(w && w.target === you); guardBtn.style.opacity = guardBtn.disabled ? .35 : 1; }
        if (counterBtn) { counterBtn.disabled = !(stunned && near); counterBtn.style.opacity = counterBtn.disabled ? .35 : 1; }
      }
    }
  }

  toggleChat(force = null) {
    this.chatOpen = force === null ? !this.chatOpen : force;
    const panel = $('#chat-panel');
    if (!panel) return;
    panel.classList.toggle('hidden', !this.chatOpen);
    if (this.chatOpen) {
      this.unread = 0; this.updateUnread(); this.renderChats();
      setTimeout(() => $('#chat-input')?.focus(), 30);
    }
  }

  updateUnread() {
    const el = $('#chat-unread'); if (!el) return;
    if (this.unread > 0) { el.textContent = String(this.unread); el.classList.remove('hidden'); }
    else el.classList.add('hidden');
  }

  renderChats() {
    const box = $('#chat-messages'); if (!box) return;
    const chats = this.net.chats || [];
    if (!this.chatOpen && chats.length === this.lastRenderedChats) return;
    box.innerHTML = chats.map((c) => {
      const mine = c.role === this.you;
      const name = ROLES[c.role]?.epithet?.split(' ')[0] || '宾客';
      return `<div class="chat-msg ${mine ? 'mine' : ''}"><b>${esc(c.name || name)}</b>：${esc(c.text)}</div>`;
    }).join('') || '<div class="chat-msg system">尚未有人说话。按 Enter 可与同伴交谈。</div>';
    box.scrollTop = box.scrollHeight;
    this.lastRenderedChats = chats.length;
  }
}
