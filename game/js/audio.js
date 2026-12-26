// 原创配乐与音效管理：六首循环配乐 + 音效池 + 八音盒试听用 WebAudio。
const BASE = '/game/assets/audio/';
const MUSIC_VOL = { theme: 0.62, explore: 0.48, hunt: 0.64, finale: 0.62, street: 0.45, musicbox: 0.4 };

export class AudioManager extends EventTarget {
  constructor() {
    super();
    this.unlocked = false;
    this.muted = localStorage.getItem('nocturne_muted') === '1';
    this.musicVolume = Number(localStorage.getItem('nocturne_music_vol') || 0.8);
    this.sfxVolume = Number(localStorage.getItem('nocturne_sfx_vol') || 0.9);
    this.tracks = {};
    this.current = null;
    this.desired = null;
    this.overlays = new Map();
    this.lastSfx = {};
    this.ctx = null;
    this._setupTracks();
  }

  _setupTracks() {
    for (const name of ['theme', 'explore', 'hunt', 'finale', 'street', 'musicbox']) {
      const a = new Audio(BASE + name + '.wav');
      a.loop = true;
      a.preload = 'auto';
      a.volume = 0;
      this.tracks[name] = a;
    }
  }

  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    } catch {}
    if (this.desired) {
      const d = this.desired;
      this.desired = null;
      this.playMusic(d, 0.8);
    }
  }

  _vol(v) {
    return this.muted ? 0 : v * this.musicVolume * this.sfxVolume;
  }

  playMusic(name, fade = 1.6) {
    if (!this.unlocked) {
      this.desired = name;
      return;
    }
    if (this.current === name && !this.tracks[name].paused) return;
    const prev = this.current;
    if (prev && this.tracks[prev]) this._fadeTrack(prev, 0, fade);
    this.current = name;
    const a = this.tracks[name];
    if (!a) return;
    a.volume = 0;
    a.currentTime = 0;
    const target = (MUSIC_VOL[name] || 0.5) * this.musicVolume;
    a.play().catch(() => {});
    this._fadeTrack(name, target, fade);
  }

  _fadeTrack(name, target, duration = 1.2, done = null) {
    const a = this.tracks[name];
    if (!a) return;
    if (a._fadeTimer) clearInterval(a._fadeTimer);
    const start = a.volume;
    const t0 = performance.now();
    const ms = Math.max(50, duration * 1000);
    a._fadeTimer = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      a.volume = Math.max(0, Math.min(1, start + (target - start) * k));
      if (k >= 1) {
        clearInterval(a._fadeTimer);
        a._fadeTimer = null;
        if (target <= 0.001) a.pause();
        if (done) done();
      }
    }, 40);
  }

  setScene(zoneKey, { hunt = false, ended = false } = {}) {
    if (ended) { this.playMusic('finale', 2.2); this.stopOverlay('zone'); return; }
    if (hunt) { this.playMusic('hunt', 0.25); this.stopOverlay('zone'); return; }
    if (zoneKey === 'title') { this.playMusic('theme', 2.0); return; }
    if (zoneKey === 'lobby') { this.playMusic('explore', 2.0); return; }
    const outside = ['forecourt', 'garden', 'village_square', 'village_street'].includes(zoneKey);
    this.playMusic(outside ? 'street' : 'explore', 1.6);
    if (zoneKey === 'camille_room') this.startOverlay('zone', 'musicbox', 0.25);
    else if (zoneKey === 'crypt') this.startOverlay('zone', 'musicbox', 0.12);
    else this.stopOverlay('zone');
  }

  startOverlay(key, name, volume = 0.25) {
    const old = this.overlays.get(key);
    if (old && old.name === name) return;
    if (old) this.stopOverlay(key, 0.6);
    let a;
    if (name === 'heartbeat') {
      a = new Audio(BASE + 'heartbeat.wav');
    } else {
      a = new Audio(BASE + name + '.wav');
    }
    a.loop = true;
    a.volume = 0;
    a.preload = 'auto';
    a.play().catch(() => {});
    const entry = { audio: a, name, volume, timer: null };
    this.overlays.set(key, entry);
    this._fadeOverlay(entry, volume * (MUSIC_VOL[name] || 0.55) * this.musicVolume, 0.6);
  }

  stopOverlay(key, fade = 0.5) {
    const entry = this.overlays.get(key);
    if (!entry) return;
    this.overlays.delete(key);
    this._fadeOverlay(entry, 0, fade, () => { try { entry.audio.pause(); } catch {} });
  }

  _fadeOverlay(entry, target, duration = 0.5, done = null) {
    const a = entry.audio;
    if (entry.timer) clearInterval(entry.timer);
    const start = a.volume;
    const t0 = performance.now();
    const ms = Math.max(40, duration * 1000);
    entry.timer = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      a.volume = Math.max(0, Math.min(1, start + (target - start) * k));
      if (k >= 1) {
        clearInterval(entry.timer);
        entry.timer = null;
        if (done) done();
      }
    }, 40);
  }

  setHuntDanger(level) {
    // level 0..1; heartbeat loop gets louder when the Warden is near
    if (!this.unlocked) return;
    if (level > 0.05 && !this.muted) {
      if (!this.overlays.has('heartbeat')) this.startOverlay('heartbeat', 'heartbeat', 0.8);
      const entry = this.overlays.get('heartbeat');
      if (entry) {
        const v = Math.max(0.05, Math.min(0.85, level * 0.85)) * this.sfxVolume;
        if (!entry.timer) entry.audio.volume = v;
        entry.currentTarget = v;
      }
    } else {
      this.stopOverlay('heartbeat', 0.35);
    }
  }

  playSfx(name, volume = 1) {
    if (!this.unlocked || this.muted) return;
    const now = performance.now();
    if (this.lastSfx[name] && now - this.lastSfx[name] < 45) return;
    this.lastSfx[name] = now;
    const a = new Audio(BASE + name + '.wav');
    a.volume = Math.max(0, Math.min(1, volume * this.sfxVolume));
    a.play().catch(() => {});
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('nocturne_muted', this.muted ? '1' : '0');
    if (this.muted) {
      for (const a of Object.values(this.tracks)) a.volume = 0;
      for (const e of this.overlays.values()) e.audio.volume = 0;
    } else {
      const cur = this.current || this.desired || 'theme';
      if (this.tracks[cur]) {
        this.tracks[cur].volume = (MUSIC_VOL[cur] || 0.5) * this.musicVolume;
        if (this.tracks[cur].paused) this.tracks[cur].play().catch(() => {});
      }
      for (const [k, e] of this.overlays) {
        if (e.currentTarget !== undefined) e.audio.volume = e.currentTarget;
        else e.audio.volume = e.volume * (MUSIC_VOL[e.name] || 0.55) * this.musicVolume;
      }
    }
    this.dispatchEvent(new CustomEvent('mutechange', { detail: { muted: this.muted } }));
    return this.muted;
  }

  tone(freq, dur = 0.45, type = 'sine', gain = 0.12) {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain * (this.muted ? 0 : 1)), t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }
}

export const audio = new AudioManager();
