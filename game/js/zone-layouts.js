// 二十三个可探索地点的三维布景。每个地点由几何、Blender 模型、灯光、文字/谜题锚点与传送门组成。
import * as THREE from 'three';
import { PUZZLES } from '../../shared/content.js';

const GALLERY_ART = {
  celeste: 'assets/images/art/gallery_celeste.jpg',
  isabelle: 'assets/images/art/gallery_isabelle.jpg',
  henri: 'assets/images/art/gallery_henri.jpg',
  annette: 'assets/images/art/gallery_annette.jpg',
  adrien: 'assets/images/art/gallery_adrien.jpg',
};

// ───────────────────── Canvas 贴图工具 ─────────────────────
const _canvasCache = {};
function canvasTexture(key, w, h, draw) {
  if (_canvasCache[key]) return _canvasCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  _canvasCache[key] = t; return t;
}
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function windowTexture(kind = 'night', seed = 1) {
  return canvasTexture('win_' + kind + '_' + seed, 256, 384, (g, w, h) => {
    const r = rng(seed * 99 + 13);
    if (kind === 'night' || kind === 'blue') {
      const grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, kind === 'blue' ? '#203b56' : '#162a3c'); grd.addColorStop(0.55, '#0a1723'); grd.addColorStop(1, '#050a10');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      // moon haze
      const rg = g.createRadialGradient(w * 0.68, h * 0.26, 4, w * 0.68, h * 0.26, 130);
      rg.addColorStop(0, 'rgba(206,225,233,.65)'); rg.addColorStop(0.25, 'rgba(115,155,180,.26)'); rg.addColorStop(1, 'rgba(40,70,95,0)');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
      // bare branches silhouette
      g.strokeStyle = 'rgba(4,8,12,.82)'; g.lineWidth = 3;
      for (let k = 0; k < 5; k++) {
        g.beginPath(); let x = w * (0.1 + k * 0.22), y = h;
        g.moveTo(x, y);
        for (let s = 0; s < 5; s++) { x += (r() - 0.5) * 55; y -= 35 + r() * 30; g.lineTo(x, y); }
        g.stroke();
      }
      // rain streaks
      g.strokeStyle = 'rgba(168,200,220,.22)'; g.lineWidth = 1.2;
      for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 22 + r() * 30); g.stroke(); }
      g.fillStyle = 'rgba(5,9,14,.4)'; g.fillRect(0, 0, w, h);
    } else if (kind === 'rose') {
      g.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, R = w * 0.46;
      g.fillStyle = '#070b10'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
      const cols = ['#6f1b2a', '#193c66', '#a07733', '#1d4a3a', '#3c2c6a'];
      for (let ring = 3; ring >= 1; ring--) {
        const rr = R * ring / 3.4, n = ring * 6;
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * Math.PI * 2, a1 = ((i + 0.86) / n) * Math.PI * 2;
          g.fillStyle = cols[(i + ring) % cols.length]; g.globalAlpha = 0.82;
          g.beginPath(); g.moveTo(cx + Math.cos((a0 + a1) / 2) * rr * 0.22, cy + Math.sin((a0 + a1) / 2) * rr * 0.22);
          g.arc(cx, cy, rr, a0, a1); g.closePath(); g.fill();
        }
      }
      g.globalAlpha = 1; g.strokeStyle = '#090b0d'; g.lineWidth = 6;
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); }
      for (let ring = 1; ring <= 3; ring++) { g.beginPath(); g.arc(cx, cy, R * ring / 3.2, 0, 7); g.stroke(); }
      g.fillStyle = '#c8a661'; g.beginPath(); g.arc(cx, cy, R * 0.13, 0, 7); g.fill();
    } else {
      // stained tall window
      g.fillStyle = '#070b10'; g.fillRect(0, 0, w, h);
      const cols = ['#6d1826', '#183b62', '#9a7132', '#1b4838', '#432b5e', '#72342a'];
      const rows = 8, colsN = 3;
      for (let ry = 0; ry < rows; ry++) {
        for (let cx = 0; cx < colsN; cx++) {
          const x0 = cx * w / colsN, y0 = ry * h / rows;
          g.fillStyle = cols[(ry * 2 + cx + seed) % cols.length]; g.globalAlpha = 0.78 + r() * 0.2;
          g.fillRect(x0 + 5, y0 + 5, w / colsN - 10, h / rows - 10);
          g.globalAlpha = 1;
          if (r() > 0.6) { g.fillStyle = 'rgba(235,208,140,.2)'; g.beginPath(); g.arc(x0 + w / colsN / 2, y0 + h / rows / 2, 18, 0, 7); g.fill(); }
        }
      }
      g.strokeStyle = '#06080a'; g.lineWidth = 7;
      for (let cx = 1; cx < colsN; cx++) { g.beginPath(); g.moveTo(cx * w / colsN, 0); g.lineTo(cx * w / colsN, h); g.stroke(); }
      for (let ry = 1; ry < rows; ry++) { g.beginPath(); g.moveTo(0, ry * h / rows); g.lineTo(w, ry * h / rows); g.stroke(); }
      g.strokeStyle = 'rgba(3,5,7,.75)'; g.lineWidth = 3;
      g.beginPath(); g.arc(w / 2, h * 0.3, w * 0.2, 0, 7); g.stroke();
    }
  });
}

function rugTexture(kind = 'red') {
  return canvasTexture('rug_' + kind, 512, 512, (g, w, h) => {
    const base = kind === 'red' ? '#4c151a' : kind === 'blue' ? '#1c3042' : '#242733';
    const accent = kind === 'blue' ? '#b39a62' : '#b7975d';
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(77);
    // fine woven noise
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > .5 ? 255 : 0},${r() > .5 ? 230 : 0},${r() > .5 ? 190 : 0},${0.025 + r() * 0.035})`; g.fillRect(r() * w, r() * h, 2 + r() * 4, 1 + r() * 2); }
    g.strokeStyle = accent; g.lineWidth = 10; g.strokeRect(16, 16, w - 32, h - 32);
    g.lineWidth = 2.5; g.strokeRect(34, 34, w - 68, h - 68);
    g.strokeStyle = 'rgba(190,160,100,.55)';
    for (let k = 0; k < 16; k++) { const p = 44 + k * 12; g.beginPath(); g.arc(p, 44, 5, 0, 7); g.stroke(); g.beginPath(); g.arc(w - p, 44, 5, 0, 7); g.stroke(); g.beginPath(); g.arc(p, h - 44, 5, 0, 7); g.stroke(); g.beginPath(); g.arc(w - p, h - 44, 5, 0, 7); g.stroke(); }
    // central medallion
    g.save(); g.translate(w / 2, h / 2);
    g.strokeStyle = accent; g.lineWidth = 4;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(0, 0, 175 - k * 38, 225 - k * 48, 0, 0, 7); g.stroke(); }
    g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const rad = i % 2 ? 165 : 95; g.lineTo(Math.cos(a) * rad * 0.8, Math.sin(a) * rad * 1.1); } g.closePath(); g.stroke();
    g.fillStyle = 'rgba(180,145,84,.22)'; g.fill();
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * 58, Math.sin(a) * 76, 13, 0, 7); g.fillStyle = accent; g.fill(); }
    g.restore();
    // corner flourishes
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      g.save(); g.translate(w / 2 + sx * (w / 2 - 78), h / 2 + sy * (h / 2 - 78)); g.scale(sx, sy);
      g.strokeStyle = accent; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(38, -12, 52, -52); g.quadraticCurveTo(10, -38, 0, 0); g.stroke();
      g.restore();
    }
    // dark vignette / worn edges
    const grd = g.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.72);
    grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,.42)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
}

function sigilTexture(opaque = false) {
  return canvasTexture(opaque ? 'sigil_floor' : 'sigil', 1024, 1024, (g, w, h) => {
    // 不透明版本把法阵直接画在一块深色石质地面上：去掉大面积透明/加色混合的填充率开销。
    if (opaque) {
      const bg = g.createRadialGradient(512, 512, 40, 512, 512, 512);
      bg.addColorStop(0, '#5a352b'); bg.addColorStop(0.58, '#432720'); bg.addColorStop(1, '#1d110f');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      const r = rng(303);
      for (let i = 0; i < 2800; i++) { g.fillStyle = `rgba(${r() > .5 ? 0 : 255},${r() > .5 ? 0 : 205},${r() > .5 ? 0 : 175},${0.015 + r() * 0.03})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 10, 1 + r() * 4, r() * 3, 0, 7); g.fill(); }
    } else g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    g.strokeStyle = '#c3a061'; g.fillStyle = '#c3a061'; g.lineWidth = 5;
    for (const [r, lw] of [[455, 8], [425, 3], [360, 4], [250, 3]]) { g.lineWidth = lw; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 - Math.PI / 2; g.save(); g.translate(cx + Math.cos(a) * 392, cy + Math.sin(a) * 392); g.rotate(a + Math.PI / 2); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 28, 0, 7); g.stroke(); g.beginPath(); g.moveTo(0, -18); g.lineTo(0, 18); g.moveTo(-10, 0); g.lineTo(10, 0); g.stroke(); g.restore(); }
    // seven-pointed star
    g.lineWidth = 4; g.strokeStyle = 'rgba(195,160,97,.8)'; g.beginPath();
    for (let i = 0; i <= 7; i++) { const a = ((i * 3) % 7) / 7 * Math.PI * 2 - Math.PI / 2; g.lineTo(cx + Math.cos(a) * 360, cy + Math.sin(a) * 360); }
    g.stroke();
    // bell silhouette in the middle
    g.fillStyle = 'rgba(195,160,97,.75)';
    g.beginPath(); g.moveTo(cx - 88, cy + 112); g.quadraticCurveTo(cx - 58, cy + 30, cx - 48, cy - 62); g.quadraticCurveTo(cx - 30, cy - 116, cx, cy - 124); g.quadraticCurveTo(cx + 30, cy - 116, cx + 48, cy - 62); g.quadraticCurveTo(cx + 58, cy + 30, cx + 88, cy + 112); g.closePath(); g.fill();
    g.fillStyle = 'rgba(15,13,16,.9)'; g.beginPath(); g.arc(cx, cy + 78, 22, 0, 7); g.fill();
    g.fillStyle = '#c3a061'; g.beginPath(); g.arc(cx, cy + 140, 24, 0, 7); g.fill();
    g.strokeStyle = 'rgba(195,160,97,.7)'; g.lineWidth = 3;
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 430, cy + Math.sin(a) * 430); g.lineTo(cx + Math.cos(a) * 452, cy + Math.sin(a) * 452); g.stroke(); }
    // faint red glow ring
    g.strokeStyle = 'rgba(142,37,51,.55)'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, 325, 0, 7); g.stroke();
  });
}

function addRoom(ctx, opts = {}) {
  const { W, D } = ctx; const world = ctx.world;
  const h = opts.wallHeight ?? 4.2;
  const wallAsset = opts.wall || 'wallpaper';
  const floorAsset = opts.floor || 'parquet';
  const tile = opts.floorTile || 2.8;
  const floorMat = world.floorMaterial(floorAsset, W, D, { tile, color: opts.floorColor ?? 0xffffff, roughness: opts.floorRough ?? 0.72 });
  ctx.addPlane(W, D, floorMat, 0, 0, 0, { face: 'up' });
  // ceiling
  const ceilMat = opts.ceilingMat || world.plain('ceil_' + (opts.ceilingColor || '1a1510'), opts.ceilingColor || '#17130f', 0, 0.94);
  ctx.addPlane(W, D, ceilMat, 0, h, 0, { face: 'down', receiveShadow: false });
  // walls with per-wall material density
  const tileW = opts.wallTile || 2.6, color = opts.wallColor ?? 0xffffff;
  const wmX = world.makePbr(wallAsset, [W / tileW, Math.max(1, h / 2.5)], { color, roughness: 0.9 });
  const wmZ = world.makePbr(wallAsset, [D / tileW, Math.max(1, h / 2.5)], { color, roughness: 0.9 });
  const thick = 0.42;
  const walls = [
    ctx.addBox(W + thick * 2, h, thick, wmX, 0, h / 2, -D / 2 - thick / 2),
    ctx.addBox(W + thick * 2, h, thick, wmX, 0, h / 2, D / 2 + thick / 2),
    ctx.addBox(thick, h, D, wmZ, -W / 2 - thick / 2, h / 2, 0),
    ctx.addBox(thick, h, D, wmZ, W / 2 + thick / 2, h / 2, 0),
  ];
  ctx.wallMeshes = { n: walls[0], s: walls[1], w: walls[2], e: walls[3] };
  // 护墙板、腰线、踢脚线与顶角线也按墙面分组：镜头退到墙外时连同墙一起隐藏（否则近处的护墙板会挡住画面下半部）
  if (!ctx.wallSideObjects) ctx.wallSideObjects = [];
  const trimGroups = {};
  for (const [side, key] of [['north', 'n'], ['south', 's'], ['west', 'w'], ['east', 'e']]) {
    const g = new THREE.Group(); g.name = 'wallTrim_' + side; g.userData.wallSide = key;
    ctx.group.add(g); ctx.wallSideObjects.push(g); trimGroups[key] = g;
  }
  if (opts.wainscot !== false) {
    const wh = opts.wainscotH ?? 1.08;
    const woodX = world.makePbr('darkwood', [W / 2.2, 1.3], { color: 0xaa8e73, roughness: 0.72 });
    const woodZ = world.makePbr('darkwood', [D / 2.2, 1.3], { color: 0xaa8e73, roughness: 0.72 });
    const trim = world.plain('wain_trim', '#2a1b12', 0.05, 0.55);
    // z walls
    for (const s of [-1, 1]) {
      const z = s * (D / 2 - 0.045);
      const pg = trimGroups[s > 0 ? 's' : 'n'];
      ctx.addBox(W - 0.08, wh, 0.07, woodX, 0, wh / 2, z, { castShadow: false, parent: pg });
      ctx.addBox(W - 0.08, 0.085, 0.12, trim, 0, wh + 0.04, z - s * 0.03, { castShadow: false, parent: pg });
      ctx.addBox(W - 0.08, 0.14, 0.11, trim, 0, 0.07, z - s * 0.03, { castShadow: false, parent: pg });
      // paneled rectangles (shallow raised panels) every ~2.4m
      const panels = Math.max(2, Math.floor(W / 2.6));
      for (let i = 0; i < panels; i++) {
        const px = -W / 2 + (i + 0.5) * W / panels;
        ctx.addBox(W / panels - 0.36, wh - 0.36, 0.035, world.plain('wain_panel', '#312216', 0.05, 0.65), px, wh / 2 + 0.06, z - s * 0.04, { castShadow: false, parent: pg });
      }
    }
    // x walls
    for (const s of [-1, 1]) {
      const x = s * (W / 2 - 0.045);
      const pg = trimGroups[s > 0 ? 'e' : 'w'];
      ctx.addBox(0.07, wh, D - 0.08, woodZ, x, wh / 2, 0, { castShadow: false, parent: pg });
      ctx.addBox(0.12, 0.085, D - 0.08, trim, x - s * 0.03, wh + 0.04, 0, { castShadow: false, parent: pg });
      ctx.addBox(0.11, 0.14, D - 0.08, trim, x - s * 0.03, 0.07, 0, { castShadow: false, parent: pg });
    }
  }
  if (opts.crown !== false) {
    const cm = world.plain('crown_mold', '#2a1c13', 0.08, 0.55);
    ctx.addBox(W - 0.08, 0.16, 0.16, cm, 0, h - 0.14, -D / 2 + 0.09, { castShadow: false, parent: trimGroups.n });
    ctx.addBox(W - 0.08, 0.16, 0.16, cm, 0, h - 0.14, D / 2 - 0.09, { castShadow: false, parent: trimGroups.s });
    ctx.addBox(0.16, 0.16, D - 0.08, cm, -W / 2 + 0.09, h - 0.14, 0, { castShadow: false, parent: trimGroups.w });
    ctx.addBox(0.16, 0.16, D - 0.08, cm, W / 2 - 0.09, h - 0.14, 0, { castShadow: false, parent: trimGroups.e });
  }
  if (opts.beams) {
    const bm = world.plain('ceil_beam', '#211710', 0.05, 0.8);
    const n = opts.beams === true ? 5 : opts.beams;
    for (let i = 0; i < n; i++) { const z = -D / 2 + (i + 0.5) * D / n; ctx.addBox(W - 0.2, 0.24, 0.26, bm, 0, h - 0.24, z, { castShadow: false }); }
  }
  if (opts.dust !== false) ctx.addDust(opts.dustCount || 80, opts.dustColor ?? 0xd7bd91);
  ctx.roomH = h;
  return h;
}

function addRug(ctx, x, z, w, d, kind = 'red', rot = 0) {
  const mat = new THREE.MeshStandardMaterial({ map: rugTexture(kind), roughness: 0.96, metalness: 0.0 });
  const m = ctx.addPlane(w, d, mat, x, 0.018, z, { face: 'up', receiveShadow: true });
  m.rotation.z = rot; // plane rotated up first; z rotation works around local normal
  return m;
}

function tagWallSide(ctx, g, x, z) {
  if (!g) return;
  const near = 1.85;
  let side = null;
  if (z > ctx.D / 2 - near) side = 's';
  else if (z < -ctx.D / 2 + near) side = 'n';
  else if (x > ctx.W / 2 - near) side = 'e';
  else if (x < -ctx.W / 2 + near) side = 'w';
  if (side) {
    g.userData.wallSide = side;
    if (!ctx.wallSideObjects) ctx.wallSideObjects = [];
    ctx.wallSideObjects.push(g);
  }
}

