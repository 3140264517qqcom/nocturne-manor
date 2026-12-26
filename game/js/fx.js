// 屏幕层特效：章节卡、突脸、提示条、受击闪屏与场景切换黑幕。
import { audio } from './audio.js';
import { CHAPTERS } from '/shared/content.js';

const SCARE_IMAGES = {
  nurse: '/assets/images/scares/nurse.jpg',
  camille: '/assets/images/scares/camille.jpg',
  mirror: '/assets/images/scares/mirror.jpg',
  warden: '/assets/images/scares/warden.jpg',
  ghost_girl: '/assets/images/scares/ghost_girl.jpg',
};

const SCARE_VARIANTS = {
  hall: { img: 'nurse', text: '“你终于来了……门，没有锁。”', sfx: 'jumpscare_1' },
  crypt: { img: 'camille', text: '“别让我变成她想要的东西……”', sfx: 'jumpscare_2' },
  musicbox: { img: 'camille', text: '“艾莉……是你吗？”', sfx: 'jumpscare_3' },
  mirror: { img: 'mirror', text: '“不要把镜中的字读反。”', sfx: 'jumpscare_2' },
  warden: { img: 'warden', text: '“把钟声留下。”', sfx: 'jumpscare_1' },
  ghost_girl: { img: 'ghost_girl', text: '“三声低，一声高……”', sfx: 'jumpscare_3' },
  nurse: { img: 'nurse', text: '“该换床单了。”', sfx: 'jumpscare_1' },
};

let scareTimer = null;
let chapterTimer = null;
let audioLock = false;

export function toast(text, tone = 'info', duration = 4200) {
  const root = document.getElementById('toasts');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${tone}`;
  el.textContent = text;
  root.appendChild(el);
  while (root.children.length > 4) root.removeChild(root.firstElementChild);
  const life = Math.min(11000, Math.max(1800, duration || 4200));
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 480);
  }, life);
}

export function chapterCard(n) {
  const ch = CHAPTERS.find((c) => c.n === n);
  if (!ch) return;
  const card = document.getElementById('chapter-card');
  if (!card) return;
  if (chapterTimer) clearTimeout(chapterTimer);
  document.getElementById('chapter-kicker').textContent = ch.kicker;
  document.getElementById('chapter-title').textContent = ch.title;
  document.getElementById('chapter-en').textContent = ch.en;
  document.getElementById('chapter-sub').textContent = ch.subtitle;
  document.getElementById('chapter-summary').textContent = ch.summary;
  card.classList.remove('hidden');
  // 重新触发 CSS 动画
  const inner = card.querySelector('.chapter-inner');
  card.style.animation = 'none';
  inner.style.animation = 'none';
  void card.offsetWidth;
  card.style.animation = '';
  inner.style.animation = '';
  audio.playSfx('chapter', 0.85);
  chapterTimer = setTimeout(() => {
    card.classList.add('hidden');
    chapterTimer = null;
  }, 5450);
}

export function jumpscare(variant = 'hall', opts = {}) {
  const v = SCARE_VARIANTS[variant] || SCARE_VARIANTS.hall;
  const overlay = document.getElementById('jumpscare');
  const img = document.getElementById('jumpscare-img');
  const text = document.getElementById('jumpscare-text');
  if (!overlay) return;
  if (scareTimer) clearTimeout(scareTimer);
  overlay.classList.add('hidden');
  overlay.classList.remove('active', 'short');
  overlay.style.animation = 'none';
  img.style.animation = 'none';
  img.src = SCARE_IMAGES[v.img];
  text.textContent = opts.text || v.text;
  const short = !!opts.short;
  const duration = opts.duration || (short ? 820 : 1420);
  void overlay.offsetWidth;
  overlay.classList.remove('hidden');
  overlay.classList.add('active');
  if (short) overlay.classList.add('short');
  overlay.style.animation = '';
  img.style.animation = '';
  audio.playSfx(v.sfx, short ? 0.72 : 0.95);
  scareTimer = setTimeout(() => {
    overlay.classList.remove('active', 'short');
    overlay.classList.add('hidden');
    scareTimer = null;
  }, duration);
}

export function damageFlash(intensity = 1) {
  const el = document.createElement('div');
  el.style.cssText = `position:absolute;inset:0;z-index:180;pointer-events:none;background:radial-gradient(ellipse at center, transparent 28%, rgba(150,16,26,${0.62 * intensity}) 100%);transition:opacity .5s ease;opacity:1;`;
  document.getElementById('game-screen')?.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; }, 120);
  setTimeout(() => el.remove(), 800);
}

export function zoneFade(callback, hold = 260) {
  const el = document.getElementById('zone-fade');
  if (!el) { callback && callback(); return; }
  el.classList.add('show');
  setTimeout(() => {
    try { callback && callback(); } finally {
      setTimeout(() => el.classList.remove('show'), 60);
    }
  }, hold);
}

export function shakeGame(ms = 500) {
  const g = document.getElementById('game-screen');
  if (!g) return;
  g.animate([
    { transform: 'translate(0,0)' }, { transform: 'translate(5px,-3px)' }, { transform: 'translate(-5px,3px)' },
    { transform: 'translate(3px,2px)' }, { transform: 'translate(-2px,-2px)' }, { transform: 'translate(0,0)' },
  ], { duration: ms, iterations: 1 });
}

export function clearChapterCard() {
  if (chapterTimer) clearTimeout(chapterTimer);
  document.getElementById('chapter-card')?.classList.add('hidden');
}

export function setLoading(progress, text, tip) {
  const bar = document.getElementById('loading-progress');
  if (bar) bar.style.width = `${Math.round(Math.max(0, Math.min(1, progress)) * 100)}%`;
  if (text) { const el = document.getElementById('loading-text'); if (el) el.textContent = text; }
  if (tip) { const el = document.getElementById('loading-tip'); if (el) el.textContent = tip; }
}

export function hideLoading() {
  const el = document.getElementById('loading-screen');
  if (!el) return;
  el.classList.add('done');
  setTimeout(() => el.classList.add('hidden'), 900);
}