function addDoorDeco(ctx, x, z, rotY = 0, opts = {}) {
  const world = ctx.world; const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; ctx.group.add(g);
  const w = opts.w || 1.5, h = opts.h || 2.95;
  const mat = opts.mat || world.makePbr('darkwood', [1.0, 1.0], { roughness: 0.66, color: 0xb69a7f });
  const trim = world.plain('door_trim', '#3b2a1d', 0.08, 0.55);
  const add = (geom, material, px, py, pz, rz = 0, rx = 0) => { ctx.tempGeoms.push(geom); const m = new THREE.Mesh(geom, material); m.position.set(px, py, pz); m.rotation.z = rz; m.rotation.x = rx; m.castShadow = false; m.receiveShadow = true; g.add(m); return m; };
  add(new THREE.BoxGeometry(w, h, 0.12), mat, 0, h / 2, 0);
  add(new THREE.BoxGeometry(w * 0.38, h * 0.32, 0.045), world.plain('door_inset', '#241710', 0.05, 0.68), -w * 0.22, h * 0.37, 0.075);
  add(new THREE.BoxGeometry(w * 0.38, h * 0.3, 0.045), world.plain('door_inset', '#241710', 0.05, 0.68), w * 0.22, h * 0.37, 0.075);
  add(new THREE.BoxGeometry(w * 0.82, h * 0.3, 0.045), world.plain('door_inset', '#241710', 0.05, 0.68), 0, h * 0.76, 0.075);
  add(new THREE.BoxGeometry(0.22, 0.18, 0.07), world.mats.gold, w * 0.32, h * 0.46, 0.095);
  add(new THREE.TorusGeometry(0.09, 0.025, 8, 18), world.mats.gold, w * 0.32, h * 0.44, 0.14);
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.2, h + 0.25, 0.2), trim, sx * (w / 2 + 0.08), (h + 0.25) / 2, 0.04);
  add(new THREE.BoxGeometry(w + 0.58, 0.25, 0.26), trim, 0, h + 0.16, 0.04);
  if (opts.chains) {
    for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(0.1, 0.03, 8, 16), world.mats.iron, 0, h * (0.35 + i * 0.2), 0.12, 0, Math.PI / 2);
  }
  tagWallSide(ctx, g, x, z);
  return g;
}

function addPortrait(ctx, artPath, x, y, z, w = 1.5, h = 1.95, rotY = 0, opts = {}) {
  const world = ctx.world; const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; ctx.group.add(g);
  const tex = world._artTex(artPath);
  const geo = new THREE.PlaneGeometry(w, h); ctx.tempGeoms.push(geo);
  const mat = new THREE.MeshStandardMaterial({ map: tex || null, color: tex ? 0xffffff : (opts.fallback || '#4a342c'), roughness: 0.78, metalness: 0.0 });
  const p = new THREE.Mesh(geo, mat); p.position.z = 0.012; g.add(p);
  const fw = opts.frame ?? 0.12, fm = opts.frameMat || world.mats.gold;
  const addBox = (bw, bh, bd, px, py, pz) => { const b = new THREE.BoxGeometry(bw, bh, bd); ctx.tempGeoms.push(b); const m = new THREE.Mesh(b, fm); m.position.set(px, py, pz); m.castShadow = false; g.add(m); };
  addBox(w + fw * 2, fw, 0.1, 0, h / 2 + fw / 2, 0.03); addBox(w + fw * 2, fw, 0.1, 0, -h / 2 - fw / 2, 0.03);
  addBox(fw, h + fw * 2, 0.1, -w / 2 - fw / 2, 0, 0.03); addBox(fw, h + fw * 2, 0.1, w / 2 + fw / 2, 0, 0.03);
  if (opts.plaque) {
    const b = new THREE.BoxGeometry(w * 0.55, 0.16, 0.05); ctx.tempGeoms.push(b);
    const m = new THREE.Mesh(b, world.mats.brass); m.position.set(0, -h / 2 - 0.28, 0.04); g.add(m);
  }
  tagWallSide(ctx, g, x, z);
  return g;
}

function addWallWindow(ctx, x, y, z, w = 1.6, h = 2.8, opts = {}) {
  const world = ctx.world; const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = opts.rotY || 0; ctx.group.add(g);
  const tex = windowTexture(opts.kind || 'night', opts.seed || 1);
  const geo = new THREE.PlaneGeometry(w, h); ctx.tempGeoms.push(geo);
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: opts.color ?? (opts.kind === 'stained' ? 0xffffff : 0xa7c0d3), toneMapped: true, fog: true });
  const p = new THREE.Mesh(geo, mat); p.position.z = 0.005; g.add(p);
  const fm = opts.frameMat || world.makePbr('stone', [1, 1], { color: 0x8d8478, roughness: 0.85 });
  const add = (bw, bh, bd, px, py, pz, m = fm) => { const b = new THREE.BoxGeometry(bw, bh, bd); ctx.tempGeoms.push(b); const mm = new THREE.Mesh(b, m); mm.position.set(px, py, pz); g.add(mm); };
  add(0.1, h + 0.25, 0.16, -w / 2 - 0.03, 0, 0.05); add(0.1, h + 0.25, 0.16, w / 2 + 0.03, 0, 0.05);
  add(w + 0.22, 0.11, 0.16, 0, h / 2 + 0.03, 0.05); add(w + 0.34, 0.16, 0.32, 0, -h / 2 - 0.08, 0.13);
  const mm = world.plain('win_mullion', '#1f1813', 0.05, 0.7);
  add(0.045, h, 0.1, 0, 0, 0.08, mm); add(w, 0.045, 0.1, 0, h * 0.14, 0.08, mm); add(w, 0.045, 0.1, 0, -h * 0.2, 0.08, mm);
  if (opts.curtains !== false) {
    const cm = opts.curtainMat || world.mats.velvetRed;
    for (const sx of [-1, 1]) {
      add(0.3, h + 0.55, 0.05, sx * (w / 2 + 0.21), 0.06, 0.16, cm);
      add(0.18, h + 0.5, 0.06, sx * (w / 2 + 0.1), 0.06, 0.19, cm);
    }
    add(w + 0.9, 0.07, 0.07, 0, h / 2 + 0.4, 0.2, world.mats.brass);
    for (const sx of [-1, 1]) { const b = new THREE.BoxGeometry(0.32, 0.48, 0.13); ctx.tempGeoms.push(b); const tie = new THREE.Mesh(b, world.mats.brass); tie.position.set(sx * (w / 2 + 0.12), -h / 2 + 0.42, 0.23); g.add(tie); }
  }
  tagWallSide(ctx, g, x, z);
  return g;
}

function addTable(ctx, x, z, { scale = 1.0, rot = 0, collide = true, model = 'side_table' } = {}) {
  ctx.addModel(model, x, 0, z, { scale, rot, collide, cw: 1.15, cd: 1.15 });
}

function sideTableDoc(ctx, x, z, scale = 1.0) { addTable(ctx, x, z, { scale }); }

function addGlowCluster(ctx, pts, size = 0.32, color = '#ffc175', lightAt = null, lightColor = 0xffb267, lightIntensity = 10, lightDist = 8) {
  for (const [x, y, z] of pts) ctx.addFlame(x, y, z, size, color);
  if (lightAt) ctx.addLight(lightAt[0], lightAt[1], lightAt[2], lightColor, lightIntensity, lightDist);
}

function addChains(ctx, x1, y1, z1, x2, y2, z2, count = 10, mat = null) {
  const world = ctx.world; const m = mat || world.mats.iron;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const geo = new THREE.TorusGeometry(0.085, 0.024, 6, 12); ctx.tempGeoms.push(geo);
    const mesh = new THREE.Mesh(geo, m); mesh.position.set(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, z1 + (z2 - z1) * t); mesh.rotation.y = i % 2 ? Math.PI / 2 : 0; mesh.rotation.x = 0.3 * (i % 2 ? 1 : -1); ctx.group.add(mesh);
  }
}

function addWallClock(ctx, x, y, z, hour, minute, r = 0.44, rotY = 0, faceColor = '#e2c583') {
  const world = ctx.world; const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; ctx.group.add(g);
  const cg = new THREE.CircleGeometry(r * 1.12, 36); ctx.tempGeoms.push(cg);
  const rim = new THREE.Mesh(cg, world.plain('clock_rim_' + r, '#3c2c1d', 0.35, 0.55)); rim.position.z = 0.02; g.add(rim);
  const fg = new THREE.CircleGeometry(r, 36); ctx.tempGeoms.push(fg);
  const face = new THREE.Mesh(fg, world.plain('clock_face_' + faceColor, faceColor, 0.05, 0.55)); face.position.z = 0.045; g.add(face);
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI * 2;
    const tg = new THREE.BoxGeometry(k % 3 ? 0.018 : 0.035, r * 0.11, 0.012); ctx.tempGeoms.push(tg);
    const tick = new THREE.Mesh(tg, world.mats.iron); tick.position.set(Math.sin(a) * r * 0.84, Math.cos(a) * r * 0.84, 0.06); tick.rotation.z = -a; g.add(tick);
  }
  const ha = ((hour % 12) + minute / 60) / 12 * Math.PI * 2;
  const ma = minute / 60 * Math.PI * 2;
  const hand = (len, wid, angle, mat) => { const hg = new THREE.BoxGeometry(wid, len, 0.02); ctx.tempGeoms.push(hg); const hm = new THREE.Mesh(hg, mat); hm.position.set(-Math.sin(angle) * len * 0.38, Math.cos(angle) * len * 0.38, 0.075); hm.rotation.z = -angle; g.add(hm); };
  hand(r * 0.55, 0.045, ha, world.mats.iron); hand(r * 0.82, 0.03, ma, world.mats.iron);
  const hg = new THREE.CircleGeometry(0.04, 12); ctx.tempGeoms.push(hg); const hub = new THREE.Mesh(hg, world.mats.gold); hub.position.z = 0.095; g.add(hub);
  return g;
}

// ───────────────────── 地点构建 ─────────────────────
const BUILDERS = {};

BUILDERS.forecourt = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [0, 12.3];
  ctx.addSky({ top: '#07111f', bottom: '#263746', moon: [-14, 26, -58], moonSize: 23, fogColor: '#0c141d', fogDensity: 0.0155, hemiIntensity: 0.6, moonIntensity: 1.25 });
  const gm = w.floorMaterial('cobble', W, D, { tile: 4.4, roughness: 0.62, color: 0xb7b0a2 });
  ctx.addPlane(W, D, gm, 0, 0, 0, { face: 'up' });
  // grass panels at sides
  ctx.addPlane(11.5, 21, w.floorMaterial('mossstone', 11.5, 21, { tile: 3.5, color: 0x7f8674, roughness: 1.0 }), -14.2, 0.012, 4.8, { face: 'up' });
  ctx.addPlane(11.5, 21, w.floorMaterial('mossstone', 11.5, 21, { tile: 3.5, color: 0x7f8674, roughness: 1.0 }), 14.2, 0.012, 4.8, { face: 'up' });
  // central drive path
  ctx.addPlane(4.6, 27, w.makePbr('stonefloor', [2, 11], { color: 0xa79b88, roughness: 0.8 }), 0, 0.015, 2.2, { face: 'up' });
  // manor
  ctx.addModel('manor_exterior', 0, 0, -21.2, { scale: 1 });
  ctx.addCollider(-17.6, 17.6, -40, -15.2);
  ctx.addCollider(-5.0, 5.0, -40, -10.7);
  ctx.addCollider(-3.8, 3.8, -32, -11.3);
  // gates, fountain, carriage, trees, lamps
  ctx.addModel('gate_arch', 0, 0, 17.35, { scale: 1.05 });
  ctx.addModel('fountain', 0, 0, 3.3, { scale: 1.0, collide: true, cw: 6.2, cd: 6.2 });
  ctx.addModel('carriage', 11.3, 0, 7.8, { rot: -0.42, scale: 0.92, collide: true, cw: 3.2, cd: 7.0 });
  ctx.addModel('dead_tree', -13.6, 0, 3.0, { scale: 1.45, rot: 0.4, collide: true, cw: 1.1, cd: 1.1 });
  ctx.addModel('dead_tree', 14.6, 0, -4.0, { scale: 1.3, rot: 2.2, collide: true, cw: 1.1, cd: 1.1 });
  ctx.addModel('dead_tree', -10.0, 0, 12.0, { scale: 1.05, rot: 1.2, collide: true, cw: 0.9, cd: 0.9 });
  ctx.addModel('dead_tree', -18.2, 0, -7.2, { scale: 1.6, rot: 3.2 });
  ctx.addModel('street_lamp', -4.9, 0, 8.6); ctx.addModel('street_lamp', 5.7, 0, 8.2);
  ctx.addModel('street_lamp', -11.6, 0, -4.0); ctx.addModel('street_lamp', 12.4, 0, -4.2);
  ctx.addLight(0, 3.4, -12.3, 0xffb061, 42, 18, { shadow: true, amp: 0.08, speed: 4 });
  ctx.addLight(1.0, 2.0, 3.3, 0xa9c0c6, 9, 8, { amp: 0.08 });
  ctx.addLight(-4.9, 4.7, 8.6, 0xffbb6e, 18, 11);
  ctx.addLight(5.7, 4.7, 8.2, 0xffbb6e, 18, 11);
  ctx.addLight(11.3, 2.8, 7.4, 0xffb56a, 14, 9);
  addGlowCluster(ctx, [[-4.9, 4.95, 8.6], [5.7, 4.95, 8.2], [-11.6, 4.95, -4.0], [12.4, 4.95, -4.2]], 0.9, '#ffbd72');
  addGlowCluster(ctx, [[-0.15, 2.6, -12.15], [0.15, 2.6, -12.15], [-1.7, 2.9, -14.6], [1.7, 2.9, -14.6]], 0.65, '#ffc47d');
  // notice board for forecourt_notice
  ctx.addBox(0.1, 1.85, 0.1, w.mats.darkwood, 4.25, 0.92, 12.0); ctx.addBox(0.1, 1.85, 0.1, w.mats.darkwood, 5.75, 0.92, 12.0);
  ctx.addBox(1.75, 0.1, 0.14, w.mats.darkwood, 5.0, 1.82, 12.0); ctx.addBox(1.65, 1.2, 0.12, w.makePbr('oldwood', [1, 1], { color: 0x8e765b }), 5.0, 1.25, 12.0);
  ctx.addCollider(4.1, 5.9, 11.75, 12.25);
  // low stone wall along south boundary sides of gate
  for (const sx of [-1, 1]) { ctx.addBox(9.5, 1.2, 0.55, w.mats.stone, sx * 10.5, 0.6, 16.75); ctx.addBox(9.7, 0.15, 0.7, w.mats.stoneLight, sx * 10.5, 1.26, 16.75); }
  ctx.addCollider(-21, -5.2, 16.2, 18); ctx.addCollider(5.2, 21, 16.2, 18);
  // portals
  ctx.addPortal({ id: 'to_hall', x: 0, z: -11.6, to: 'hall', spawn: [0, 8.3], label: '进入黑棘庄园 · 门厅', detail: '推开沉重的橡木门', markerY: 2.0, radius: 3.0 });
  ctx.addPortal({ id: 'to_square', x: 0, z: 15.4, to: 'village_square', spawn: [16.5, 13.3], label: '沿石路前往 · 圣奥班广场', detail: '穿过铁门，走进雨夜', markerY: 1.4 });
  ctx.addPortal({ id: 'to_garden', x: -19.2, z: 3.0, to: 'garden', spawn: [0, 12.7], label: '穿过侧门 · 荒芜药草园', detail: '枯树与药圃之间有一条小径', markerY: 1.4 });
};

BUILDERS.garden = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [0, 12.4];
  ctx.addSky({ top: '#09121a', bottom: '#1d2b2b', moon: [12, 24, -46], moonSize: 21, fogColor: '#0c1516', fogDensity: 0.019, hemiIntensity: 0.58, moonIntensity: 1.0 });
  ctx.addPlane(W, D, w.floorMaterial('mossstone', W, D, { tile: 3.3, color: 0x76816e, roughness: 1.0 }), 0, 0, 0, { face: 'up' });
  ctx.addPlane(3.4, 25, w.makePbr('stonefloor', [1.4, 9], { color: 0x8e8578, roughness: 0.86 }), 1.2, 0.012, 1.0, { face: 'up', rotY: -0.13 });
  ctx.addPlane(11, 2.7, w.makePbr('stonefloor', [4, 1], { color: 0x8e8578, roughness: 0.86 }), 4.4, 0.013, -2.8, { face: 'up', rotY: 0.35 });
  ctx.addModel('glasshouse', 9.5, 0, -8.5, { scale: 0.92, collide: true, cw: 7.6, cd: 9.6 });
  ctx.addModel('well', -8.0, 0, 1.2, { scale: 1.0, collide: true, cw: 3.2, cd: 3.2 });
  const trees = [[-13.5, -5.0, 1.5], [3.8, 4.0, 1.1], [14.0, 8.0, 1.35], [-3.5, -9.5, 1.25], [15.2, -1.8, 1.05], [-14.5, 9.5, 1.1]];
  for (let i = 0; i < trees.length; i++) { const [x, z, s] = trees[i]; ctx.addModel('dead_tree', x, 0, z, { scale: s, rot: i * 1.3, collide: true, cw: 0.9, cd: 0.9 }); }
  // herb beds: low stone borders + rows of dead/dark plants
  for (const bx of [-4.2, 2.4]) {
    for (let k = 0; k < 3; k++) {
      ctx.addBox(2.4, 0.18, 0.45, w.mats.stone, bx, 0.11, 4.6 + k * 1.05, { castShadow: false });
      for (let j = 0; j < 4; j++) {
        const px = bx - 0.85 + j * 0.55, pz = 4.6 + k * 1.05;
        ctx.addCyl(0.02, 0.04, 0.45, k === 1 && j === 2 ? w.plain('herb_red', '#7e3540', 0, 0.8) : w.mats.leaf, px, 0.35, pz, { seg: 6, castShadow: false });
        const sg = new THREE.SphereGeometry(0.16, 8, 6); ctx.tempGeoms.push(sg); const leaf = new THREE.Mesh(sg, k === 1 && j === 2 ? w.plain('flower_ember', '#8f3a41', 0, 0.8) : w.mats.leaf); leaf.scale.set(1.1, 0.6, 0.8); leaf.position.set(px, 0.56, pz); ctx.group.add(leaf);
      }
    }
  }
  // signpost for garden_tag
  ctx.addBox(0.1, 1.3, 0.1, w.mats.darkwood, 4.95, 0.65, 5.05); ctx.addBox(0.85, 0.58, 0.08, w.makePbr('oldwood', [1, 1], { color: 0x9b8060 }), 5.0, 1.28, 5.0, { rot: [0, -0.2, 0] });
  ctx.addModel('street_lamp', -1.2, 0, 8.9, { scale: 0.9 });
  ctx.addLight(-1.2, 4.1, 8.9, 0xffba6e, 15, 10);
  ctx.addLight(-8.0, 2.1, 1.2, 0x6d9eb8, 10, 8, { amp: 0.1 });
  ctx.addLight(8.0, 2.6, -4.2, 0xffb061, 18, 10, { shadow: true, amp: 0.12 });
  ctx.addLight(9.5, 3.0, -8.5, 0x7aacb8, 8, 8, { amp: 0.12 });
  addGlowCluster(ctx, [[-1.2, 4.3, 8.9], [10.0, 2.6, -3.9]], 0.8, '#ffc27c');
  // portals
  ctx.addPortal({ id: 'to_forecourt', x: 0, z: 14.2, to: 'forecourt', spawn: [0, 13.2], label: '返回 · 黑棘庄园前庭', detail: '', markerY: 1.4 });
  addDoorDeco(ctx, 11.1, -3.65, 0, { w: 1.25, h: 2.5, mat: w.mats.iron });
  ctx.addPortal({ id: 'to_stillroom', x: 11.1, z: -3.55, to: 'stillroom', spawn: [0, 5.8], label: '推开玻璃花房侧门 · 蒸馏室', markerY: 1.8, radius: 2.8 });
  ctx.addPortal({ id: 'to_tunnel', x: -8.0, z: 2.7, to: 'tunnel', spawn: [0, -2.2], label: '沿古井木梯下入 · 告解密道', detail: '古井下有风的声音', requiresFlags: ['well_solved'], lockedText: '井口木梯被铁链锁住（需解开古井四象盘）', markerY: 1.2, radius: 2.8 });
};

BUILDERS.village_square = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [16.2, 12.8];
  ctx.addSky({ top: '#0b1219', bottom: '#2a3439', moon: [6, 27, -42], moonSize: 19, fogColor: '#10181e', fogDensity: 0.017, hemiIntensity: 0.62, moonIntensity: 0.95 });
  ctx.addPlane(W, D, w.floorMaterial('cobble', W, D, { tile: 4.5, roughness: 0.58, color: 0xa9a69d }), 0, 0, 0, { face: 'up' });
  ctx.addPlane(7.5, 34, w.makePbr('cobble', [1.8, 8], { color: 0x8e8a80, roughness: 0.66 }), 8.5, 0.012, 2.0, { face: 'up' });
  // buildings around square
  ctx.addModel('church', -9.0, 0, -30.0, { scale: 1.0 });
  ctx.addCollider(-16.5, -1.5, -36, -17.4);
  ctx.addModel('clock_shop', 10.5, 0, -21.5, { scale: 1.0 });
  ctx.addCollider(6.1, 14.9, -30, -17.8);
  ctx.addModel('house_a', 2.0, 0, -22.0, { scale: 1.0 });
  ctx.addCollider(-2.2, 6.2, -30, -18.0);
  ctx.addModel('house_b', 19.2, 0, -22.8, { scale: 1.0 });
  ctx.addCollider(15.3, 23.1, -30, -18.2);
  ctx.addModel('house_c', -23.2, 0, -4.2, { scale: 1.0, rot: Math.PI / 2 });
  ctx.addModel('house_d', 23.4, 0, -5.0, { scale: 1.0, rot: -Math.PI / 2 });
  // fountain, carriage, well-ish crates, stalls
  ctx.addModel('fountain', 0.2, 0, 4.2, { scale: 0.62, collide: true, cw: 3.9, cd: 3.9 });
  ctx.addModel('carriage', 9.2, 0, 8.6, { rot: -0.82, scale: 0.9, collide: true, cw: 3.2, cd: 7.0 });
  ctx.addModel('street_lamp', -16.2, 0, 8.0); ctx.addModel('street_lamp', 16.4, 0, -1.4);
  ctx.addModel('street_lamp', -13.0, 0, -8.0); ctx.addModel('street_lamp', 1.5, 0, 12.8);
  ctx.addLight(0.2, 2.3, 4.2, 0x96b9c8, 8, 8); ctx.addLight(-16.2, 4.7, 8.0, 0xffb96d, 21, 12);
  ctx.addLight(16.4, 4.7, -1.4, 0xffb96d, 21, 12); ctx.addLight(-13.0, 4.7, -8.0, 0xffb96d, 19, 11);
  ctx.addLight(1.5, 4.7, 12.8, 0xffb96d, 19, 11);
  ctx.addLight(10.5, 2.8, -18.5, 0xffbb72, 18, 11, { shadow: true });
  ctx.addLight(-9.0, 3.8, -16.7, 0xffb46c, 22, 13);
  addGlowCluster(ctx, [[-16.2, 4.95, 8.0], [16.4, 4.95, -1.4], [-13.0, 4.95, -8.0], [1.5, 4.95, 12.8], [8.7, 3.3, -18.7], [12.3, 3.3, -18.7]], 0.9, '#ffbd72');
  // market stalls (south-west and centre)
  const stall = (sx, sz, rot) => {
    ctx.addBox(3.4, 0.95, 1.35, w.makePbr('oldwood', [2, 1], { color: 0xad8f6c }), sx, 0.48, sz, { rot: [0, rot, 0] });
    for (const dx of [-1.5, 1.5]) for (const dz of [-0.52, 0.52]) { const px = sx + dx * Math.cos(rot) - dz * Math.sin(rot), pz = sz + dx * Math.sin(rot) + dz * Math.cos(rot); ctx.addBox(0.1, 2.6, 0.1, w.mats.darkwood, px, 1.3, pz); }
    ctx.addBox(3.95, 0.08, 2.1, w.mats.velvetRed, sx, 2.62, sz, { rot: [0.08, rot, 0] });
    ctx.addBox(3.95, 0.28, 0.06, w.mats.velvetRed, sx, 2.3, sz + 0.98, { rot: [0, rot, 0] });
    for (let i = 0; i < 5; i++) ctx.addBox(0.38, 0.24, 0.38, i % 2 ? w.mats.oldwood : w.mats.darkwood, sx - 1.2 + i * 0.55, 1.1, sz - 0.2 + 0.14 * (i % 2), { rot: [0, rot + 0.2 * i, 0] });
    ctx.addCollider(sx - 1.9, sx + 1.9, sz - 0.95, sz + 0.95);
  };
  stall(-7.8, 8.8, 0.15); stall(3.8, 12.2, -0.1);
  // notice boards for docs
  ctx.addBox(0.1, 2.0, 0.1, w.mats.darkwood, -10.8, 1.0, 10.0); ctx.addBox(1.75, 0.1, 0.14, w.mats.darkwood, -10.0, 1.92, 10.0); ctx.addBox(1.55, 1.15, 0.1, w.makePbr('oldwood', [1, 1], { color: 0x8e765b }), -10.0, 1.3, 10.0);
  ctx.addBox(0.1, 2.0, 0.1, w.mats.darkwood, 4.25, 1.0, -10.0); ctx.addBox(1.75, 0.1, 0.14, w.mats.darkwood, 5.0, 1.92, -10.0); ctx.addBox(1.55, 1.15, 0.1, w.makePbr('oldwood', [1, 1], { color: 0x8e765b }), 5.0, 1.3, -10.0);
  ctx.addBox(0.12, 1.85, 0.12, w.mats.darkwood, 1.5, 0.92, 10.95); ctx.addBox(0.75, 0.5, 0.09, w.makePbr('oldwood', [1, 1], { color: 0x9b8060 }), 1.9, 1.45, 11.0, { rot: [0, 0.2, 0] });
  // portals
  ctx.addPortal({ id: 'to_forecourt', x: 20.8, z: 8.5, to: 'forecourt', spawn: [0, 13.7], label: '沿大路前往 · 黑棘庄园前庭', markerY: 1.4, radius: 2.8 });
  ctx.addPortal({ id: 'to_street', x: -20.8, z: 2.0, to: 'village_street', spawn: [17.5, -1.0], label: '拐入磨坊街 · 运河码头', markerY: 1.4, radius: 2.8 });
  ctx.addPortal({ id: 'to_church', x: -9.0, z: -16.2, to: 'church', spawn: [0, 12.2], label: '走进 · 圣奥班教堂', detail: '彩窗与烛光从门缝里漏出来', markerY: 2.3, radius: 3.4 });
  ctx.addPortal({ id: 'to_clock_shop', x: 10.5, z: -17.1, to: 'clock_shop', spawn: [0, 6.0], label: '推开挂钟招牌的门 · 钟表铺', markerY: 2.1, radius: 3.2 });
};

BUILDERS.village_street = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [17.0, -1.0];
  ctx.addSky({ top: '#081018', bottom: '#1d282f', moon: [10, 24, -40], moonSize: 18, fogColor: '#0d151b', fogDensity: 0.019, hemiIntensity: 0.56, moonIntensity: 0.9 });
  ctx.addPlane(W, D, w.floorMaterial('cobble', W, D, { tile: 4.2, roughness: 0.55, color: 0x9fa39f }), 0, 0, 0, { face: 'up' });
  // canal water + stone quay
  const water = ctx.addPlane(W + 8, 9.2, w.mats.water, 0, 0.0, 11.2, { face: 'up', receiveShadow: false });
  water.material = new THREE.MeshStandardMaterial({ color: 0x0e2630, roughness: 0.16, metalness: 0.65, transparent: true, opacity: 0.94 });
  ctx.addBox(W + 2, 0.46, 0.6, w.mats.stone, 0, 0.2, 6.95);
  ctx.addBox(W + 2, 0.12, 0.84, w.mats.stoneLight, 0, 0.47, 6.95);
  ctx.addCollider(-25, 25, 7.15, 20);
  // north row of canal houses
  ctx.addModel('house_d', -9.0, 0, -17.15, { scale: 1.0 });
  ctx.addModel('house_c', 5.8, 0, -17.3, { scale: 1.0 });
  ctx.addModel('house_a', 15.5, 0, -17.7, { scale: 1.0 });
  ctx.addModel('house_b', -17.4, 0, -17.35, { scale: 1.0 });
  ctx.addCollider(-23, 23, -30, -12.9);
  // barge on the canal
  ctx.addModel('barge', 6.4, 0.0, 10.4, { scale: 0.95, rot: 0 });
  // dock
  ctx.addBox(7.2, 0.2, 2.0, w.makePbr('oldwood', [3, 1], { color: 0xab8b67 }), 5.8, 0.34, 6.25);
  for (const px of [2.2, 9.4]) { ctx.addBox(0.28, 0.9, 0.28, w.mats.darkwood, px, 0.55, 6.3); ctx.addBox(0.36, 0.1, 0.36, w.mats.iron, px, 1.02, 6.3); }
  ctx.addCollider(1.9, 2.5, 6.0, 6.6); ctx.addCollider(9.1, 9.7, 6.0, 6.6);
  ctx.addModel('barrel', 1.4, 0, 4.6, { collide: true, cw: 1.1, cd: 1.1 }); ctx.addModel('barrel', 0.2, 0, 4.9, { scale: 0.9, collide: true, cw: 1.0, cd: 1.0 });
  ctx.addModel('street_lamp', -13.0, 0, 4.7); ctx.addModel('street_lamp', 0.0, 0, 3.8); ctx.addModel('street_lamp', 13.0, 0, 4.4);
  ctx.addLight(-13.0, 4.7, 4.7, 0xffb76c, 21, 12); ctx.addLight(0.0, 4.7, 3.8, 0xffb76c, 21, 12); ctx.addLight(13.0, 4.7, 4.4, 0xffb76c, 21, 12);
  ctx.addLight(6.4, 2.6, 9.0, 0xbd3b3d, 12, 9); ctx.addLight(-9.0, 2.6, -12.6, 0xffb06a, 16, 10, { shadow: true });
  addGlowCluster(ctx, [[-13.0, 4.95, 4.7], [0.0, 4.95, 3.8], [13.0, 4.95, 4.4], [8.4, 3.5, 10.2]], 0.9, '#ffbd72');
  // chalk wall / canal notice posts
  ctx.addBox(0.6, 2.4, 1.4, w.makePbr('stone', [1, 1], { color: 0x77746d }), 10.2, 1.2, 5.5); ctx.addCollider(9.8, 10.6, 4.8, 6.2);
  ctx.addBox(2.2, 0.12, 0.12, w.mats.iron, 10.0, 2.15, 4.79); ctx.addBox(1.5, 0.9, 0.06, w.makePbr('oldwood', [1, 1], { color: 0x8b7559 }), 10.0, 1.72, 4.75);
  ctx.addBox(0.12, 1.7, 0.12, w.mats.darkwood, -8.0, 0.85, 5.0); ctx.addBox(1.1, 0.72, 0.08, w.makePbr('oldwood', [1, 1], { color: 0x947b5c }), -8.0, 1.5, 5.02, { rot: [0, 0.15, 0] });
  // portals
  ctx.addPortal({ id: 'to_square', x: 19.3, z: -1.0, to: 'village_square', spawn: [-19.3, 2.0], label: '返回 · 教堂广场', markerY: 1.4, radius: 2.8 });
  ctx.addPortal({ id: 'to_forecourt', x: -19.3, z: -1.0, to: 'forecourt', spawn: [0, 13.6], label: '沿林间路返回 · 黑棘庄园前庭', markerY: 1.4, radius: 2.8 });
  ctx.addPortal({ id: 'to_barge', x: 5.8, z: 5.7, to: 'barge', spawn: [0, 3.2], label: '踏上 · “夜渡”驳船', detail: '舱里有一盏红灯笼亮着', markerY: 1.4, radius: 2.6 });
};

BUILDERS.hall = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [0, 8.3];
  addRoom(ctx, { floor: 'parquet', wall: 'wallpaper', wallColor: 0xc2ad92, wallHeight: 7.4, floorTile: 2.7, ceilingColor: '#171310', beams: 4, dustCount: 110 });
  ctx.addInteriorAmbient(0x252b37, 0.2, 0.33);
  addRug(ctx, 0, 2.0, 3.5, 13.0, 'red');
  // grand staircase against north wall
  const stepMat = w.makePbr('darkwood', [2, 1], { color: 0xb59572, roughness: 0.72 });
  for (let i = 0; i < 10; i++) {
    const z = -8.7 - i * 0.44, h = 0.22 * (i + 1);
    ctx.addBox(6.1, h, 0.46, stepMat, 0, h / 2, z);
    ctx.addBox(6.2, 0.06, 0.5, w.mats.oldwood, 0, h + 0.02, z);
  }
  ctx.addBox(6.0, 0.3, 1.4, w.mats.darkwood, 0, 2.35, -12.7);
  ctx.addCollider(-3.25, 3.25, -13.2, -8.48);
  // stair rails (simple balustrades)
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 8; i++) { const z = -8.8 - i * 0.5, h = 0.9 + i * 0.26; ctx.addCyl(0.035, 0.045, 0.86, w.mats.darkwood, sx * 3.12, h + 0.3, z, { seg: 8 }); }
    const p1 = new THREE.Vector3(sx * 3.12, 1.22, -8.75), p2 = new THREE.Vector3(sx * 3.12, 3.52, -12.4);
    const len = p1.distanceTo(p2); const rg = new THREE.CylinderGeometry(0.06, 0.07, len, 10); ctx.tempGeoms.push(rg);
    const rail = new THREE.Mesh(rg, w.mats.darkwood); rail.position.copy(p1).add(p2).multiplyScalar(0.5); rail.rotation.x = Math.atan2(p2.z - p1.z, p2.y - p1.y); ctx.group.add(rail);
  }
  // grandfather clock & console
  ctx.addModel('grandfather_clock', -5.7, 0, -9.9, { scale: 0.95, rot: 0.12, collide: true, cw: 1.4, cd: 1.0 });
  addTable(ctx, -5.3, -7.2, { scale: 1.05 });
  addTable(ctx, 4.7, -7.3, { scale: 1.12 });
  addTable(ctx, -5.0, 4.5, { scale: 1.05 });
  addTable(ctx, 5.0, 5.6, { scale: 1.0 });
  // chandelier + light
  ctx.addModel('chandelier', 0, 7.25, 1.0, { scale: 0.92 });
  ctx.addLight(0, 4.7, 1.0, 0xffb76c, 62, 25, { shadow: true, amp: 0.12, speed: 3.2 });
  addGlowCluster(ctx, [[-1.25, 5.35, 1.9], [1.2, 5.35, 2.0], [-1.2, 5.35, 0.2], [1.2, 5.35, 0.3], [0, 5.7, 1.0]], 1.25, '#ffc27a');
  ctx.addLight(-5.0, 1.9, 4.5, 0xffb76c, 10, 7); ctx.addLight(5.3, 1.9, 7.2, 0xffb76c, 9, 7);
  ctx.addModel('candelabra', -5.0, 0.92, 4.5, { scale: 0.42 }); ctx.addModel('candelabra', 4.7, 0.94, -7.3, { scale: 0.38 });
  // side console vases / armor deco
  for (const sx of [-1, 1]) {
    ctx.addBox(0.7, 1.1, 0.55, w.mats.stone, sx * 5.3, 0.55, -11.9, { castShadow: true });
    ctx.addCyl(0.18, 0.26, 0.7, w.mats.iron, sx * 5.3, 2.35, -11.9, { seg: 14 });
    const sg = new THREE.SphereGeometry(0.34, 16, 10); ctx.tempGeoms.push(sg); const torso = new THREE.Mesh(sg, w.mats.iron); torso.scale.set(1, 1.15, 0.68); torso.position.set(sx * 5.3, 1.75, -11.9); ctx.group.add(torso);
    ctx.addCyl(0.17, 0.2, 0.36, w.mats.iron, sx * 5.3, 2.9, -11.9, { seg: 14 });
    ctx.addBox(0.11, 2.6, 0.11, w.mats.iron, sx * 5.3 + 0.55, 1.3, -11.7);
    ctx.addCyl(0.05, 0.01, 0.45, w.mats.iron, sx * 5.3 + 0.55, 2.85, -11.7, { seg: 8 });
    ctx.addCollider(sx * 5.3 - 0.5, sx * 5.3 + 0.5, -12.35, -11.45);
  }
  // portraits on side walls
  addPortrait(ctx, 'assets/images/art/gallery_adrien.jpg', -10.88, 3.75, 7.6, 1.3, 1.75, Math.PI / 2, { plaque: true, fallback: '#3c3030' });
  addPortrait(ctx, 'assets/images/art/gallery_isabelle.jpg', 10.88, 3.75, 7.6, 1.3, 1.75, -Math.PI / 2, { plaque: true, fallback: '#524433' });
  // doors & portals
  addDoorDeco(ctx, 0, 12.72, Math.PI, { w: 1.8, h: 3.5 });
  addDoorDeco(ctx, -10.76, 2.0, Math.PI / 2, { w: 1.4 }); addDoorDeco(ctx, 10.76, 2.0, -Math.PI / 2, { w: 1.4 });
  addDoorDeco(ctx, 10.76, -5.0, -Math.PI / 2, { w: 1.45 }); addDoorDeco(ctx, -10.76, -5.0, Math.PI / 2, { w: 1.4 });
  ctx.addPortal({ id: 'to_forecourt', x: 0, z: 12.0, to: 'forecourt', spawn: [0, -9.6], label: '推开正门 · 黑棘庄园前庭', markerY: 1.7, radius: 3.0 });
  ctx.addPortal({ id: 'to_salon', x: -10.1, z: 2.0, to: 'salon', spawn: [7.6, 2.0], label: '进入 · 会客室', markerY: 1.7 });
  ctx.addPortal({ id: 'to_study', x: 10.1, z: 2.0, to: 'study', spawn: [-7.8, 2.0], label: '进入 · 伯爵书房', markerY: 1.7 });
  ctx.addPortal({ id: 'to_dining', x: 10.1, z: -5.0, to: 'dining', spawn: [-9.1, 1.0], label: '进入 · 晚宴厅', markerY: 1.7 });
  ctx.addPortal({ id: 'to_kitchen', x: -10.1, z: -5.0, to: 'kitchen', spawn: [7.0, 7.0], label: '进入 · 厨房与配膳室', markerY: 1.7 });
  ctx.addPortal({ id: 'to_landing', x: 0, z: -8.25, to: 'landing', spawn: [0, 3.4], label: '沿大楼梯上到 · 二层长廊', detail: '扶手上落着三年的灰', markerY: 1.9, radius: 3.0 });
};

BUILDERS.salon = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [7.6, 2.0];
  addRoom(ctx, { floor: 'parquet', wall: 'wallpaper', wallColor: 0xbb9585, wallHeight: 4.4, ceilingColor: '#1b1411', beams: 3, dustCount: 70 });
  ctx.addInteriorAmbient(0x283040, 0.22, 0.34);
  addRug(ctx, 0.5, 0.2, 6.6, 5.2, 'red');
  ctx.addModel('fireplace', 0, 0, -8.52, { scale: 0.95, collide: true, cw: 3.7, cd: 1.1 });
  addPortrait(ctx, 'assets/images/art/gallery_isabelle.jpg', -0.65, 3.25, -8.82, 1.55, 1.95, 0, { plaque: true, fallback: '#544433' });
  ctx.addModel('piano', 5.85, 0, -3.35, { scale: 1.0, rot: -0.25, collide: true, cw: 2.2, cd: 1.7 });
  ctx.addModel('sofa', 0.3, 0, 0.9, { scale: 1.0, collide: true, cw: 2.6, cd: 1.15 });
  ctx.addModel('chair', -2.4, 0, -1.6, { rot: 0.85, scale: 1.0, collide: true, cw: 0.65, cd: 0.65 });
  addTable(ctx, 0.2, -1.9, { scale: 1.24 });
  addTable(ctx, 5.5, 4.35, { scale: 1.04 });
  addTable(ctx, -1.6, 5.4, { scale: 1.0 });
  addWallWindow(ctx, -9.82, 2.65, -4.3, 1.5, 2.75, { rotY: Math.PI / 2, kind: 'night', seed: 2 });
  ctx.addLight(0.3, -7.0 + 1.5, -7.3, 0xff9f50, 23, 10, { amp: 0.2, speed: 8 });
  ctx.addLight(0, 2.8, -0.8, 0xffb66c, 31, 14, { shadow: true, amp: 0.1 });
  ctx.addLight(5.8, 2.1, -3.0, 0xffbf7f, 8, 6);
  ctx.addModel('chandelier', 0, 4.28, -0.8, { scale: 0.55 });
  addGlowCluster(ctx, [[0, 1.0, -7.95], [-0.3, 0.95, -7.9], [0.35, 0.95, -7.9]], 0.85, '#ff9f58');
  addGlowCluster(ctx, [[6.2, 1.85, -3.4], [-2.0, 1.0, 5.4]], 0.5, '#ffc27a');
  addDoorDeco(ctx, 9.76, 2.0, -Math.PI / 2, { w: 1.4 });
  ctx.addPortal({ id: 'to_hall', x: 9.25, z: 2.0, to: 'hall', spawn: [-7.8, 2.0], label: '返回 · 门厅', markerY: 1.7 });
};

BUILDERS.study = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [-7.8, 2.0];
  addRoom(ctx, { floor: 'parquet', wall: 'wallpaper', wallColor: 0x9d8c72, wallHeight: 4.4, floorTile: 2.6, ceilingColor: '#15110f', beams: 3, dustCount: 75 });
  ctx.addInteriorAmbient(0x222a35, 0.22, 0.34);
  addRug(ctx, 0.3, 0.0, 5.2, 4.2, 'blue');
  ctx.addModel('bookcase', 0, 0, -8.53, { scale: 1.05, collide: true, cw: 3.9, cd: 0.85 });
  ctx.addModel('bookcase', 9.62, 0, -4.4, { scale: 1.0, rot: -Math.PI / 2, collide: true, cw: 3.8, cd: 0.8 });
  ctx.addModel('desk', 0, 0, -2.1, { scale: 1.0, collide: true, cw: 2.8, cd: 1.45 });
  ctx.addModel('chair', 0, 0, -3.35, { rot: Math.PI, collide: true, cw: 0.65, cd: 0.65, scale: 1.0 });
  ctx.addModel('fireplace', -9.5, 0, -1.7, { scale: 0.9, rot: Math.PI / 2, collide: true, cw: 3.4, cd: 1.05 });
  ctx.addModel('chair', -6.0, 0, -1.8, { rot: Math.PI / 2, collide: true, cw: 0.65, cd: 0.65 });
  addTable(ctx, -5.0, -6.4, { scale: 1.0 });
  addTable(ctx, 5.3, -6.95, { scale: 1.0 });
  addTable(ctx, 3.25, -1.2, { scale: 0.95 });
  ctx.addModel('candelabra', -4.3, 0, -6.35, { scale: 0.45 }); ctx.addModel('candelabra', 5.7, 0, -6.9, { scale: 0.42 });
  // globe / scroll clutter (procedural)
  ctx.addCyl(0.34, 0.34, 0.04, w.mats.brass, 6.4, 1.05, 5.2, { seg: 20 });
  const gl = new THREE.SphereGeometry(0.34, 18, 12); ctx.tempGeoms.push(gl); const sphere = new THREE.Mesh(gl, w.plain('globe', '#5b6d66', 0.1, 0.7)); sphere.position.set(6.4, 1.42, 5.2); ctx.group.add(sphere);
  ctx.addCyl(0.05, 0.15, 0.7, w.mats.darkwood, 6.4, 0.72, 5.2, { seg: 12 });
  ctx.addLight(0, 2.0, -2.3, 0xffb368, 21, 10, { shadow: true, amp: 0.1 });
  ctx.addLight(-8.3, 1.5, -1.7, 0xff9d4c, 22, 9, { amp: 0.22, speed: 8 });
  ctx.addLight(0, 3.0, -7.2, 0xffc079, 13, 8, { amp: 0.1 });
  addGlowCluster(ctx, [[-8.9, 1.1, -2.6], [0.95, 1.72, -2.1], [6.1, 1.15, -6.9], [-4.8, 1.0, -6.35]], 0.55, '#ffc47d');
  addDoorDeco(ctx, -9.76, 2.0, Math.PI / 2, { w: 1.4 });
  ctx.addPortal({ id: 'to_hall', x: -9.25, z: 2.0, to: 'hall', spawn: [7.8, 2.0], label: '返回 · 门厅', markerY: 1.7 });
};

BUILDERS.dining = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [-9.1, 1.0];
  addRoom(ctx, { floor: 'parquet', wall: 'wallpaper', wallColor: 0xa58575, wallHeight: 4.5, floorTile: 2.7, ceilingColor: '#17120f', beams: 3, dustCount: 75 });
  ctx.addInteriorAmbient(0x2a2d36, 0.22, 0.33);
  addRug(ctx, 0, -0.3, 8.6, 4.6, 'red');
  ctx.addModel('dining_table', 0, 0, -0.65, { scale: 1.0, collide: true, cw: 6.0, cd: 3.25 });
  ctx.addModel('fireplace', -10.5, 0, 4.9, { scale: 0.9, rot: Math.PI / 2, collide: true, cw: 3.4, cd: 1.05 });
  addPortrait(ctx, 'assets/images/art/gallery_adrien.jpg', 7.0, 2.95, -8.8, 1.25, 1.65, 0, { plaque: true, fallback: '#3f3230' });
  addTable(ctx, 8.0, 6.3, { scale: 1.1 });
  ctx.addModel('chair', 8.0, 0, 7.1, { rot: 0.1, collide: true, cw: 0.65, cd: 0.65 });
  addTable(ctx, -7.6, 6.6, { scale: 1.0 }); ctx.addModel('candelabra', -7.6, 0.8, 6.6, { scale: 0.45 });
  ctx.addModel('chandelier', 0, 4.36, -0.6, { scale: 0.66 });
  ctx.addLight(0, 2.75, -0.6, 0xffb46a, 33, 14, { shadow: true, amp: 0.08 });
  ctx.addLight(-9.0, 1.55, 4.9, 0xffa050, 18, 9, { amp: 0.2, speed: 8 });
  ctx.addLight(-7.4, 2.0, 6.5, 0xffc27f, 9, 7);
  addGlowCluster(ctx, [[-2.1, 1.58, -1.0], [2.1, 1.58, -0.2], [-7.6, 1.9, 6.6]], 0.62, '#ffc37d');
  addDoorDeco(ctx, -10.76, 1.0, Math.PI / 2, { w: 1.45 });
  addDoorDeco(ctx, 2.5, -8.76, 0, { w: 1.35 });
  ctx.addPortal({ id: 'to_hall', x: -10.15, z: 1.0, to: 'hall', spawn: [7.8, -5.0], label: '返回 · 门厅', markerY: 1.7 });
  ctx.addPortal({ id: 'to_kitchen', x: 2.5, z: -8.2, to: 'kitchen', spawn: [2.5, 6.8], label: '进入 · 厨房', markerY: 1.7 });
  if (PUZZLES.p_dining) PUZZLES.p_dining.radius = 3.5;
};

BUILDERS.kitchen = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [7.0, 7.0];
  addRoom(ctx, { floor: 'stonefloor', wall: 'plaster', wallColor: 0xb3a28a, wallHeight: 4.0, floorTile: 2.5, ceilingColor: '#171410', beams: 4, dustCount: 55 });
  ctx.addInteriorAmbient(0x2c2d31, 0.25, 0.36);
  addRug(ctx, 0.0, 3.0, 3.8, 2.3, 'plain');
  ctx.addModel('fireplace', -2.6, 0, -8.52, { scale: 0.95, collide: true, cw: 3.7, cd: 1.1 });
  // kitchen work table
  ctx.addBox(4.8, 0.12, 1.45, w.makePbr('oldwood', [3, 1], { color: 0xb3936e }), 0, 0.9, 3.2);
  for (const sx of [-2.1, 2.1]) for (const sz of [-0.55, 0.55]) ctx.addBox(0.16, 0.9, 0.16, w.mats.darkwood, sx, 0.45, 3.2 + sz);
  ctx.addCollider(-2.5, 2.5, 2.4, 4.0);
  addTable(ctx, 5.5, 5.5, { scale: 1.05 });
  addTable(ctx, 6.0, 1.0, { scale: 0.92 });
  ctx.addModel('barrel', -7.6, 0, 5.7, { collide: true, cw: 1.1, cd: 1.1 }); ctx.addModel('barrel', -8.3, 0, 4.3, { scale: 0.9, collide: true }); ctx.addModel('barrel', 7.8, 0, -6.3, { collide: true });
  // hanging herbs & copper pots
  for (let i = 0; i < 7; i++) {
    const hx = -6.2 + i * 0.62, hz = -5.6 + 0.45 * Math.sin(i * 1.7);
    ctx.addCyl(0.025, 0.025, 0.48, w.mats.rope, hx, 3.5, hz, { seg: 6, castShadow: false });
    const eg = new THREE.ConeGeometry(0.13, 0.7, 8); ctx.tempGeoms.push(eg); const herb = new THREE.Mesh(eg, i % 3 === 0 ? w.plain('herb_dry', '#7d6b45', 0, 0.9) : w.mats.leaf); herb.position.set(hx, 3.05, hz); herb.rotation.z = 0.08 * Math.sin(i * 2.2); ctx.group.add(herb);
  }
  const beamMat = w.plain('pot_copper', '#7d4a2e', 0.85, 0.4);
  for (let i = 0; i < 5; i++) {
    const px = 1.1 + i * 0.55, pz = -5.0 - 0.14 * i;
    ctx.addCyl(0.018, 0.018, 1.6, w.mats.iron, px, 3.2, pz, { seg: 6, castShadow: false });
    ctx.addCyl(0.32 - 0.03 * i, 0.24 - 0.02 * i, 0.13, beamMat, px, 2.27, pz, { seg: 18 });
  }
  // shelves west with jars
  ctx.addBox(0.55, 2.6, 3.0, w.mats.darkwood, -9.6, 1.32, 1.1);
  ctx.addCollider(-10, -9.2, -0.7, 2.9);
  for (let r = 0; r < 3; r++) for (let j = 0; j < 6; j++) ctx.addCyl(0.07, 0.085, 0.22, j % 2 ? w.mats.blueGlow : w.mats.warmDim, -9.28, 0.76 + r * 0.62, -0.15 + j * 0.42, { seg: 10, castShadow: false });
  // small candle cluster
  ctx.addModel('candelabra', 4.7, 0.94, 3.0, { scale: 0.36 });
  ctx.addLight(-2.6, 1.15, -7.4, 0xff9d4e, 26, 10, { amp: 0.24, speed: 8 });
  ctx.addLight(0, 3.0, 2.8, 0xffb66a, 27, 13, { shadow: true, amp: 0.08 });
  ctx.addLight(5.4, 2.3, 5.3, 0xffb46a, 9, 7);
  addGlowCluster(ctx, [[-2.8, 1.05, -7.9], [-2.1, 0.95, -7.85], [3.7, 1.8, 3.05]], 0.85, '#ff9f58');
  addDoorDeco(ctx, 2.5, 9.76, Math.PI, { w: 1.4 });
  addDoorDeco(ctx, 7.4, 8.76, Math.PI, { w: 1.4 });
  addDoorDeco(ctx, 9.76, -2.0, -Math.PI / 2, { w: 1.35 });
  addDoorDeco(ctx, -9.72, -4.0, Math.PI / 2, { w: 1.45, h: 2.85, mat: w.mats.iron, chains: true });
  ctx.addPortal({ id: 'to_dining', x: 2.5, z: 8.3, to: 'dining', spawn: [2.5, -6.8], label: '返回 · 晚宴厅', markerY: 1.7 });
  ctx.addPortal({ id: 'to_hall', x: 7.4, z: 8.3, to: 'hall', spawn: [-8.2, -5.0], label: '返回 · 门厅', markerY: 1.7 });
  ctx.addPortal({ id: 'to_stillroom', x: 9.26, z: -2.0, to: 'stillroom', spawn: [-6.8, -2.0], label: '进入 · 蒸馏室 / 药房', markerY: 1.7 });
  ctx.addPortal({ id: 'to_cellar', x: -9.2, z: -4.0, to: 'cellar', spawn: [-8.2, 8.1], label: '推开落门 · 地下酒窖', detail: '两把锁咬着一扇木门', markerY: 1.8, radius: 2.9 });
};

BUILDERS.stillroom = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [-6.8, -2.0];
  addRoom(ctx, { floor: 'stonefloor', wall: 'plaster', wallColor: 0x8f9a90, wallHeight: 4.0, floorTile: 2.4, ceilingColor: '#131511', beams: 4, dustCount: 60, dustColor: 0xb6c8a8 });
  ctx.addInteriorAmbient(0x25342f, 0.24, 0.34);
  ctx.addModel('alchemy_set', 0, 0, -4.8, { scale: 1.04, collide: true, cw: 3.0, cd: 1.5 });
  addTable(ctx, -4.0, 3.5, { scale: 1.05 }); addTable(ctx, 4.0, 3.5, { scale: 1.05 }); addTable(ctx, -4.0, 6.15, { scale: 0.95 });
  // shelves with apothecary bottles along east wall
  ctx.addBox(0.6, 2.8, 3.8, w.mats.darkwood, 8.55, 1.4, 0.8); ctx.addCollider(8.1, 9, -1.2, 2.8);
  for (let r = 0; r < 4; r++) for (let j = 0; j < 8; j++) {
    const mat = [w.mats.blueGlow, w.mats.warm, w.mats.redGlow, w.plain('bottle_teal', '#2e6a63', 0.15, 0.2), w.plain('bottle_violet', '#4b3569', 0.15, 0.2)][(r * 3 + j) % 5];
    ctx.addCyl(0.055, 0.075, 0.2 + 0.04 * ((r + j) % 3), mat, 8.21, 0.42 + r * 0.63, -0.55 + j * 0.38, { seg: 10, castShadow: false });
  }
  // hanging drying herbs and copper alembic glow
  for (let i = 0; i < 6; i++) {
    const hx = -6.5 + i * 0.7, hz = -7.0 + 0.25 * Math.sin(i * 2.1);
    ctx.addCyl(0.02, 0.02, 0.55, w.mats.rope, hx, 3.5, hz, { seg: 6, castShadow: false });
    const eg = new THREE.ConeGeometry(0.14, 0.55, 7); ctx.tempGeoms.push(eg); const h = new THREE.Mesh(eg, i % 2 ? w.plain('herb_dry', '#7f6d48', 0, 0.9) : w.mats.leaf); h.position.set(hx, 3.03, hz); ctx.group.add(h);
  }
  // glass retort glow
  const gl = new THREE.PointLight(0x8fbd9b, 6, 5, 2); gl.position.set(0, 2.0, -4.8); ctx.group.add(gl);
  ctx.addLight(0, 2.8, -3.3, 0xffbf76, 25, 12, { shadow: true, amp: 0.08 });
  ctx.addLight(-4.0, 2.1, 3.5, 0xffb46d, 11, 8, { amp: 0.12 });
  ctx.addLight(6.8, 2.3, 4.2, 0xb7d0b3, 10, 9);
  addGlowCluster(ctx, [[-0.4, 1.55, -4.8], [-4.0, 1.25, 3.5], [4.0, 1.25, 3.5]], 0.6, '#ffc77e');
  addDoorDeco(ctx, -8.76, -2.0, Math.PI / 2, { w: 1.35 });
  addDoorDeco(ctx, 7.0, -8.76, 0, { w: 1.35, mat: w.mats.iron });
  ctx.addPortal({ id: 'to_kitchen', x: -8.25, z: -2.0, to: 'kitchen', spawn: [7.2, -2.0], label: '返回 · 厨房', markerY: 1.7 });
  ctx.addPortal({ id: 'to_garden', x: 7.0, z: -7.2, to: 'garden', spawn: [9.3, -2.5], label: '走出侧门 · 荒芜药草园', markerY: 1.7 });
};

BUILDERS.landing = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [0, 3.4];
  addRoom(ctx, { floor: 'parquet', wall: 'wallpaper', wallColor: 0x9f8d78, wallHeight: 3.9, floorTile: 2.6, ceilingColor: '#17130f', beams: 5, dustCount: 70 });
  ctx.addInteriorAmbient(0x252c3a, 0.22, 0.34);
  addRug(ctx, 0, 0.1, 22.6, 2.3, 'red');
  addWallWindow(ctx, -5.8, 2.15, 4.84, 1.35, 2.4, { rotY: Math.PI, kind: 'night', seed: 3, color: 0x8ba9bf });
  addWallWindow(ctx, 5.8, 2.15, 4.84, 1.35, 2.4, { rotY: Math.PI, kind: 'night', seed: 4, color: 0x8ba9bf });
  // armor deco
  ctx.addBox(0.72, 1.07, 0.55, w.mats.stone, 6.9, 0.54, -3.62); ctx.addCyl(0.17, 0.25, 0.68, w.mats.iron, 6.9, 2.3, -3.62, { seg: 14 });
  const sg = new THREE.SphereGeometry(0.32, 16, 10); ctx.tempGeoms.push(sg); const torso = new THREE.Mesh(sg, w.mats.iron); torso.scale.set(1, 1.15, 0.68); torso.position.set(6.9, 1.72, -3.62); ctx.group.add(torso);
  ctx.addCyl(0.16, 0.19, 0.34, w.mats.iron, 6.9, 2.82, -3.62, { seg: 14 });
  ctx.addBox(0.1, 2.35, 0.1, w.mats.iron, 7.42, 1.18, -3.42); ctx.addCyl(0.05, 0.01, 0.4, w.mats.iron, 7.42, 2.55, -3.42, { seg: 8 });
  ctx.addCollider(6.4, 7.55, -4.05, -3.25);
  // portraits on north wall (between doors)
  addPortrait(ctx, 'assets/images/art/gallery_celeste.jpg', -5.25, 2.55, -4.78, 0.92, 1.24, 0, { fallback: '#513f4d' });
  addPortrait(ctx, 'assets/images/art/gallery_annette.jpg', 0.55, 2.55, -4.78, 0.86, 1.16, 0, { fallback: '#3f504c' });
  addPortrait(ctx, 'assets/images/art/gallery_henri.jpg', 6.62, 2.55, -4.78, 0.86, 1.16, 0, { fallback: '#454650' });
  // sideboard with candles
  addTable(ctx, -6.4, 4.15, { scale: 0.9 }); ctx.addModel('candelabra', -6.4, 0.75, 4.15, { scale: 0.4 });
  addTable(ctx, 6.4, 4.15, { scale: 0.9 });
  ctx.addLight(-5.0, 2.6, -3.7, 0xffba70, 13, 9); ctx.addLight(5.0, 2.6, -3.7, 0xffba70, 13, 9);
  ctx.addLight(0, 2.7, 2.9, 0x92b4cd, 12, 10, { amp: 0.06 }); ctx.addLight(0, 2.9, -0.5, 0xffb56c, 15, 11, { shadow: true, amp: 0.08 });
  addGlowCluster(ctx, [[-6.4, 1.75, 4.15], [1.9, 1.3, -4.45], [-1.9, 1.3, -4.45]], 0.5, '#ffc37d');
  addDoorDeco(ctx, -8.0, -4.77, 0, { w: 0.95, h: 2.55 }); addDoorDeco(ctx, -2.5, -4.77, 0, { w: 0.95, h: 2.55 }); addDoorDeco(ctx, 3.5, -4.77, 0, { w: 0.95, h: 2.55 }); addDoorDeco(ctx, 9.4, -4.77, 0, { w: 1.05, h: 2.6, mat: w.mats.iron, chains: true });
  addDoorDeco(ctx, -12.76, 0, Math.PI / 2, { w: 1.35 }); addDoorDeco(ctx, 0, 4.76, Math.PI, { w: 2.6, h: 3.1, mat: w.makePbr('darkwood', [1, 1], { color: 0x7a5c43 }) });
  ctx.addPortal({ id: 'to_hall', x: 0, z: 4.05, to: 'hall', spawn: [0, -7.2], label: '沿大楼梯回到 · 门厅', markerY: 1.5, radius: 2.7 });
  ctx.addPortal({ id: 'to_gallery', x: -12.15, z: 0, to: 'gallery', spawn: [8.8, 0], label: '进入 · 莫尔奈家族画廊', markerY: 1.7 });
  ctx.addPortal({ id: 'to_count_bedroom', x: -8.0, z: -4.15, to: 'count_bedroom', spawn: [0, 7.0], label: '进入 · 伯爵主卧', markerY: 1.7, radius: 2.4 });
  ctx.addPortal({ id: 'to_camille_room', x: -2.5, z: -4.15, to: 'camille_room', spawn: [0, 6.2], label: '进入 · 卡米耶的闺房', markerY: 1.7, radius: 2.4 });
  ctx.addPortal({ id: 'to_guest_room', x: 3.5, z: -4.15, to: 'guest_room', spawn: [0, 6.2], label: '进入 · 西客房', markerY: 1.7, radius: 2.4 });
  ctx.addPortal({ id: 'to_bell_tower', x: 9.4, z: -4.15, to: 'bell_tower', spawn: [0, 8.0], label: '登上铁梯 · 夜莺钟楼', detail: '铁梯被四音锁扣住', lockedText: '铁梯的扣锁尚未松开（需先在密仪厅解开四音锁）', markerY: 1.8, radius: 2.4 });
};

BUILDERS.gallery = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [8.8, 0];
  addRoom(ctx, { floor: 'parquet', wall: 'wallpaper', wallColor: 0x8e7e6f, wallHeight: 4.2, floorTile: 2.6, ceilingColor: '#151310', beams: 3, dustCount: 85 });
  ctx.addInteriorAmbient(0x272c3a, 0.22, 0.35);
  addRug(ctx, 0, 0.4, 8.0, 3.8, 'blue');
  addPortrait(ctx, GALLERY_ART.henri, -8.2, 2.45, -5.82, 1.5, 1.98, 0, { plaque: true, fallback: '#444653' });
  addPortrait(ctx, GALLERY_ART.celeste, -4.1, 2.45, -5.82, 1.5, 1.98, 0, { plaque: true, fallback: '#5b425b' });
  addPortrait(ctx, GALLERY_ART.adrien, 0.0, 2.45, -5.82, 1.6, 2.1, 0, { plaque: true, fallback: '#573438' });
  addPortrait(ctx, GALLERY_ART.isabelle, 4.1, 2.45, -5.82, 1.5, 1.98, 0, { plaque: true, fallback: '#5a5040' });
  addPortrait(ctx, GALLERY_ART.annette, 8.2, 2.45, -5.82, 1.5, 1.98, 0, { plaque: true, fallback: '#415650' });
  addTable(ctx, 0, 2.55, { scale: 1.15, collide: true }); ctx.addModel('candelabra', 0.0, 0.92, 2.55, { scale: 0.52 });
  addTable(ctx, 5.0, 3.55, { scale: 0.96 }); addTable(ctx, -5.0, 3.55, { scale: 0.96 });
  ctx.addModel('sofa', 0, 0, -3.65, { rot: Math.PI, collide: true, cw: 2.6, cd: 1.15, scale: 0.96 });
  addTable(ctx, 8.2, -3.6, { scale: 0.9 });
  ctx.addLight(0, 3.1, -4.0, 0xffb56a, 18, 12, { shadow: true, amp: 0.08 });
  ctx.addLight(-6.5, 3.0, -4.2, 0xffb871, 11, 8); ctx.addLight(6.5, 3.0, -4.2, 0xffb871, 11, 8);
  ctx.addLight(0, 2.6, 2.6, 0xffb371, 8, 7);
  addGlowCluster(ctx, [[0, 1.7, 2.55], [8.2, 1.2, -3.6], [-8.2, 1.0, -5.0], [8.2, 1.0, -5.0]], 0.55, '#ffc27c');
  ctx.addModel('chandelier', 0, 4.12, 0.5, { scale: 0.45 });
  addDoorDeco(ctx, 10.76, 0, -Math.PI / 2, { w: 1.4 });
  ctx.addPortal({ id: 'to_landing', x: 10.25, z: 0, to: 'landing', spawn: [-10.4, 0], label: '返回 · 二层长廊', markerY: 1.7 });
};

BUILDERS.count_bedroom = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [0, 7.0];
  addRoom(ctx, { floor: 'parquet', wall: 'wallpaper', wallColor: 0x92766f, wallHeight: 4.25, floorTile: 2.5, ceilingColor: '#16120f', beams: 3, dustCount: 70 });
  ctx.addInteriorAmbient(0x272b3a, 0.22, 0.33);
  addRug(ctx, 0.3, 1.1, 6.6, 5.0, 'red');
  ctx.addModel('canopy_bed', 0, 0, -4.35, { scale: 1.0, collide: true, cw: 2.55, cd: 3.15 });
  ctx.addModel('mirror_stand', 5.2, 0, -7.65, { scale: 1.0, rot: 0, collide: true, cw: 1.8, cd: 0.9 });
  addTable(ctx, 5.8, -5.6, { scale: 0.82 });
  ctx.addModel('fireplace', -9.45, 0, 2.2, { scale: 0.9, rot: Math.PI / 2, collide: true, cw: 3.4, cd: 1.05 });
  ctx.addModel('chair', -4.7, 0, 1.4, { rot: 1.35, collide: true, cw: 0.65, cd: 0.65 });
  ctx.addModel('sofa', 2.4, 0, 5.5, { rot: Math.PI, collide: true, cw: 2.6, cd: 1.15, scale: 0.92 });
  addTable(ctx, -5.2, 5.6, { scale: 1.0 }); ctx.addModel('candelabra', -5.2, 0.82, 5.6, { scale: 0.45 });
  addWallWindow(ctx, 9.82, 2.55, 1.4, 1.55, 2.75, { rotY: -Math.PI / 2, kind: 'night', seed: 7, color: 0x86a7be });
  addPortrait(ctx, 'assets/images/art/gallery_isabelle.jpg', -9.82, 2.85, -4.6, 1.05, 1.4, Math.PI / 2, { fallback: '#514434' });
  ctx.addModel('chandelier', 0, 4.18, 0.4, { scale: 0.45 });
  ctx.addLight(0, 2.7, 0.3, 0xffb56b, 27, 13, { shadow: true, amp: 0.08 });
  ctx.addLight(4.5, 2.2, -6.0, 0xffbd7a, 14, 8); ctx.addLight(-8.2, 1.5, 2.2, 0xff9e52, 15, 8, { amp: 0.2, speed: 8 });
  ctx.addLight(8.9, 2.4, 1.2, 0x8aacd0, 12, 10, { amp: 0.06 });
  addGlowCluster(ctx, [[5.25, 2.6, -7.82], [5.95, 2.6, -7.82], [-3.7, 3.1, 2.2], [-5.2, 1.75, 5.6]], 0.55, '#ffc27c');
  addDoorDeco(ctx, 0, 8.76, Math.PI, { w: 1.4 });
  ctx.addPortal({ id: 'to_landing', x: 0, z: 8.2, to: 'landing', spawn: [-8.0, -2.8], label: '返回 · 二层长廊', markerY: 1.7 });
};

BUILDERS.camille_room = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [0, 6.2];
  addRoom(ctx, { floor: 'oldwood', wall: 'wallpaper', wallColor: 0x948276, wallHeight: 4.0, floorTile: 2.4, ceilingColor: '#161310', beams: 3, dustCount: 70, dustColor: 0xc9d2d2 });
  ctx.addInteriorAmbient(0x283140, 0.22, 0.34);
  addRug(ctx, 0.4, 1.4, 5.4, 4.2, 'blue');
  ctx.addModel('canopy_bed', 5.15, 0, -0.3, { scale: 0.86, collide: true, cw: 2.2, cd: 2.75 });
  // music box on a small dresser
  addTable(ctx, 2.0, -5.0, { scale: 0.9 });
  ctx.addBox(0.46, 0.22, 0.34, w.makePbr('darkwood', [1, 1], { color: 0xb09071 }), 2.0, 0.97, -5.0);
  ctx.addBox(0.4, 0.035, 0.28, w.mats.gold, 2.0, 1.095, -5.0);
  ctx.addCyl(0.035, 0.035, 0.03, w.mats.brass, 2.26, 1.03, -5.0, { rot: [0, 0, Math.PI / 2], seg: 10 });
  ctx.addCyl(0.09, 0.09, 0.22, w.mats.brass, 2.0, 1.17, -5.14, { rot: [0, 0, Math.PI / 2], seg: 14 });
  addGlowCluster(ctx, [[2.0, 1.35, -5.0], [1.68, 1.2, -5.0]], 0.55, '#ffc98b');
  addTable(ctx, 4.45, 1.95, { scale: 0.85 });
  ctx.addModel('desk', -4.2, 0, 5.1, { rot: Math.PI, scale: 0.9, collide: true, cw: 2.6, cd: 1.3 });
  ctx.addModel('chair', -4.2, 0, 3.9, { rot: 0.1, collide: true, cw: 0.65, cd: 0.65 });
  ctx.addBox(2.2, 2.65, 0.7, w.makePbr('darkwood', [2, 2], { color: 0xb39577 }), -7.7, 1.33, -4.8, { rot: [0, Math.PI / 2, 0] });
  ctx.addCollider(-8.1, -7.2, -6.0, -3.6);
  addWallWindow(ctx, -0.3, 2.45, -7.82, 1.65, 2.85, { kind: 'night', seed: 11, color: 0x88abcd, curtains: true, curtainMat: w.plain('sheer_curtain', '#9fafb1', 0, 0.9) });
  addPortrait(ctx, 'assets/images/portraits/camille.jpg', 8.84, 2.35, -4.5, 1.05, 1.45, -Math.PI / 2, { frame: 0.085, fallback: '#544c4d' });
  ctx.addModel('candelabra', -5.6, 0, -2.2, { scale: 0.52 });
  ctx.addLight(0.9, 2.5, -2.5, 0xffbc7a, 22, 12, { shadow: true, amp: 0.1 });
  ctx.addLight(-4.2, 1.9, 4.2, 0xffb46a, 10, 8);
  ctx.addLight(0.0, 2.6, -7.2, 0x8db2d2, 15, 11, { amp: 0.06, speed: 2 });
  addGlowCluster(ctx, [[-5.6, 2.0, -2.2], [2.0, 1.38, -5.0]], 0.5, '#ffc582');
  addDoorDeco(ctx, 0, 7.76, Math.PI, { w: 1.35, mat: w.mats.iron });
  ctx.addPortal({ id: 'to_landing', x: 0, z: 7.2, to: 'landing', spawn: [-2.5, -2.8], label: '返回 · 二层长廊', markerY: 1.7 });
};

BUILDERS.guest_room = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [0, 6.2];
  addRoom(ctx, { floor: 'parquet', wall: 'wallpaper', wallColor: 0x998b7c, wallHeight: 3.9, floorTile: 2.5, ceilingColor: '#15130f', beams: 3, dustCount: 65 });
  ctx.addInteriorAmbient(0x262c3a, 0.22, 0.34);
  addRug(ctx, 0.5, 1.0, 5.4, 4.6, 'plain');
  ctx.addModel('canopy_bed', -5.0, 0, -2.1, { scale: 0.84, rot: -Math.PI / 2, collide: true, cw: 2.3, cd: 2.7 });
  ctx.addModel('sofa', 3.8, 0, 5.35, { rot: 0, collide: true, cw: 2.6, cd: 1.15, scale: 0.93 });
  // traveler trunks as document stations
  const trunk = (tx, tz, rot) => {
    ctx.addBox(1.15, 0.55, 0.62, w.makePbr('oldwood', [1, 1], { color: 0xa98965 }), tx, 0.3, tz, { rot: [0, rot, 0] });
    ctx.addBox(1.22, 0.07, 0.68, w.mats.darkwood, tx, 0.61, tz, { rot: [0, rot, 0] });
    for (const dx of [-0.33, 0.33]) ctx.addBox(0.09, 0.58, 0.67, w.mats.brass, tx + dx * Math.cos(rot), 0.3, tz - dx * Math.sin(rot), { rot: [0, rot, 0] });
    ctx.addBox(0.16, 0.17, 0.08, w.mats.gold, tx, 0.4, tz + 0.34 * Math.cos(rot));
    ctx.addCollider(tx - 0.7, tx + 0.7, tz - 0.52, tz + 0.52);
  };
  trunk(-4.0, 2.2, 0.06); trunk(4.0, 2.2, -0.05); trunk(-4.0, -4.2, 0.1);
  addTable(ctx, 0, -3.0, { scale: 1.05 });
  addTable(ctx, 4.5, -4.6, { scale: 0.92 });
  addWallWindow(ctx, 4.5, 2.25, -7.82, 1.45, 2.5, { kind: 'night', seed: 14, color: 0x8fb0cb });
  ctx.addBox(1.4, 1.85, 0.07, w.makePbr('mirror', [1, 1], { color: 0xbccacc, metalness: 1, roughness: 0.08 }), -8.82, 2.35, -1.8, { rot: [0, Math.PI / 2, 0] }).material = w.mats.mirror;
  ctx.addLight(0.5, 2.6, 0.2, 0xffb56b, 21, 12, { shadow: true, amp: 0.08 });
  ctx.addLight(4.5, 2.2, -6.5, 0x8db0cd, 10, 9, { amp: 0.06 });
  ctx.addModel('candelabra', 4.5, 0.86, -4.6, { scale: 0.4 });
  ctx.addLight(4.5, 1.8, -4.6, 0xffbd7b, 9, 7);
  addGlowCluster(ctx, [[-4, 1.2, 2.2], [4, 1.2, 2.2], [0, 1.25, -3.0], [-4, 1.2, -4.2], [4.5, 1.75, -4.6]], 0.46, '#ffc27c');
  addDoorDeco(ctx, 0, 7.76, Math.PI, { w: 1.35 });
  ctx.addPortal({ id: 'to_landing', x: 0, z: 7.2, to: 'landing', spawn: [3.5, -2.8], label: '返回 · 二层长廊', markerY: 1.7 });
};

BUILDERS.cellar = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [-8.2, 8.0];
  addRoom(ctx, { floor: 'stonefloor', wall: 'mossstone', wallColor: 0x8b8c89, wallHeight: 4.9, floorTile: 3.0, ceilingColor: '#0b0c0d', beams: 6, dust: false, wainscot: false, crown: false });
  ctx.addInteriorAmbient(0x1c2835, 0.26, 0.3);
  ctx.world.scene.fog = new THREE.FogExp2(0x050a0f, 0.027);
  ctx.addDust(65, 0xa9b3aa);
  // stone floor center path and pillars
  const pillarMat = w.makePbr('stone', [1.2, 1.8], { color: 0x888781, roughness: 0.92 });
  for (const [px, pz] of [[-5.6, -5.2], [5.6, -5.2], [-5.6, 4.6], [5.6, 4.6]]) {
    ctx.addBox(1.0, 4.5, 1.0, pillarMat, px, 2.25, pz); ctx.addBox(1.35, 0.32, 1.35, pillarMat, px, 0.16, pz); ctx.addBox(1.3, 0.28, 1.3, pillarMat, px, 4.36, pz);
    ctx.addCollider(px - 0.62, px + 0.62, pz - 0.62, pz + 0.62);
  }
  // wine racks
  ctx.addModel('wine_rack', -12.4, 0, 4.4, { rot: Math.PI / 2, scale: 1.0, collide: true, cw: 3.8, cd: 0.8 });
  ctx.addModel('wine_rack', -12.4, 0, -0.8, { rot: Math.PI / 2, scale: 1.0, collide: true, cw: 3.8, cd: 0.8 });
  ctx.addModel('wine_rack', 12.4, 0, 5.4, { rot: -Math.PI / 2, scale: 1.0, collide: true, cw: 3.8, cd: 0.8 });
  ctx.addModel('wine_rack', 12.4, 0, 0.2, { rot: -Math.PI / 2, scale: 1.0, collide: true, cw: 3.8, cd: 0.8 });
  ctx.addModel('wine_rack', -7.8, 0, -10.4, { scale: 1.0, collide: true, cw: 3.9, cd: 0.8 });
  ctx.addModel('wine_rack', 7.8, 0, -10.4, { scale: 1.0, collide: true, cw: 3.9, cd: 0.8 });
  // barrels
  const bpos = [[9.0, 8.6, 1], [10.2, 8.0, 0.9], [8.0, 8.9, 0.92], [-3.8, -8.8, 1], [-2.8, -9.1, 0.92], [9.7, 2.8, 0.9]];
  for (let i = 0; i < bpos.length; i++) { const [x, z, s] = bpos[i]; ctx.addModel('barrel', x, 0, z, { scale: s, rot: i * 0.7, collide: true, cw: 1.1, cd: 1.1 }); }
  // copper pipe manifold near p_pipes [-3, 2]
  const copper = w.plain('pipe_copper', '#7b5737', 0.8, 0.35); const pipeBlue = w.plain('pipe_blue_glow', '#427f7e', 0.5, 0.35);
  for (let i = 0; i < 4; i++) {
    ctx.addCyl(0.085, 0.085, 4.4, i === 1 ? pipeBlue : (i === 2 ? w.mats.redGlow : copper), -5.1 + i * 0.34, 2.2, 1.2, { seg: 14 });
    ctx.addBox(0.22, 0.18, 0.22, w.mats.brass, -5.1 + i * 0.34, 0.8, 1.2);
    ctx.addCyl(0.17, 0.17, 0.09, w.mats.iron, -5.1 + i * 0.34, 2.35, 1.42, { rot: [Math.PI / 2, 0, 0], seg: 16 });
  }
  ctx.addBox(2.3, 0.18, 0.35, copper, -4.6, 3.55, 1.2);
  ctx.addBox(2.3, 0.16, 0.35, copper, -4.6, 1.45, 1.2);
  ctx.addCollider(-5.5, -3.6, 0.6, 1.8);
  addTable(ctx, 7.0, 7.2, { scale: 1.05 }); ctx.addModel('candelabra', 7.0, 0.92, 7.2, { scale: 0.42 });
  addTable(ctx, -7.0, -6.5, { scale: 1.05 }); addTable(ctx, 6.0, -7.0, { scale: 1.0 });
  ctx.addModel('barrel', -9.2, 0, 5.2, { scale: 0.95, collide: true });
  // doors
  addDoorDeco(ctx, -8.2, 10.74, Math.PI, { w: 1.6, h: 3.0, mat: w.makePbr('oldwood', [1, 1], { color: 0x8e6d50 }) });
  addDoorDeco(ctx, 12.74, -4.0, -Math.PI / 2, { w: 1.5, mat: w.mats.iron });
  addDoorDeco(ctx, 0, -10.73, 0, { w: 2.1, h: 3.5, mat: w.mats.iron, chains: true });
  addDoorDeco(ctx, -12.74, 3.0, Math.PI / 2, { w: 1.5, mat: w.mats.iron, chains: true });
  // lights
  ctx.addLight(-8.2, 3.0, 6.4, 0xffb06a, 16, 10, { amp: 0.12 });
  ctx.addLight(-3.6, 3.2, 1.6, 0x5b9a9c, 13, 8, { amp: 0.14, speed: 2.5 });
  ctx.addLight(6.4, 3.1, -5.6, 0xffb168, 18, 11, { shadow: true, amp: 0.1 });
  ctx.addLight(0, 3.6, -8.6, 0x8f4a5a, 15, 10, { amp: 0.15, speed: 2 });
  ctx.addLight(8.6, 3.0, 5.2, 0xffb46d, 10, 9);
  addGlowCluster(ctx, [[-8.2, 2.2, 9.8], [7.0, 1.72, 7.2], [6.0, 1.5, -7.0], [-7.0, 1.5, -6.5], [-4.3, 2.6, 1.9]], 0.56, '#ffc27c');
  addGlowCluster(ctx, [[-4.1, 2.5, 1.3], [-4.1, 1.3, 1.3]], 0.42, '#79c4c1');
  ctx.addPortal({ id: 'to_kitchen', x: -8.2, z: 9.85, to: 'kitchen', spawn: [-8.2, -2.5], label: '沿石阶回到 · 厨房', markerY: 1.9, radius: 2.7 });
  ctx.addPortal({ id: 'to_morgue', x: 12.15, z: -4.0, to: 'morgue', spawn: [-8.0, 2.5], label: '推开铁门 · 旧停尸间', detail: '门后冷得不像地窖', code: 'morgue_key', markerY: 1.8, radius: 2.7 });
  ctx.addPortal({ id: 'to_crypt', x: 0, z: -9.9, to: 'crypt', spawn: [0, 8.3], label: '推开银链门 · 夜莺密仪厅', detail: '三道银链锁着门后的黑暗', markerY: 2.1, radius: 3.0 });
  ctx.addPortal({ id: 'to_tunnel', x: -12.15, z: 3.0, to: 'tunnel', spawn: [-9.5, 0], label: '钻入拱门 · 告解密道', detail: '铁栅后吹来湿冷的风', requiresFlags: ['pipes_solved'], lockedText: '密道拱门的铁栅仍锁着（接通酒窖铜管后开启）', markerY: 1.8, radius: 2.7 });
};

BUILDERS.morgue = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [-8.0, 2.5];
  addRoom(ctx, { floor: 'stonefloor', wall: 'mossstone', wallColor: 0x8a9796, wallHeight: 4.0, floorTile: 2.4, ceilingColor: '#0d0f11', beams: 4, dust: false, wainscot: false, crown: false });
  ctx.addInteriorAmbient(0x1e3036, 0.28, 0.32);
  ctx.world.scene.fog = new THREE.FogExp2(0x071012, 0.026);
  ctx.addDust(55, 0xb8c7c5);
  ctx.addModel('morgue_slab', 0, 0, -1.2, { collide: true, cw: 2.85, cd: 1.4, scale: 1.0 });
  ctx.addModel('coffin', -6.0, 0, 1.8, { rot: 0.28, collide: true, cw: 1.0, cd: 2.3 });
  ctx.addModel('coffin', -6.1, 0, -2.4, { rot: -0.12, collide: true, cw: 1.0, cd: 2.3 });
  ctx.addModel('barrel', 7.6, 0, 5.2, { scale: 0.9, collide: true });
  addTable(ctx, 3.5, -2.05, { scale: 1.05 });
  addTable(ctx, -4.0, 4.0, { scale: 1.0 });
  addTable(ctx, -5.0, -6.5, { scale: 1.05 });
  // shelves with specimen jars
  ctx.addBox(0.62, 2.7, 3.4, w.mats.darkwood, 9.48, 1.35, 2.6); ctx.addCollider(9.1, 9.9, 0.8, 4.4);
  for (let r = 0; r < 4; r++) for (let j = 0; j < 7; j++) {
    const mat = j % 3 === 0 ? w.mats.blueGlow : (j % 3 === 1 ? w.mats.warmDim : w.plain('jar_dark', '#30564e', 0.1, 0.25));
    ctx.addCyl(0.06, 0.085, 0.22, mat, 9.12, 0.45 + r * 0.6, 1.25 + j * 0.42, { seg: 10, castShadow: false });
    ctx.addCyl(0.09, 0.09, 0.035, w.mats.brass, 9.12, 0.575 + r * 0.6, 1.25 + j * 0.42, { seg: 10, castShadow: false });
  }
  // surgical lamp deco above slab
  ctx.addCyl(0.045, 0.045, 1.3, w.mats.iron, 0, 3.48, -1.2, { seg: 8 }); ctx.addCyl(0.6, 0.42, 0.22, w.mats.iron, 0, 2.85, -1.2, { seg: 24 });
  ctx.addCyl(0.38, 0.38, 0.03, w.mats.warm, 0, 2.725, -1.2, { seg: 24 });
  addWallWindow(ctx, 0, 2.95, -8.84, 1.08, 1.25, { kind: 'blue', seed: 21, color: 0x8baabf, curtains: false });
  addDoorDeco(ctx, -9.76, 3.0, Math.PI / 2, { w: 1.45, mat: w.mats.iron });
  ctx.addLight(0, 2.45, -1.2, 0xffc382, 25, 11, { shadow: true, amp: 0.06 });
  ctx.addLight(4.7, 2.1, 3.2, 0xffb16a, 12, 8, { amp: 0.1 });
  ctx.addLight(0, 2.9, -7.4, 0x80afc9, 10, 9, { amp: 0.06 });
  ctx.addLight(-5.6, 2.0, -4.6, 0x7aa5a4, 8, 8);
  addGlowCluster(ctx, [[-0.44, 2.57, -1.2], [0.44, 2.57, -1.2], [3.5, 1.24, -2.05], [-4.0, 1.2, 4.0], [-5.0, 1.25, -6.5]], 0.55, '#ffc27f');
  ctx.addPortal({ id: 'to_cellar', x: -9.25, z: 3.0, to: 'cellar', spawn: [10.2, -4.0], label: '返回 · 地下酒窖', markerY: 1.7 });
};

BUILDERS.tunnel = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [-9.5, 0];
  addRoom(ctx, { floor: 'stonefloor', wall: 'mossstone', wallColor: 0x788683, wallHeight: 3.5, floorTile: 2.0, ceilingColor: '#080b0d', beams: 8, dust: false, wainscot: false, crown: false });
  ctx.addInteriorAmbient(0x17262c, 0.26, 0.3);
  ctx.world.scene.fog = new THREE.FogExp2(0x050b0d, 0.045);
  ctx.addDust(50, 0x9cb0aa);
  // shallow water channel along the center-south
  ctx.addPlane(22, 0.78, new THREE.MeshStandardMaterial({ color: 0x102a2f, roughness: 0.16, metalness: 0.6, transparent: true, opacity: 0.85 }), 0, 0.035, 1.25, { face: 'up', receiveShadow: false });
  // ribs & side buttresses
  const rib = w.makePbr('stone', [1, 1], { color: 0x88827a, roughness: 0.9 });
  for (const x of [-9.5, -6.3, -3.1, 0.1, 3.3, 6.5, 9.7]) {
    for (const sz of [-1, 1]) { ctx.addBox(0.45, 3.4, 0.52, rib, x, 1.7, sz * (D / 2 - 0.25)); ctx.addBox(0.62, 0.22, 0.68, rib, x, 3.27, sz * (D / 2 - 0.28), { castShadow: false }); }
    ctx.addBox(0.45, 0.38, D - 0.45, w.makePbr('stone', [2.6, 0.4], { color: 0x77736c, roughness: 0.92 }), x, 3.28, 0, { castShadow: false });
  }
  // wall height marks (tallies) as small brass plaques
  for (let i = 0; i < 12; i++) { const px = -8.6 + i * 1.5, h = 0.82 + 0.05 * (i % 5) + 0.012 * i * (i % 3); ctx.addBox(0.035, 0.018, 0.36, w.mats.brass, px, 1.05 + h, -D / 2 + 0.5); ctx.addBox(0.12, 0.03, 0.04, w.mats.brass, px, 1.05 + h, -D / 2 + 0.5); }
  // torches
  for (const x of [-8.3, -3.4, 1.8, 7.2]) {
    ctx.addCyl(0.05, 0.07, 0.62, w.mats.darkwood, x, 2.08, -D / 2 + 0.72, { seg: 8 });
    ctx.addCyl(0.16, 0.1, 0.2, w.mats.iron, x, 2.43, -D / 2 + 0.72, { seg: 10 });
    ctx.addFlame(x, 2.76, -D / 2 + 0.72, 1.05, '#ffb86b');
  }
  ctx.addFlame(2.6, 2.76, D / 2 - 0.74, 0.9, '#ffb86b');
  ctx.addLight(-8.3, 2.65, -2.6, 0xffb064, 13, 8); ctx.addLight(-3.4, 2.65, -2.6, 0xffb064, 13, 8); ctx.addLight(1.8, 2.65, -2.6, 0xffb064, 14, 8, { shadow: true }); ctx.addLight(7.2, 2.65, -2.6, 0xffb064, 13, 8);
  ctx.addLight(0, 2.1, -3.0, 0x79a7b6, 9, 7, { amp: 0.08 });
  // ladder to garden well
  for (const sx of [-0.33, 0.33]) ctx.addBox(0.08, 3.3, 0.08, w.mats.oldwood, sx, 1.65, -D / 2 + 0.72);
  for (let i = 0; i < 7; i++) ctx.addBox(0.74, 0.065, 0.065, w.mats.oldwood, 0, 0.4 + i * 0.43, -D / 2 + 0.72);
  addDoorDeco(ctx, -11.75, 0, Math.PI / 2, { w: 1.55, mat: w.mats.iron, chains: true });
  addDoorDeco(ctx, 11.75, 0, -Math.PI / 2, { w: 1.55, mat: w.mats.iron, chains: true });
  ctx.addCollider(10.9, 12.2, -0.95, 0.95); ctx.addCollider(-12.2, -10.9, -0.95, 0.95);
  ctx.addPortal({ id: 'to_cellar', x: -10.8, z: 0, to: 'cellar', spawn: [-10.7, 3.0], label: '返回 · 地下酒窖', markerY: 1.7, radius: 2.6 });
  ctx.addPortal({ id: 'to_church', x: 10.8, z: 0, to: 'church', spawn: [-9.0, 4.0], label: '推开东端铁门 · 圣奥班教堂', detail: '门上的凯撒密盘还暗着', requiresFlags: ['church_cipher_solved'], lockedText: '密道东端的铁门被凯撒密盘锁住', markerY: 1.8, radius: 2.6 });
  ctx.addPortal({ id: 'to_garden', x: 0, z: -2.85, to: 'garden', spawn: [-9.7, 2.4], label: '沿木梯爬回 · 荒芜药草园', requiresFlags: ['well_solved'], lockedText: '井口木梯被铁链锁住（解开古井四象盘后开启）', markerY: 2.1, radius: 2.4 });
};

BUILDERS.crypt = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [0, 8.3];
  addRoom(ctx, { floor: 'stonefloor', wall: 'mossstone', wallColor: 0x80888a, wallHeight: 7.4, floorTile: 3.2, ceilingColor: '#090b0d', beams: 5, dust: false, wainscot: false, crown: false });
  ctx.addInteriorAmbient(0x182834, 0.28, 0.3);
  ctx.world.scene.fog = new THREE.FogExp2(0x060b10, 0.032);
  ctx.addDust(80, 0xb1b9b2);
  // sigil floor
  const sg = new THREE.CircleGeometry(6.55, 56); ctx.tempGeoms.push(sg);
  const sigMat = new THREE.MeshBasicMaterial({ map: sigilTexture(true), transparent: false, depthWrite: true, toneMapped: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const sig = new THREE.Mesh(sg, sigMat); sig.rotation.x = -Math.PI / 2; sig.position.set(0, 0.032, 0.5); ctx.group.add(sig);
  // pillars
  const pmat = w.makePbr('stone', [1.2, 2.6], { color: 0x8b8781, roughness: 0.9 });
  for (const [px, pz] of [[-7.8, -7.0], [7.8, -7.0], [-7.8, 2.2], [7.8, 2.2], [-7.8, 8.4], [7.8, 8.4]]) {
    ctx.addCyl(0.5, 0.62, 5.2, pmat, px, 2.6, pz, { seg: 14 }); ctx.addBox(1.4, 0.35, 1.4, pmat, px, 0.17, pz); ctx.addBox(1.45, 0.32, 1.45, pmat, px, 5.25, pz);
    ctx.addCollider(px - 0.65, px + 0.65, pz - 0.65, pz + 0.65);
  }
  // the great inverted bell
  ctx.addModel('bell', 0, 4.15, -0.5, { scale: 1.15 });
  addChains(ctx, -2.1, 7.35, -0.5, -2.1, 7.18, -0.5, 3, w.mats.iron);
  for (const sx of [-2.05, 2.05]) { ctx.addCyl(0.055, 0.055, 2.1, w.mats.iron, sx, 6.35, -0.5, { seg: 8 }); }
  addChains(ctx, -1.3, 4.25, -0.5, -1.3, 7.35, -0.5, 18); addChains(ctx, 1.3, 4.25, -0.5, 1.3, 7.35, -0.5, 18);
  // glass reliquary around Camille
  // 不用 MeshPhysicalMaterial.transmission：那会触发整场景透射重绘，在核显上极慢；改用普通半透明高光材质。
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9ac1ca, roughness: 0.06, metalness: 0.25, transparent: true, opacity: 0.20, side: THREE.DoubleSide, depthWrite: false });
  const vx = -3.5, vz = -1.5;
  ctx.addCyl(1.15, 1.25, 0.36, w.mats.stoneLight, vx, 0.18, vz, { seg: 24 }); ctx.addCyl(1.18, 1.18, 0.1, w.mats.brass, vx, 0.42, vz, { seg: 24 });
  const vessel = ctx.addCyl(0.86, 0.86, 2.5, glassMat, vx, 1.72, vz, { seg: 28, castShadow: false, receiveShadow: false, open: true });
  ctx.addCyl(0.93, 0.93, 0.16, w.mats.brass, vx, 3.02, vz, { seg: 28 }); ctx.addCyl(0.7, 0.82, 0.38, w.mats.iron, vx, 3.26, vz, { seg: 20 });
  ctx.addCyl(0.6, 0.6, 0.04, new THREE.MeshStandardMaterial({ color: 0x1c5964, emissive: 0x286e79, emissiveIntensity: 1.4, roughness: 0.2, transparent: true, opacity: 0.5 }), vx, 0.68, vz, { seg: 24, castShadow: false });
  for (const sx of [-0.88, 0.88]) for (const sz of [-0.68, 0.68]) { ctx.addCyl(0.055, 0.055, 5.7, w.mats.brass, vx + sx, 2.86, vz + sz, { seg: 8 }); spherePost(ctx, vx + sx, 5.7, vz + sz, 0.12); }
  // tubes from vessel toward bell
  for (let i = 0; i < 3; i++) {
    const a = -0.22 + i * 0.22;
    ctx.addCyl(0.055, 0.055, 3.0, w.mats.blueGlow, vx + 1.5 + i * 0.15, 0.72 + i * 0.05, vz + 0.18 * i, { rot: [0, 0, Math.PI / 2], seg: 8, castShadow: false });
  }
  ctx.addCollider(vx - 1.25, vx + 1.25, vz - 1.25, vz + 1.25);
  ctx.addLight(vx, 2.2, vz, 0x78b8cd, 13, 8, { amp: 0.1, speed: 2.2 });
  // ring console for p_crypt_lock at [3,1.6]
  const cx = 3.1, cz = 1.6;
  ctx.addBox(0.95, 0.92, 0.75, w.makePbr('stone', [1, 1], { color: 0x787670 }), cx, 0.46, cz);
  ctx.addBox(1.12, 0.1, 0.9, w.mats.stoneLight, cx, 0.96, cz);
  for (let i = 0; i < 4; i++) {
    const r = 0.42 - i * 0.055;
    const tg = new THREE.TorusGeometry(r, 0.035, 8, 30); ctx.tempGeoms.push(tg);
    const tm = new THREE.Mesh(tg, i % 2 ? w.mats.gold : w.mats.brass); tm.position.set(cx, 1.34 + i * 0.04, cz - 0.13 + i * 0.075); ctx.group.add(tm);
  }
  ctx.addCyl(0.3, 0.38, 0.2, w.mats.brass, cx, 1.1, cz, { seg: 18 });
  const ringGlow = new THREE.PointLight(0x6cc5c0, 5, 4.5, 2); ringGlow.position.set(cx, 1.8, cz); ctx.group.add(ringGlow);
  ctx.addCollider(cx - 0.62, cx + 0.62, cz - 0.5, cz + 0.5);
  // cage near Pierre pos
  ctx.addModel('cage', -8.95, 0, 6.35, { scale: 0.9, rot: 0, collide: true, cw: 2.5, cd: 2.2 });
  // candelabras
  for (const [ax, az] of [[-6.2, -7.2], [6.2, -7.2], [-6.3, 8.0], [7.0, 7.5]]) {
    ctx.addModel('candelabra', ax, 0, az, { scale: 0.95, collide: true, cw: 0.8, cd: 0.8 });
    ctx.addFlame(ax - 0.3, 2.42, az, 0.55, '#ffbd72'); ctx.addFlame(ax + 0.3, 2.42, az, 0.55, '#ffbd72'); ctx.addFlame(ax, 2.62, az, 0.65, '#ffc47d');
  }
  // ring of small floor candles
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2 + 0.2, rr = 4.55 + 0.35 * Math.sin(i * 2.4);
    const x = Math.cos(a) * rr, z = 0.5 + Math.sin(a) * rr * 0.8;
    ctx.addCyl(0.055, 0.07, 0.25 + 0.035 * (i % 3), w.mats.wax, x, 0.13 + 0.02 * (i % 3), z, { seg: 8, castShadow: false });
    ctx.addFlame(x, 0.45 + 0.035 * (i % 3), z, 0.62, '#ffbd72');
  }
  ctx.addLight(0, 5.0, 0.2, 0xffb262, 46, 22, { shadow: true, amp: 0.16, speed: 3.4 });
  ctx.addLight(-6.2, 2.7, -7.0, 0xffb26c, 17, 9); ctx.addLight(6.2, 2.7, -7.0, 0xffb26c, 17, 9); ctx.addLight(-6.3, 2.7, 8.0, 0xffb26c, 15, 9);
  ctx.addLight(4.2, 2.4, 3.8, 0xb43d42, 10, 9, { amp: 0.2, speed: 2 });
  ctx.addLight(-8.5, 2.1, 5.9, 0xffc17a, 8, 7);
  // lift deco at [9.2,-9.6]
  ctx.addBox(2.0, 0.12, 1.7, w.makePbr('oldwood', [1, 1], { color: 0x8f7055 }), 9.2, 0.12, -9.4);
  ctx.addBox(2.15, 0.1, 0.1, w.mats.iron, 9.2, 1.0, -10.2); ctx.addBox(2.15, 0.1, 0.1, w.mats.iron, 9.2, 2.2, -10.2);
  for (const sx of [-1, 1]) { ctx.addCyl(0.055, 0.055, 3.8, w.mats.iron, 9.2 + sx * 1.0, 1.95, -10.2, { seg: 8 }); ctx.addCyl(0.055, 0.055, 4.0, w.mats.iron, 9.2 + sx * 1.0, 3.9, -10.2, { seg: 8 }); }
  ctx.addBox(2.25, 0.14, 0.14, w.mats.iron, 9.2, 2.15, -10.2);
  addChains(ctx, 9.2, 3.2, -10.2, 9.2, 7.1, -10.2, 22);
  ctx.addBox(2.2, 0.14, 0.14, w.mats.iron, 9.2, 5.9, -10.2); ctx.addBox(0.35, 0.65, 0.12, w.mats.gold, 9.2, 5.9, -10.1);
  addDoorDeco(ctx, 0, 10.74, Math.PI, { w: 1.8, h: 3.2, mat: w.mats.iron });
  ctx.addPortal({ id: 'to_cellar', x: 0, z: 10.15, to: 'cellar', spawn: [0, -8.9], label: '返回 · 地下酒窖', markerY: 1.9, radius: 2.7 });
  ctx.addPortal({ id: 'to_bell_tower', x: 9.2, z: -9.15, to: 'bell_tower', spawn: [0, 7.8], label: '乘升降梯 · 夜莺钟楼', detail: '铁梯与绞盘通向钟楼', markerY: 2.2, radius: 2.8 });
};

function spherePost(ctx, x, y, z, r) {
  const g = new THREE.SphereGeometry(r, 14, 10); ctx.tempGeoms.push(g); const m = new THREE.Mesh(g, ctx.world.mats.brass); m.position.set(x, y, z); ctx.group.add(m); return m;
}

BUILDERS.bell_tower = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [0, 8.0];
  addRoom(ctx, { floor: 'stonefloor', wall: 'stone', wallColor: 0x93918b, wallHeight: 11.2, floorTile: 3.0, ceilingColor: '#0a0c10', beams: 6, dust: true, dustCount: 90, wainscot: false, crown: false });
  ctx.addInteriorAmbient(0x1c2a3b, 0.26, 0.3);
  ctx.world.scene.fog = new THREE.FogExp2(0x070c13, 0.022);
  // great north window, faint dawn
  addWallWindow(ctx, 0, 6.0, -9.8, 5.8, 7.4, { kind: 'night', seed: 31, color: 0x9fbdd1, curtains: false });
  // rose window overlay
  const rg = new THREE.CircleGeometry(2.0, 40); ctx.tempGeoms.push(rg);
  const roseMat = new THREE.MeshBasicMaterial({ map: windowTexture('rose', 31), transparent: true, color: 0xe2d3b2, toneMapped: true, depthWrite: false });
  const rose = new THREE.Mesh(rg, roseMat); rose.position.set(0, 7.45, -9.74); ctx.group.add(rose);
  // the Nightingale Bell
  ctx.addModel('bell', 0, 4.55, -4.0, { scale: 1.28 });
  for (const sx of [-2.7, 2.7]) ctx.addCyl(0.07, 0.07, 8.4, w.mats.iron, sx, 6.8, -4.0, { seg: 8 });
  addChains(ctx, -2.55, 6.3, -4.0, -2.55, 11.0, -4.0, 28); addChains(ctx, 2.55, 6.3, -4.0, 2.55, 11.0, -4.0, 28);
  addChains(ctx, 0, 8.95, -4.0, 0, 11.1, -4.0, 14);
  // clockwork and weights
  ctx.addModel('clockwork', 6.2, 0, -1.5, { rot: -0.72, scale: 0.95, collide: true, cw: 4.2, cd: 1.4 });
  ctx.addModel('clockwork', -6.4, 0, 2.2, { rot: 1.15, scale: 0.85, collide: true, cw: 4.2, cd: 1.4 });
  // giant balance deco near [4,0.8] - the visible "puzzle" above the console
  const bx = 4.0, bz = 0.8;
  ctx.addBox(0.18, 3.8, 0.18, w.mats.darkwood, bx, 1.9, bz - 0.7);
  ctx.addBox(3.4, 0.14, 0.18, w.mats.brass, bx, 3.84, bz - 0.7);
  for (const sx of [-1.35, 1.35]) {
    addChains(ctx, bx + sx, 3.8, bz - 0.7, bx + sx - 0.35, 2.9, bz - 0.7, 7); addChains(ctx, bx + sx, 3.8, bz - 0.7, bx + sx + 0.35, 2.9, bz - 0.7, 7);
    ctx.addCyl(0.62, 0.45, 0.13, w.mats.brass, bx + sx, 2.84, bz - 0.7, { seg: 18 });
    ctx.addCyl(0.35, 0.5, 0.24, [w.mats.gold, w.mats.bronze][sx > 0 ? 1 : 0], bx + sx - 0.2, 3.05, bz - 0.7, { seg: 12 });
    ctx.addCyl(0.28, 0.38, 0.21, [w.mats.bronze, w.mats.gold][sx > 0 ? 1 : 0], bx + sx + 0.22, 3.03, bz - 0.7, { seg: 12 });
  }
  ctx.addCollider(bx - 2.0, bx + 2.0, bz - 1.05, bz - 0.25);
  // altar
  ctx.addModel('altar', 0, 0, -3.15, { scale: 1.06, collide: true, cw: 3.8, cd: 2.7 });
  addTable(ctx, 5.0, 5.1, { scale: 1.05 }); addTable(ctx, -4.0, -6.2, { scale: 1.0 });
  for (const [ax, az] of [[-5.6, 5.8], [6.0, 7.0]]) ctx.addModel('candelabra', ax, 0, az, { scale: 0.9, collide: true, cw: 0.8, cd: 0.8 });
  // bell ropes
  for (let i = 0; i < 3; i++) { ctx.addCyl(0.035, 0.035, 4.6, w.mats.rope, -4.8 + i * 0.22, 2.7, -1.1 - i * 0.12, { seg: 7, castShadow: false }); ctx.addCyl(0.08, 0.08, 0.35, w.mats.velvetRed, -4.8 + i * 0.22, 0.7, -1.1 - i * 0.12, { seg: 8 }); }
  // lift deco
  ctx.addBox(2.2, 0.13, 1.9, w.makePbr('oldwood', [1, 1], { color: 0x8e7054 }), -8.0, 0.12, 8.8);
  for (const sx of [-1, 1]) ctx.addCyl(0.055, 0.055, 3.6, w.mats.iron, -8.0 + sx, 1.9, 9.55, { seg: 8 });
  ctx.addBox(2.2, 0.1, 0.1, w.mats.iron, -8.0, 2.35, 9.55);
  addChains(ctx, -8.0, 3.3, 9.55, -8.0, 10.9, 9.55, 26);
  // broken beams, plaque stands
  ctx.addBox(0.32, 6.0, 0.34, w.makePbr('oldwood', [1, 3], { color: 0x7d6348 }), -9.4, 3.0, -6.5, { rot: [0, 0, -0.16] });
  ctx.addBox(0.32, 6.0, 0.34, w.makePbr('oldwood', [1, 3], { color: 0x7d6348 }), 9.4, 3.0, 2.0, { rot: [0, 0, 0.12] });
  // lights
  ctx.addLight(0, 6.5, -9.0, 0x9fc6e0, 30, 20, { amp: 0.04, speed: 2.0 });
  ctx.addLight(0, 3.1, -2.2, 0xffb567, 32, 15, { shadow: true, amp: 0.1 });
  ctx.addLight(-5.6, 2.6, 5.8, 0xffb26c, 16, 9); ctx.addLight(6.0, 2.6, 7.0, 0xffb26c, 16, 9);
  ctx.addLight(5.4, 2.3, -1.0, 0xffb168, 12, 9);
  addGlowCluster(ctx, [[-4.9, 3.8, 3.0], [4.9, 3.8, 3.0], [-5.6, 2.5, 5.8], [6.0, 2.5, 7.0], [5.8, 2.0, -1.0], [-6.2, 2.0, 2.2]], 0.7, '#ffc47c');
  addDoorDeco(ctx, 0, 9.76, Math.PI, { w: 1.55, mat: w.mats.iron });
  addDoorDeco(ctx, -8.0, 9.76, Math.PI, { w: 1.3, mat: w.mats.iron, chains: true });
  ctx.addPortal({ id: 'to_landing', x: 0, z: 9.2, to: 'landing', spawn: [9.4, -2.8], label: '沿铁梯下到 · 二层长廊', markerY: 1.8, radius: 2.7 });
  ctx.addPortal({ id: 'to_crypt', x: -8.0, z: 9.15, to: 'crypt', spawn: [8.5, -8.1], label: '乘升降梯回到 · 密仪厅', markerY: 1.8, radius: 2.7 });
};

BUILDERS.church = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [0, 12.2];
  addRoom(ctx, { floor: 'stonefloor', wall: 'stone', wallColor: 0x999389, wallHeight: 9.0, floorTile: 3.0, ceilingColor: '#0b0c10', beams: 6, dustCount: 95, wainscot: false, crown: false });
  ctx.addInteriorAmbient(0x1b273a, 0.26, 0.3);
  ctx.world.scene.fog = new THREE.FogExp2(0x070b12, 0.021);
  // central aisle rug
  addRug(ctx, 0, 2.8, 2.7, 19.2, 'red');
  // pews 3 rows each side, facing north (altar)
  for (const sx of [-4.15, 4.15]) for (const pz of [5.3, 2.0, -1.3]) {
    ctx.addModel('pew', sx, 0, pz, { rot: Math.PI, scale: 1.04, collide: true, cw: 2.95, cd: 1.15 });
  }
  ctx.addModel('altar', 0, 0, -9.55, { scale: 1.08, collide: true, cw: 3.8, cd: 2.8 });
  ctx.addModel('confessional', -8.5, 0, -8.1, { scale: 1.0, rot: 0.08, collide: true, cw: 2.75, cd: 1.75 });
  ctx.addModel('candelabra', 7.0, 0, -7.5, { scale: 1.05, collide: true, cw: 0.9, cd: 0.9 });
  ctx.addModel('candelabra', -6.0, 0, -5.3, { scale: 0.9, collide: true, cw: 0.8, cd: 0.8 });
  // font
  ctx.addCyl(0.68, 0.45, 0.95, w.makePbr('stone', [1, 1], { color: 0x8d8a83 }), 6.7, 0.48, 9.0, { seg: 8 });
  ctx.addCyl(0.8, 0.8, 0.16, w.mats.stoneLight, 6.7, 1.02, 9.0, { seg: 8 }); ctx.addCyl(0.58, 0.58, 0.04, w.mats.water, 6.7, 1.11, 9.0, { seg: 20, castShadow: false });
  ctx.addCollider(5.9, 7.5, 8.2, 9.8);
  addTable(ctx, 5.0, -6.6, { scale: 1.1 }); addTable(ctx, -5.0, -2.6, { scale: 0.95 }); addTable(ctx, 6.2, 6.5, { scale: 1.0 }); addTable(ctx, -6.0, 6.2, { scale: 0.95 });
  // stained glass side windows & rose window
  for (const [i, z] of [[-6.2, 0], [-1.6, 1], [3.0, 2], [7.6, 3]].entries()) {
    addWallWindow(ctx, -11.82, 4.85, z[0], 1.9, 4.3, { rotY: Math.PI / 2, kind: 'stained', seed: 40 + z[1], curtains: false, color: 0xffffff });
    addWallWindow(ctx, 11.82, 4.85, z[0], 1.9, 4.3, { rotY: -Math.PI / 2, kind: 'stained', seed: 50 + z[1], curtains: false, color: 0xffffff });
  }
  addWallWindow(ctx, 0, 6.35, -14.8, 3.9, 5.0, { kind: 'stained', seed: 61, curtains: false, color: 0xffffff });
  const rg = new THREE.CircleGeometry(2.15, 44); ctx.tempGeoms.push(rg);
  const rose = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: windowTexture('rose', 61), transparent: true, color: 0xf0dfbe, toneMapped: true, depthWrite: false })); rose.position.set(0, 7.75, -14.7); ctx.group.add(rose);
  // hanging sanctuary lamp
  for (let i = 0; i < 3; i++) { const cx = -6 + i * 6; ctx.addCyl(0.03, 0.03, 2.2, w.mats.iron, cx, 7.9, 3.5); ctx.addCyl(0.16, 0.22, 0.38, w.mats.warmDim, cx, 6.7, 3.5, { seg: 12 }); ctx.addFlame(cx, 6.96, 3.5, 0.7, '#ffc27c'); }
  // big south door and east tunnel door
  addDoorDeco(ctx, 0, 14.75, Math.PI, { w: 2.3, h: 4.0 });
  addDoorDeco(ctx, 11.76, 4.0, -Math.PI / 2, { w: 1.4, h: 2.8, mat: w.mats.iron, chains: true });
  // lights
  ctx.addLight(0, 4.4, -8.0, 0xffb367, 42, 20, { shadow: true, amp: 0.1, speed: 3.5 });
  ctx.addLight(-8.5, 2.9, 1.0, 0x6d8fb7, 20, 14, { amp: 0.08 });
  ctx.addLight(8.3, 3.2, 2.0, 0xa16f65, 17, 14, { amp: 0.08 });
  ctx.addLight(0, 6.0, -11.6, 0x7da4c9, 22, 16, { amp: 0.04, speed: 2 });
  ctx.addLight(0, 3.2, 10.4, 0xffb56e, 13, 11);
  addGlowCluster(ctx, [[-1.2, 2.5, -8.4], [1.2, 2.5, -8.4], [0, 3.55, -9.5], [-6.0, 2.0, 5.3]], 0.75, '#ffc47c');
  ctx.addPortal({ id: 'to_square', x: 0, z: 14.2, to: 'village_square', spawn: [-8.8, -15.8], label: '推开教堂大门 · 圣奥班广场', markerY: 2.1, radius: 3.0 });
  ctx.addPortal({ id: 'to_tunnel', x: 11.1, z: 4.0, to: 'tunnel', spawn: [9.4, 0], label: '推开祭衣间暗门 · 告解密道', detail: '门上嵌着凯撒密盘', requiresFlags: ['church_cipher_solved'], lockedText: '密道东端的铁门被凯撒密盘锁住', markerY: 1.8, radius: 2.8 });
};

BUILDERS.clock_shop = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [0, 6.0];
  addRoom(ctx, { floor: 'oldwood', wall: 'plaster', wallColor: 0xa3a6a0, wallHeight: 3.9, floorTile: 2.4, ceilingColor: '#16130f', beams: 4, dustCount: 70 });
  ctx.addInteriorAmbient(0x252d3b, 0.24, 0.32);
  addRug(ctx, 0, 1.8, 4.0, 5.2, 'plain');
  // wall clocks — the three stopping clocks are a clue (7:15, 2:40, 9:05)
  addWallClock(ctx, -5.4, 2.65, -7.8, 7, 15, 0.5, 0, '#d9bd7d');
  addWallClock(ctx, 0.0, 2.65, -7.8, 2, 40, 0.58, 0, '#e5c57e');
  addWallClock(ctx, 5.4, 2.65, -7.8, 9, 5, 0.46, 0, '#d6b878');
  addWallClock(ctx, -8.8, 2.6, -2.5, 4, 20, 0.36, Math.PI / 2, '#cfb276');
  addWallClock(ctx, 8.8, 2.65, -1.8, 10, 10, 0.36, -Math.PI / 2, '#d8ba79');
  addWallClock(ctx, 4.2, 3.05, -7.8, 11, 5, 0.25, 0, '#c9aa6d');
  addWallClock(ctx, -2.3, 3.05, -7.8, 1, 30, 0.25, 0, '#c9aa6d');
  addWallClock(ctx, 8.8, 2.5, 3.4, 6, 0, 0.33, -Math.PI / 2, '#d2b478');
  // shelves / workbench
  ctx.addBox(2.7, 0.13, 1.05, w.makePbr('oldwood', [2, 1], { color: 0xb08d68 }), -3.2, 0.94, 1.25);
  for (const sx of [-1.25, 1.25]) for (const sz of [-0.38, 0.38]) ctx.addBox(0.15, 0.92, 0.15, w.mats.darkwood, -3.2 + sx, 0.46, 1.25 + sz);
  ctx.addCollider(-4.65, -1.75, 0.65, 1.85);
  // desk counter at south-east
  ctx.addModel('desk', 3.0, 0, 5.25, { rot: Math.PI, scale: 1.0, collide: true, cw: 2.7, cd: 1.4 });
  ctx.addModel('chair', 3.0, 0, 3.9, { rot: 0.15, collide: true, cw: 0.65, cd: 0.65 });
  ctx.addModel('bookcase', -6.4, 0, -7.5, { scale: 0.9, collide: true, cw: 3.4, cd: 0.8 });
  addTable(ctx, 6.4, 4.6, { scale: 0.85 });
  // wall safe for p_safe [6,-6.1]
  const sx0 = 6.0, sz0 = -7.55;
  ctx.addBox(1.3, 1.1, 0.42, w.makePbr('stone', [1, 1], { color: 0x6c6b69 }), sx0, 1.62, sz0);
  ctx.addBox(0.95, 0.78, 0.07, w.plain('safe_door', '#262a2e', 0.8, 0.35), sx0, 1.62, sz0 + 0.24);
  ctx.addCyl(0.24, 0.24, 0.06, w.mats.brass, sx0, 1.65, sz0 + 0.3, { rot: [Math.PI / 2, 0, 0], seg: 24 });
  ctx.addCyl(0.18, 0.18, 0.07, w.mats.iron, sx0, 1.65, sz0 + 0.34, { rot: [Math.PI / 2, 0, 0], seg: 20 });
  ctx.addBox(0.05, 0.3, 0.045, w.mats.gold, sx0, 1.65, sz0 + 0.4); ctx.addBox(0.3, 0.04, 0.045, w.mats.gold, sx0, 1.65, sz0 + 0.4);
  // workbench clutter: gears, springs, clock under repair
  for (let i = 0; i < 6; i++) ctx.addCyl(0.12 + 0.04 * (i % 3), 0.12 + 0.04 * (i % 3), 0.045, i % 2 ? w.mats.brass : w.mats.gold, -4.0 + i * 0.28, 1.03, 1.05 + 0.25 * (i % 2), { seg: 14 });
  for (let i = 0; i < 3; i++) ctx.addCyl(0.17, 0.18, 0.35, w.mats.darkwood, -2.2 + i * 0.45, 1.17, 1.35, { seg: 8 });
  ctx.addModel('clockwork', 7.2, 0, -3.3, { rot: -0.95, scale: 0.55, collide: true, cw: 2.7, cd: 1.1 });
  ctx.addModel('candelabra', 1.4, 0.95, 5.1, { scale: 0.42 });
  addWallWindow(ctx, 8.82, 2.3, 3.9, 1.5, 2.5, { rotY: -Math.PI / 2, kind: 'night', seed: 71, color: 0x8aaac3 });
  addDoorDeco(ctx, 0, 7.76, Math.PI, { w: 1.4 });
  ctx.addLight(3.0, 2.4, 4.4, 0xffb669, 23, 11, { shadow: true, amp: 0.09 });
  ctx.addLight(-3.2, 2.2, 1.4, 0xffb56e, 16, 9); ctx.addLight(6.0, 2.5, -5.8, 0x7ea6c2, 10, 8, { amp: 0.08 });
  ctx.addLight(8.6, 2.2, 3.8, 0x8aaac5, 8, 8, { amp: 0.04, speed: 2 });
  addGlowCluster(ctx, [[1.0, 1.75, 5.1], [-3.8, 1.6, 1.2], [3.6, 1.75, 5.1], [6.0, 2.9, -7.2], [-5.4, 3.25, -7.6], [0, 3.33, -7.6], [5.4, 3.2, -7.6]], 0.45, '#ffc27c');
  ctx.addPortal({ id: 'to_square', x: 0, z: 7.15, to: 'village_square', spawn: [10.5, -15.9], label: '推开店门 · 圣奥班广场', markerY: 1.8, radius: 2.7 });
};

BUILDERS.barge = (ctx) => {
  const w = ctx.world; const { W, D } = ctx; ctx.defaultSpawn = [0, 3.2];
  // low wooden cabin: no normal wall function? use addRoom with oldwood walls, low ceiling
  addRoom(ctx, { floor: 'oldwood', wall: 'oldwood', wallColor: 0x8e6e52, wallHeight: 3.0, floorTile: 2.2, ceilingColor: '#0b0a09', beams: 6, dustCount: 45, wainscot: false, crown: false, wallTile: 2.2 });
  ctx.addInteriorAmbient(0x2b2421, 0.24, 0.3);
  ctx.world.scene.fog = new THREE.FogExp2(0x070807, 0.03);
  ctx.addRug = null;
  const rugMat = new THREE.MeshStandardMaterial({ map: rugTexture('plain'), roughness: 0.95, color: 0x7b5440 });
  ctx.addPlane(3.0, 3.8, rugMat, -1.0, 0.018, 0, { face: 'up' });
  // round portholes on side walls
  for (const [px, pz, ry, col] of [[-8.82, -2.0, Math.PI / 2, '#c7914d'], [-8.82, 2.0, Math.PI / 2, '#c7914d'], [8.82, -2.3, -Math.PI / 2, '#83a9be'], [8.82, 2.0, -Math.PI / 2, '#c7914d']]) {
    ctx.addCyl(0.48, 0.48, 0.08, w.mats.brass, px, 1.72, pz, { rot: [Math.PI / 2, 0, ry], seg: 24 });
    ctx.addCyl(0.36, 0.36, 0.09, w.plain('porthole_' + col, col, 0.1, 0.4), px + (ry > 0 ? 0.04 : -0.04), 1.72, pz, { rot: [Math.PI / 2, 0, ry], seg: 24, castShadow: false });
  }
  // table for barge_manifest
  ctx.addBox(1.9, 0.11, 0.95, w.makePbr('oldwood', [2, 1], { color: 0xa17d5c }), 1.35, 0.88, 2.2);
  for (const sx of [-0.78, 0.78]) for (const sz of [-0.33, 0.33]) ctx.addBox(0.12, 0.88, 0.12, w.mats.darkwood, 1.35 + sx, 0.44, 2.2 + sz);
  ctx.addCollider(0.35, 2.35, 1.62, 2.78);
  // crates near p_crate [4.5,-1.8]
  ctx.addBox(1.25, 1.05, 1.05, w.makePbr('oldwood', [1, 1], { color: 0x8c6b4d }), 5.6, 0.53, -2.3, { rot: [0, 0.12, 0] });
  ctx.addBox(0.85, 0.72, 0.82, w.mats.darkwood, 5.7, 1.45, -2.25, { rot: [0, -0.15, 0] });
  ctx.addBox(1.2, 0.06, 0.12, w.mats.iron, 5.6, 0.62, -2.3, { rot: [0, 0.12, 0] });
  ctx.addCollider(4.95, 6.35, -2.95, -1.65);
  ctx.addBox(0.82, 0.72, 0.74, w.makePbr('oldwood', [1, 1], { color: 0x917050 }), 3.9, 0.38, -0.3, { rot: [0, 0.22, 0] });
  addTable(ctx, 5.6, 2.55, { scale: 0.92 }); addTable(ctx, -4.3, 1.9, { scale: 0.95 });
  ctx.addModel('barrel', -6.8, 0, -2.3, { scale: 0.9, collide: true }); ctx.addModel('barrel', -5.7, 0, -2.8, { scale: 0.85, collide: true });
  // red lanterns & lights
  for (const [lx, ly, lz] of [[-2.6, 2.3, -1.9], [3.2, 2.32, 2.0], [0.4, 2.35, -3.5], [-6.6, 2.2, 2.5]]) {
    ctx.addCyl(0.02, 0.02, 0.7, w.mats.iron, lx, ly + 0.35, lz, { seg: 6, castShadow: false });
    ctx.addCyl(0.15, 0.19, 0.38, w.mats.redGlow, lx, ly, lz, { seg: 10, castShadow: false });
    ctx.addCyl(0.21, 0.21, 0.045, w.mats.iron, lx, ly - 0.21, lz, { seg: 10, castShadow: false });
    ctx.addFlame(lx, ly + 0.08, lz, 0.55, '#ff7760');
  }
  ctx.addLight(3.2, 2.1, 1.8, 0xffa45a, 21, 10, { shadow: true, amp: 0.1 });
  ctx.addLight(-3.2, 2.0, -0.5, 0xb4423e, 12, 8, { amp: 0.14 });
  ctx.addLight(1.3, 1.85, 2.2, 0xffb36b, 10, 7);
  addDoorDeco(ctx, 0, 4.76, Math.PI, { w: 1.25, h: 2.55, mat: w.mats.iron });
  ctx.addPortal({ id: 'to_street', x: 0, z: 4.2, to: 'village_street', spawn: [5.0, 5.5], label: '踏上码头 · 磨坊街', markerY: 1.8, radius: 2.6 });
};

export function buildZoneLayout(world, zoneId) {
  const ctx = world.createLayoutContext(zoneId);
  ctx.animated = [];
  const fn = BUILDERS[zoneId];
  if (fn) fn(ctx);
  if (!ctx.portals.length) ctx.portals = [];
  return {
    colliders: ctx.colliders,
    portals: ctx.portals,
    occluders: ctx.occluders,
    tempGeoms: ctx.tempGeoms,
    animated: ctx.animated,
    defaultSpawn: ctx.defaultSpawn,
    wallMeshes: ctx.wallMeshes || null,
    wallSideObjects: ctx.wallSideObjects || [],
    rootGroup: ctx.group,
  };
}
