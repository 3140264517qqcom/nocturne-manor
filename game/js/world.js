// 3D 世界核心：渲染管线、材质库、区域上下文、角色动画、光照、雨雾、互动物与镜头。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  ZONES, ROLE_ORDER, ROLES, FACTIONS, DOCUMENTS, PUZZLES, NPCS, STANCE_LABEL, gameClock,
} from '../../shared/content.js';
import { npcPresence, zoneAccess, checkEchoes, BASEMENT_ZONES } from '../../shared/engine.js';
import { buildZoneLayout } from './zone-layouts.js';
import { audio } from './audio.js';
import { zoneFade, jumpscare } from './fx.js';

const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CAM_PRESETS = {
  bell_tower: { pitch: 0.075, dist: 5.8 }, crypt: { pitch: 0.10, dist: 5.7 }, church: { pitch: 0.20, dist: 5.4 },
  hall: { pitch: 0.24, dist: 5.0 }, village_square: { pitch: 0.27, dist: 5.5 }, garden: { pitch: 0.27, dist: 5.2 },
  village_street: { pitch: 0.27, dist: 5.2 },
};

// 画质档案：所有优化都只改变“怎么画”，不改变规则、交互、门禁或内容。
// auto：按显卡档位选择 balanced / low，并启用逐帧自适应分辨率；high：完整观感，动态阴影 + 泛光 + 更多灯；smooth：最高帧率优先。
const QUALITY_PROFILES = {
  ultra: { key: 'ultra', name: '精细', maxDPR: 1.5, startScale: 1.0, minScale: 0.78, maxScale: 1.1, lights: 5, composer: true, bloom: true, bloomScale: 0.5, shadows: true, dynamicShadows: true, sunShadow: 2048, pointShadows: 2, pointShadowSize: 1024, dust: true },
  balanced: { key: 'balanced', name: '自动', maxDPR: 1.25, startScale: 0.9, minScale: 0.62, maxScale: 1.0, lights: 4, composer: true, bloom: true, bloomScale: 0.5, shadows: true, dynamicShadows: false, sunShadow: 1024, pointShadows: 1, pointShadowSize: 512, dust: true },
  low: { key: 'low', name: '流畅', maxDPR: 1.0, startScale: 0.72, minScale: 0.46, maxScale: 0.88, lights: 2, composer: true, bloom: false, bloomScale: 0.5, shadows: false, dynamicShadows: false, sunShadow: 512, pointShadows: 0, pointShadowSize: 512, dust: true },
};
const QUALITY_MODES = ['auto', 'high', 'smooth'];
const QUALITY_MODE_LABEL = { auto: '自动', high: '精细', smooth: '流畅' };
const QUALITY_MODE_SMALL = { auto: 'AUTO', high: 'HIGH', smooth: 'SMOOTH' };

const ASSET = '/game/assets/';
const MODEL_NAMES = [
  'manor_exterior', 'church', 'clock_shop', 'house_a', 'house_b', 'house_c', 'house_d', 'carriage', 'fountain', 'dead_tree', 'street_lamp', 'gate_arch', 'well', 'glasshouse', 'barge',
  'grandfather_clock', 'dining_table', 'chair', 'sofa', 'fireplace', 'bookcase', 'desk', 'candelabra', 'chandelier', 'canopy_bed', 'piano', 'side_table', 'mirror_stand',
  'bell', 'clockwork', 'wine_rack', 'barrel', 'morgue_slab', 'coffin', 'altar', 'pew', 'confessional', 'cage', 'alchemy_set',
  'char_eleonore', 'char_julien', 'char_seraphine', 'char_isaac', 'char_mathilde', 'char_priest', 'char_doctor', 'char_rose', 'char_pierre', 'char_camille', 'char_mercier', 'char_violette', 'char_warden',
];
const PBR_ASSETS = ['parquet', 'marble', 'oldwood', 'darkwood', 'wallpaper', 'stone', 'brick', 'cobble', 'slate', 'velvet', 'plaster', 'stonefloor', 'mossstone', 'brownbrick'];
const GALLERY_ART = {
  celeste: 'assets/images/art/gallery_celeste.jpg',
  isabelle: 'assets/images/art/gallery_isabelle.jpg',
  henri: 'assets/images/art/gallery_henri.jpg',
  annette: 'assets/images/art/gallery_annette.jpg',
  adrien: 'assets/images/art/gallery_adrien.jpg',
};

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, time: { value: 0 }, resolution: { value: new THREE.Vector2(1, 1) },
    vignette: { value: 0.36 }, grain: { value: 0.045 }, redPulse: { value: 0.0 }, saturation: { value: 1.0 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time; uniform vec2 resolution; uniform float vignette; uniform float grain; uniform float redPulse; uniform float saturation;
    varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
    void main(){
      vec2 uv = vUv; vec2 c = uv - 0.5; float d = length(c);
      vec2 ca = c * (0.0011 + redPulse * 0.0035);
      vec3 col;
      col.r = texture2D(tDiffuse, uv + ca).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - ca).b;
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, saturation);
      col = (col - 0.5) * 1.045 + 0.5;
      float v = smoothstep(0.78, 0.22, d) * 0.55 + 0.45;
      col *= mix(1.0, v, vignette);
      float n = hash(uv * resolution + vec2(fract(time * 13.7), fract(time * 7.3))) - 0.5;
      col += n * grain;
      col = mix(col, col * vec3(1.1, 0.72, 0.66) + vec3(0.02, 0.0, 0.0), redPulse);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`,
};

function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
function disposeGroupChildren(group, disposables = []) {
  for (const g of disposables) { try { g.dispose(); } catch {} }
  while (group.children.length) group.remove(group.children[0]);
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

export class World {
  constructor(canvas, net) {
    this.canvas = canvas;
    this.net = net;
    this.lite = new URLSearchParams(location.search).get('lite') === '1';
    this.ready = false;
    this.time = 0;
    this.models = {};
    this.tex = {};
    this.art = {};
    this.pbrCache = {};
    this.plainCache = {};
    this.uMats = {};
    this.stateRef = null;
    this.localRole = null;
    this.currentZone = null;
    this.zoneGroup = null;
    this.zoneData = null;
    this.layout = null;
    this.colliders = [];
    this.portals = [];
    this.occluders = [];
    this.interactables = [];
    this.currentInteract = null;
    this.local = { zone: null, x: 0, z: 0, yaw: Math.PI };
    this.camYaw = 0; this.camPitch = 0.30; this.camDist = 5.0;
    this.keys = new Set();
    this.blocked = false;
    this.moving = false;
    this.moveTime = 0;
    this.netMoveTimer = 0;
    this.coopCheckTimer = 0;
    this.npcSyncTimer = 0;
    this.lastDynamicKey = '';
    this.lastNpcKey = '';
    this.dynamicGroup = null;
    this.dynamicDisposables = [];
    this.markers = [];
    this.flames = [];
    this.flickerLights = [];
    this.domLabels = [];
    this.npcMeshes = {};
    this.remoteChars = {};
    this.remoteLabels = {};
    this.wardenMesh = null;
    this.wardenLight = null;
    this.localChar = null;
    this.rain = null;
    this.dust = null;
    this.skyDirLight = null;
    this.nextLightning = 8;
    this.flash = 0;
    this.onZoneChange = null;
    this.dragging = false;
    this.lastPointer = [0, 0];
    this.raycaster = new THREE.Raycaster();
    this.tmpVector = new THREE.Vector3();
    // 画质 / 自适应分辨率状态
    try { this.qualityMode = localStorage.getItem('nocturne_quality') || 'auto'; } catch { this.qualityMode = 'auto'; }
    if (!QUALITY_MODES.includes(this.qualityMode)) this.qualityMode = 'auto';
    this.gpuName = 'unknown';
    this.autoTier = 'low';
    this.profileKey = 'low';
    this.profile = QUALITY_PROFILES.low;
    this.renderScale = this.profile.startScale;
    this._lastProfileKey = null;
    this._frameEma = 16.7; this._perfSlow = 0; this._perfFast = 0; this._perfCooldown = 0;
    this._zoneAllPointLights = [];
    this._zoneShadowOriginals = new Map();
    this._zoneHemi = null; this._zoneAmbient = null; this._zoneSun = null;
    this._baseHemi = 1; this._baseAmb = 0; this._baseSun = 1;
    this.onQualityChange = null;
    this._mergeStats = { before: 0, after: 0, merged: 0 };
    this._initRenderer();
    this._initEvents();
  }

  // ───────────── 画质档位与自适应分辨率 ─────────────
  _detectGpu() {
    try {
      const gl = this.renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      this.gpuName = String((ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) || 'unknown');
      this.autoTier = /NVIDIA|GeForce|RTX|Radeon|Radeon Pro|Apple M\d|Apple GPU/i.test(this.gpuName) ? 'balanced' : 'low';
    } catch { this.autoTier = 'low'; this.gpuName = 'unknown'; }
  }

  _resolveProfile(forceScale = true) {
    let key;
    if (this.lite) key = 'low';
    else if (this.qualityMode === 'high') key = 'ultra';
    else if (this.qualityMode === 'smooth') key = 'low';
    else key = this.autoTier;
    const base = QUALITY_PROFILES[key];
    this.profileKey = key;
    this.profile = this.lite ? { ...base, key: 'lite', name: '兼容', composer: false, bloom: false, shadows: false, dynamicShadows: false, lights: 2, dust: false, minScale: 0.5, startScale: 1, maxScale: 1 } : { ...base };
    if (this._lastProfileKey !== key || forceScale) this.renderScale = this.profile.startScale;
    this._lastProfileKey = key;
  }

  _pixelRatio() {
    if (this.lite) return 1;
    const dpr = Math.min(window.devicePixelRatio || 1, this.profile.maxDPR || 1.25);
    return Math.max(0.4, Math.min(2.2, dpr * this.renderScale));
  }

  _sizePostPasses() {
    if (!this.composer || !this.bloomPass) return;
    const pr = this.renderer.getPixelRatio();
    const sc = this.profile.bloomScale || 0.5;
    const w = this.w || window.innerWidth, h = this.h || window.innerHeight;
    this.bloomPass.setSize(Math.max(64, Math.round(w * pr * sc)), Math.max(64, Math.round(h * pr * sc)));
  }

  _applyPostState() {
    if (!this.bloomPass) return;
    this.bloomPass.enabled = !!this.profile.bloom;
    this.bloomPass.strength = this.profileKey === 'ultra' ? 0.46 : 0.42;
  }

  _applyRenderScale(force = false) {
    if (!this.renderer) return;
    const pr = this._pixelRatio(); const old = this.renderer.getPixelRatio();
    if (!force && Math.abs(pr - old) < 0.004) { this._applyPostState(); return; }
    const w = this.w || window.innerWidth, h = this.h || window.innerHeight;
    this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false);
    if (this.composer) { this.composer.setPixelRatio(pr); this.composer.setSize(w, h); }
    this._sizePostPasses(); this._applyPostState();
    this.renderer.shadowMap.needsUpdate = true;
  }

  _markMaterialsDirty() {
    if (!this.scene) return;
    const seen = new Set();
    this.scene.traverse((o) => {
      if (!o.material) return;
      for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
        if (m && !seen.has(m)) { seen.add(m); m.needsUpdate = true; }
      }
    });
  }

  _applyQualityState(rebuildLights = true) {
    if (!this.renderer) return;
    this.renderer.shadowMap.enabled = !!this.profile.shadows && !this.lite;
    this.renderer.shadowMap.autoUpdate = !!this.profile.dynamicShadows && !this.lite;
    this._applyRenderScale(true);
    this._applyPostState();
    if (rebuildLights) this._applyLightBudget();
    this._applyShadowQuality();
    this.renderer.shadowMap.needsUpdate = true;
    this._markMaterialsDirty();
    if (this.onQualityChange) this.onQualityChange(this.getQualityInfo());
  }

  getQualityInfo() {
    return {
      mode: this.qualityMode, modeLabel: QUALITY_MODE_LABEL[this.qualityMode], profile: this.profileKey, profileName: this.profile.name,
      renderScale: +this.renderScale.toFixed(2), pixelRatio: +this._pixelRatio().toFixed(2), gpu: this.gpuName, tier: this.autoTier,
      fpsEma: +(1000 / Math.max(1, this._frameEma)).toFixed(1),
    };
  }

  setQualityMode(mode) {
    if (!QUALITY_MODES.includes(mode)) return this.qualityMode;
    this.qualityMode = mode;
    try { localStorage.setItem('nocturne_quality', mode); } catch {}
    this._frameEma = 16.7; this._perfSlow = 0; this._perfFast = 0; this._perfCooldown = 1.4;
    this._resolveProfile(true);
    this._applyQualityState(true);
    return mode;
  }

  cycleQualityMode() {
    return this.setQualityMode(QUALITY_MODES[(QUALITY_MODES.indexOf(this.qualityMode) + 1) % QUALITY_MODES.length]);
  }

  // 主循环每帧调用：仅在“自动”模式下根据真实帧时间微调内部分辨率，不改动任何游戏规则。
  reportFrameTime(rawDt) {
    if (!this.ready || this.lite || this.qualityMode !== 'auto' || !this.currentZone) return;
    if (!(rawDt > 0) || rawDt > 0.3) return;
    this._frameEma = this._frameEma * 0.94 + rawDt * 1000 * 0.06;
    this._perfCooldown = Math.max(0, this._perfCooldown - rawDt);
    if (this._frameEma > 18.0) { this._perfSlow += rawDt; this._perfFast = 0; }
    else if (this._frameEma < 14.2) { this._perfFast += rawDt; this._perfSlow = Math.max(0, this._perfSlow - rawDt * 0.5); }
    else { this._perfSlow = Math.max(0, this._perfSlow - rawDt * 0.6); this._perfFast = Math.max(0, this._perfFast - rawDt * 0.6); }
    if (this._perfCooldown > 0) return;
    if (this._perfSlow > 2.0) {
      this._perfSlow = 0; this._perfCooldown = 2.5;
      const next = Math.max(this.profile.minScale, this.renderScale - 0.12);
      if (next < this.renderScale - 0.01) {
        this.renderScale = next; this._applyRenderScale();
        if (this.onQualityChange) this.onQualityChange(this.getQualityInfo());
      } else if (this.profileKey === 'balanced') {
        // 独显自动档降低到最低分辨率仍不足：自动再退一档到“流畅”
        this.autoTier = 'low'; this._resolveProfile(true); this._applyQualityState(true);
      }
    } else if (this._perfFast > 5.0) {
      this._perfFast = 0; this._perfCooldown = 4.0;
      const next = Math.min(this.profile.maxScale, this.renderScale + 0.08);
      if (next > this.renderScale + 0.01) {
        this.renderScale = next; this._applyRenderScale();
        if (this.onQualityChange) this.onQualityChange(this.getQualityInfo());
      }
    }
  }

  // ───────────── 灯光预算（把昂贵的逐像素点光换成廉价的半球/环境补光） ─────────────
  _collectZoneLights() {
    this._zoneAllPointLights = (this.flickerLights || []).map((f) => f.light);
    this._zoneShadowOriginals = new Map(this._zoneAllPointLights.map((l) => [l, !!l.castShadow]));
    this._sunWantShadow = this.skyDirLight ? !!this.skyDirLight.castShadow : false;
  }

  _applyAmbientCompensation(trimmed) {
    if (this._zoneHemi) this._zoneHemi.intensity = this._baseHemi * (1 + Math.min(0.56, trimmed * 0.07));
    if (this._zoneAmbient) this._zoneAmbient.intensity = this._baseAmb * (1 + Math.min(0.72, trimmed * 0.10));
    if (this.skyDirLight) this.skyDirLight.intensity = this._baseSun * (1 + Math.min(0.24, trimmed * 0.022));
  }

  _applyLightBudget() {
    const all = this._zoneAllPointLights || [];
    this._applyAmbientCompensation(0);
    if (!all.length) return;
    const budget = this.lite ? 2 : (this.profile.lights || 3);
    const ranked = all.map((l, i) => ({
      l, i, score: (l.intensity || 1) * Math.min(l.distance || 10, 16) * (this._zoneShadowOriginals.get(l) ? 1.25 : 1) + (i === 0 ? 0.01 : 0),
    })).sort((a, b) => b.score - a.score);
    const keep = new Set(ranked.slice(0, budget).map((x) => x.l));
    for (const l of all) l.visible = keep.has(l);
    this._applyAmbientCompensation(Math.max(0, all.length - keep.size));
  }

  _applyShadowQuality() {
    if (!this.renderer) return;
    const p = this.profile;
    const shadows = !!p.shadows && !this.lite;
    this.renderer.shadowMap.enabled = shadows;
    this.renderer.shadowMap.autoUpdate = shadows && !!p.dynamicShadows;
    const all = this._zoneAllPointLights || [];
    if (!shadows) {
      for (const l of all) l.castShadow = false;
      if (this.skyDirLight) this.skyDirLight.castShadow = false;
      return;
    }
    if (this.skyDirLight) {
      const sun = this.skyDirLight;
      sun.castShadow = this._sunWantShadow !== false;
      const size = p.sunShadow || 1024;
      if (sun.shadow.mapSize.x !== size) {
        sun.shadow.mapSize.set(size, size);
        if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      }
    }
    // 室外由月光方向光负责日照阴影；室内最多 1–2 盏点光提供局部投影。
    let left = this.skyDirLight ? 0 : (p.pointShadows || 0);
    const candidates = all.filter((l) => l.visible && this._zoneShadowOriginals.get(l)).sort((a, b) => (b.intensity || 0) - (a.intensity || 0));
    for (const l of all) {
      if (left > 0 && candidates.includes(l)) {
        l.castShadow = true; left--;
        const size = p.pointShadowSize || 512;
        if (l.shadow.mapSize.x !== size) {
          l.shadow.mapSize.set(size, size);
          if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; }
        }
      } else l.castShadow = false;
    }
  }

  // ───────────── 静态几何批处理（按材质 + 顶点布局分组，烘焙世界变换后合并） ─────────────
  _mergeScope(scope, skip, tempGeoms) {
    if (!scope) return 0;
    scope.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(scope.matrixWorld).invert();
    const buckets = new Map();
    scope.traverse((o) => {
      if (o === scope || !o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.isBatchedMesh) return;
      if (skip.has(o)) return;
      let a = o.parent; while (a && a !== scope) { if (skip.has(a)) return; a = a.parent; }
      if (o.userData && o.userData.noMerge) return;
      const geom = o.geometry; const mat = o.material;
      if (!geom || !geom.attributes || !geom.attributes.position) return;
      if (!mat || Array.isArray(mat) || mat.isShaderMaterial || mat.transparent || mat.depthWrite === false) return;
      if (geom.morphAttributes && Object.keys(geom.morphAttributes).length) return;
      if (geom.groups && geom.groups.length > 1) return;
      let attrSig;
      try {
        attrSig = Object.keys(geom.attributes).sort().map((k) => {
          const at = geom.attributes[k];
          return k + ':' + at.itemSize + ':' + (at.normalized ? 1 : 0) + ':' + (at.isInterleavedBufferAttribute ? 1 : 0) + ':' + (at.array && at.array.constructor ? at.array.constructor.name : '');
        }).join(',');
      } catch { return; }
      const sig = [mat.uuid, geom.index ? 'i' : 'n', o.castShadow ? 1 : 0, o.receiveShadow ? 1 : 0, o.renderOrder || 0, attrSig].join('~');
      let bucket = buckets.get(sig);
      if (!bucket) { bucket = { mat, castShadow: o.castShadow, receiveShadow: o.receiveShadow, renderOrder: o.renderOrder || 0, meshes: [] }; buckets.set(sig, bucket); }
      bucket.meshes.push(o);
    });
    let mergedCount = 0;
    for (const bucket of buckets.values()) {
      if (bucket.meshes.length < 2) continue;
      const clones = []; const originals = []; let bad = false;
      for (const o of bucket.meshes) {
        const rel = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        if (rel.determinant() <= 0) { bad = true; break; }
        let clone = null;
        try { clone = o.geometry.clone(); clone.applyMatrix4(rel); } catch { bad = true; break; }
        clones.push(clone); originals.push(o);
      }
      if (bad) { for (const c of clones) { try { c.dispose(); } catch {} } continue; }
      let merged = null;
      try { merged = mergeGeometries(clones, false); } catch { merged = null; }
      for (const c of clones) { try { c.dispose(); } catch {} }
      if (!merged) continue;
      merged.computeBoundingSphere(); merged.computeBoundingBox();
      const mesh = new THREE.Mesh(merged, bucket.mat);
      mesh.castShadow = bucket.castShadow; mesh.receiveShadow = bucket.receiveShadow; mesh.renderOrder = bucket.renderOrder;
      mesh.frustumCulled = true; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      tempGeoms.push(merged);
      for (const o of originals) { if (o.parent) o.parent.remove(o); }
      scope.add(mesh); mergedCount++;
    }
    return mergedCount;
  }

  _mergeStaticLayout(layout) {
    const root = layout.rootGroup;
    if (!root) return;
    const temp = layout.tempGeoms || [];
    let before = 0; root.traverse((o) => { if (o.isMesh) before++; });
    // 先分别合并每扇门、每扇窗、每幅画（它们要保留“靠墙时整组隐藏”的剖面镜头能力）
    for (const g of (layout.wallSideObjects || [])) this._mergeScope(g, new Set(), temp);
    // 再合并全屋静态网格，排除墙面与刚合并好的靠墙组件
    const skip = new Set();
    for (const m of Object.values(layout.wallMeshes || {})) { if (m) m.traverse((o) => skip.add(o)); }
    for (const g of (layout.wallSideObjects || [])) { g.traverse((o) => skip.add(o)); }
    for (const a of (layout.animated || [])) { if (a && a.traverse) a.traverse((o) => skip.add(o)); }
    root.traverse((o) => { if (o.userData && o.userData.noMerge) skip.add(o); });
    this._mergeScope(root, skip, temp);
    let after = 0; root.traverse((o) => { if (o.isMesh) after++; });
    this._mergeStats = { before, after };
    console.debug(`[perf] ${this.currentZone}: static meshes ${before} -> ${after}`);
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
    this._detectGpu();
    this._resolveProfile(false);
    this.renderer.setPixelRatio(this._pixelRatio());
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = !!this.profile.shadows && !this.lite;
    this.renderer.shadowMap.autoUpdate = !!this.profile.dynamicShadows && !this.lite;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05070a);
    this.scene.fog = new THREE.FogExp2(0x05070a, 0.02);
    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.07, 160);
    this.camera.position.set(0, 3, 8);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    try {
      this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = 0.26;
    } catch (err) { console.warn('environment failed', err); }
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  resize() {
    if (!this.renderer) return;
    this.w = window.innerWidth; this.h = window.innerHeight;
    this.camera.aspect = this.w / this.h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this._pixelRatio());
    this.renderer.setSize(this.w, this.h, false);
    if (this.composer) {
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(this.w, this.h);
      if (this.gradePass) this.gradePass.uniforms.resolution.value.set(this.w, this.h);
    }
    this._sizePostPasses();
  }

  _initEvents() {
    window.addEventListener('keydown', (e) => {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        if (this._typing(e)) return;
        this.keys.add(e.code);
        if (e.code.startsWith('Arrow')) e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => { this.keys.delete(e.code); });
    window.addEventListener('blur', () => this.keys.clear());
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.blocked) return;
      this.dragging = true;
      this.lastPointer = [e.clientX, e.clientY];
      try { this.canvas.setPointerCapture(e.pointerId); } catch {}
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging || this.blocked) return;
      const dx = e.clientX - this.lastPointer[0], dy = e.clientY - this.lastPointer[1];
      this.lastPointer = [e.clientX, e.clientY];
      this.camYaw -= dx * 0.0042;
      this.camPitch = clamp(this.camPitch + dy * 0.0030, 0.04, 0.85);
    });
    const stopDrag = () => { this.dragging = false; };
    this.canvas.addEventListener('pointerup', stopDrag);
    this.canvas.addEventListener('pointercancel', stopDrag);
    this.canvas.addEventListener('wheel', (e) => {
      if (this.blocked) return;
      e.preventDefault();
      this.camDist = clamp(this.camDist + e.deltaY * 0.003, 2.8, 7.5);
    }, { passive: false });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _typing(e) {
    const t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
  }

  async init(onProgress) {
    const prog = (frac, text) => { if (onProgress) onProgress(clamp(frac, 0, 1), text); };
    prog(0.03, '正在擦拭旧画框…');
    await this._loadTextures(prog);
    this._buildMaterials();
    await this._loadArt();
    await this._loadModels(prog);
    this._buildPost();
    this._buildWeather();
    this.ready = true;
    prog(1, '钟声即将响起…');
  }

  async _loadTextures(prog) {
    const loader = new THREE.TextureLoader();
    const tasks = [];
    for (const a of PBR_ASSETS) {
      for (const m of ['diff', 'nor', 'rough']) {
        const key = `${a}_${m}`;
        tasks.push(loader.loadAsync(`${ASSET}textures/${key}.jpg`).then((t) => {
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.colorSpace = m === 'diff' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          t.anisotropy = this.maxAniso;
          this.tex[key] = t;
        }).catch(() => { this.tex[key] = null; }));
      }
    }
    let done = 0;
    await Promise.all(tasks.map((p) => p.then(() => { done++; if (done % 10 === 0) prog(0.05 + 0.2 * done / tasks.length, '正在展开十八世纪的图纸…'); })));
  }

  async _loadArt() {
    const paths = new Set();
    for (const r of Object.values(ROLES)) paths.add(r.portrait);
    for (const n of Object.values(NPCS)) paths.add(n.portrait);
    for (const p of Object.values(GALLERY_ART)) paths.add(p);
    paths.add('assets/images/scares/nurse.jpg');
    const loader = new THREE.TextureLoader();
    await Promise.all([...paths].map(async (p) => {
      try {
        const t = await loader.loadAsync('/' + p.replace(/^\/+/, ''));
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = this.maxAniso;
        this.art[p] = t;
      } catch { this.art[p] = null; }
    }));
  }

  _artTex(path) {
    if (!path) return null;
    if (this.art[path] !== undefined) return this.art[path];
    return null;
  }

  async _loadModels(prog) {
    const loader = new GLTFLoader();
    let done = 0;
    const queue = [...MODEL_NAMES];
    const worker = async () => {
      while (queue.length) {
        const name = queue.shift();
        try {
          // ?v= 在替换高精度模型后强制绕过浏览器缓存（服务器对静态美术有 1 小时缓存）
          const gltf = await loader.loadAsync(`${ASSET}models/${name}.glb?v=20261225-ph`);
          const root = gltf.scene;
          this._processModel(root);
          this.models[name] = root;
        } catch (err) {
          console.warn('model failed', name, err);
          this.models[name] = null;
        }
        done++;
        prog(0.25 + 0.68 * done / MODEL_NAMES.length, `正在布置${['烛台', '长廊', '银器', '旧钟', '画像', '棺木', '酒杯', '钟楼'][done % 8]}…`);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
  }

  _processModel(root) {
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const mapped = mats.map((m) => {
        const r = this._resolveMaterial(m);
        if (r === m) { m.envMapIntensity = 0.45; }
        this._cheapenMaterial(r);
        return r;
      });
      o.material = Array.isArray(o.material) ? mapped : mapped[0];
    });
  }

  _resolveMaterial(m) {
    if (!m) return m;
    const n = m.name || '';
    if (this.uMats[n]) return this.uMats[n];
    if (n.startsWith('U_book_')) {
      const hex = n.slice(7);
      if (/^[0-9a-fA-F]{6}$/.test(hex)) return this.plain('book' + hex, '#' + hex, 0, 0.82);
    }
    return m;
  }

  // 将模型里自带的透射玻璃（蜡烛水晶等 GLB 材质）改为普通半透明：观感接近，省掉整场透射重绘。
  _cheapenMaterial(m) {
    if (!m || m.userData?.cheapened) return m;
    if ('transmission' in m && m.transmission > 0) {
      m.transmission = 0; m.thickness = 0;
      m.transparent = true; m.opacity = Math.min(m.opacity ?? 1, 0.3); m.depthWrite = false; m.side = THREE.DoubleSide;
      if ('clearcoat' in m) m.clearcoat = 0;
      if ('sheen' in m) m.sheen = 0;
      if ('iridescence' in m) m.iridescence = 0;
      m.userData = m.userData || {}; m.userData.cheapened = true;
      m.needsUpdate = true;
    }
    return m;
  }

  _buildPost() {
    if (this.lite) { this.composer = null; this.gradePass = null; this.bloomPass = null; return; }
    const size = new THREE.Vector2(this.w, this.h);
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(this._pixelRatio());
    this.composer.setSize(this.w, this.h);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(size, 0.42, 0.62, 0.86);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
    this.gradePass = new ShaderPass(GradeShader);
    this.gradePass.uniforms.resolution.value.set(this.w, this.h);
    this.composer.addPass(this.gradePass);
    this._sizePostPasses();
    this._applyPostState();
  }

  _buildWeather() {
    // 雨幕：1200 条细线，跟随镜头，仅室外可见
    const count = 1200;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 6);
    this.rainSeeds = [];
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 28, y = Math.random() * 16, z = (Math.random() - 0.5) * 28;
      const len = 0.35 + Math.random() * 0.65;
      pos[i * 6] = x; pos[i * 6 + 1] = y; pos[i * 6 + 2] = z;
      pos[i * 6 + 3] = x - 0.10; pos[i * 6 + 4] = y - len; pos[i * 6 + 5] = z + 0.06;
      this.rainSeeds.push({ x, y, z, len, speed: 11 + Math.random() * 8 });
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xa7c0ce, transparent: true, opacity: 0.24, depthWrite: false }));
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.scene.add(this.rain);
    // 通用的光晕贴图
    this.glowTex = this._makeGlowTexture('#ffcf8a');
    this.markerTex = {
      gold: this._makeMarkerTexture('#f4d79e'),
      teal: this._makeMarkerTexture('#8cc1b6'),
      green: this._makeMarkerTexture('#b5d39b'),
      red: this._makeMarkerTexture('#e17870'),
    };
    this.contactShadowTex = this._makeContactShadowTexture();
  }

  _makeGlowTexture(color = '#ffcf8a') {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.12, color);
    grd.addColorStop(0.34, 'rgba(255,160,70,.45)');
    grd.addColorStop(1, 'rgba(255,140,50,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  _makeMarkerTexture(color) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,.38)');
    grd.addColorStop(0.35, 'rgba(255,255,255,.12)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = color; g.fillStyle = 'rgba(234,209,158,.22)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(64, 17); g.lineTo(91, 64); g.lineTo(64, 111); g.lineTo(37, 64); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(64, 38); g.lineTo(78, 64); g.lineTo(64, 90); g.lineTo(50, 64); g.closePath(); g.strokeStyle = color; g.lineWidth = 2; g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  _makeContactShadowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    grd.addColorStop(0, 'rgba(0,0,0,.7)'); grd.addColorStop(0.55, 'rgba(0,0,0,.42)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  // ───────────── Materials ─────────────
  _buildMaterials() {
    const U = this.uMats;
    const p = (asset, rep, opts = {}) => this.makePbr(asset, rep, opts);
    U.U_stone = p('stone', [1.4, 1.4], { roughness: 0.9 });
    U.U_stone_light = p('stone', [1.2, 1.2], { color: 0xd7cbbb, roughness: 0.88 });
    U.U_stone_dark = p('stone', [1.4, 1.4], { color: 0x5c5a5a, roughness: 0.92 });
    U.U_stone_moss = p('mossstone', [1.4, 1.4], { roughness: 0.95 });
    U.U_brick = p('brick', [1.5, 1.5], { roughness: 0.9 });
    U.U_plaster = p('plaster', [1.5, 1.5], { roughness: 0.86 });
    U.U_plaster_blue = p('plaster', [1.5, 1.5], { color: 0x7c9296, roughness: 0.86 });
    U.U_plaster_ochre = p('plaster', [1.5, 1.5], { color: 0xd2ad77, roughness: 0.86 });
    U.U_slate = p('slate', [2.0, 2.0], { roughness: 0.72 });
    U.U_roof = p('slate', [2.0, 2.0], { color: 0x65717c, roughness: 0.78 });
    U.U_roof_red = p('slate', [2.0, 2.0], { color: 0xa06259, roughness: 0.82 });
    U.U_charred = this.plain('charred', '#121110', 0.05, 0.93);
    U.U_wood_dark = p('darkwood', [1.0, 1.0], { roughness: 0.72 });
    U.U_wood_old = p('oldwood', [1.0, 1.0], { color: 0xbf9d7f, roughness: 0.78 });
    U.U_wood_oak = p('oldwood', [1.0, 1.0], { color: 0xd6b48a, roughness: 0.75 });
    U.U_iron = this.plain('iron', '#12151a', 0.78, 0.45);
    U.U_brass = this.plain('brass', '#a38044', 0.9, 0.3);
    U.U_bronze = this.plain('bronze', '#6b5734', 0.82, 0.42);
    U.U_bronze_dark = this.plain('bronze_dark', '#3c3224', 0.8, 0.5);
    U.U_gold = this.plain('gold', '#c5a255', 0.95, 0.28);
    U.U_glass = this.plain('glass', '#163344', 0.35, 0.12);
    // 不使用 transmission / MeshPhysicalMaterial 透射通道：它每帧会让整场景额外渲染一遍，核显直接掉一半帧率。
    U.U_glass_clear = new THREE.MeshStandardMaterial({ color: 0x9cbac4, roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
    U.U_mirror = new THREE.MeshStandardMaterial({ color: 0xbac8ca, roughness: 0.05, metalness: 1.0 });
    const em = (color, intensity, base = '#2a1d10') => new THREE.MeshStandardMaterial({ color: base, emissive: color, emissiveIntensity: intensity, roughness: 0.5, metalness: 0.05 });
    U.U_emissive_warm = em(0xffb65b, 3.3);
    U.U_emissive_dim = em(0xff9a46, 1.5);
    U.U_emissive_blue = em(0x568bb7, 1.9);
    U.U_emissive_red = em(0xb12232, 3.2, '#2b0b0d');
    U.U_stained_red = em(0x7e1421, 1.2, '#19070a');
    U.U_stained_blue = em(0x1e4970, 1.3, '#06101a');
    U.U_stained_gold = em(0xa67a34, 1.2, '#1e1608');
    U.U_stained_green = em(0x24533f, 1.0, '#071410');
    U.U_wax = this.plain('wax', '#e1d2b6', 0.0, 0.55);
    U.U_velvet_red = p('velvet', [1.5, 1.5], { color: 0x912f38, roughness: 0.92 });
    U.U_velvet_blue = p('velvet', [1.5, 1.5], { color: 0x385477, roughness: 0.92 });
    U.U_velvet_green = p('velvet', [1.5, 1.5], { color: 0x4b6443, roughness: 0.92 });
    U.U_horse = this.plain('horse', '#111214', 0.05, 0.5);
    U.U_bark = p('darkwood', [1.0, 1.0], { color: 0x8f8377, roughness: 0.96 });
    U.U_leaf = this.plain('leaf', '#2e442a', 0, 0.9);
    U.U_soil = this.plain('soil', '#282018', 0, 1.0);
    U.U_water = new THREE.MeshStandardMaterial({ color: 0x0f2d35, roughness: 0.1, metalness: 0.55, transparent: true, opacity: 0.9 });
    U.U_rope = this.plain('rope', '#887554', 0, 0.9);
    U.U_paper = this.plain('paper', '#c9b99c', 0, 0.9);
    U.U_canvas = this.plain('canvas', '#857c66', 0, 0.95);
    U.U_bottle_green = this.plain('bottle_green', '#1a2c22', 0.15, 0.2);
    U.U_bottle_amber = this.plain('bottle_amber', '#4b2c17', 0.1, 0.2);
    // 通用材质（场景构建器用）
    this.mats = {
      iron: U.U_iron, brass: U.U_brass, gold: U.U_gold, bronze: U.U_bronze, darkwood: U.U_wood_dark, oldwood: U.U_wood_old,
      warm: U.U_emissive_warm, warmDim: U.U_emissive_dim, blueGlow: U.U_emissive_blue, redGlow: U.U_emissive_red,
      glass: U.U_glass, mirror: U.U_mirror, water: U.U_water, wax: U.U_wax, leaf: U.U_leaf, soil: U.U_soil, paper: U.U_paper,
      black: this.plain('black', '#050608', 0, 0.9), stone: U.U_stone_dark, stoneLight: U.U_stone_light, charred: U.U_charred,
      velvetRed: U.U_velvet_red, velvetBlue: U.U_velvet_blue, velvetGreen: U.U_velvet_green,
    };
  }

  makePbr(asset, repeat = [1, 1], opts = {}) {
    const key = JSON.stringify([asset, repeat, opts.color ?? 0xffffff, opts.roughness ?? 0.85, opts.metalness ?? 0, opts.normalScale ?? 1, !!opts.noRough]);
    if (this.pbrCache[key]) return this.pbrCache[key];
    const clone = (name, srgb) => {
      const t = this.tex[name];
      if (!t) return null;
      const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(repeat[0], repeat[1]);
      c.anisotropy = this.maxAniso;
      return c;
    };
    const mat = new THREE.MeshStandardMaterial({
      map: clone(asset + '_diff', true),
      normalMap: clone(asset + '_nor', false),
      roughnessMap: opts.noRough ? null : clone(asset + '_rough', false),
      color: opts.color ?? 0xffffff,
      roughness: opts.roughness ?? 0.86,
      metalness: opts.metalness ?? 0,
      side: opts.side ?? THREE.FrontSide,
    });
    if (mat.normalMap) mat.normalScale.set(opts.normalScale ?? 1, opts.normalScale ?? 1);
    mat.envMapIntensity = 0.4;
    if (opts.emissive) { mat.emissive = new THREE.Color(opts.emissive); mat.emissiveIntensity = opts.emissiveIntensity ?? 1.0; }
    if (opts.transparent) { mat.transparent = true; mat.opacity = opts.opacity ?? 0.5; }
    if (!mat.map) mat.color = new THREE.Color(opts.fallbackColor ?? '#555555');
    this.pbrCache[key] = mat;
    return mat;
  }

  plain(key, color, metalness = 0, roughness = 0.7, opts = {}) {
    if (this.plainCache[key]) return this.plainCache[key];
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), metalness, roughness, ...opts });
    mat.envMapIntensity = 0.5;
    this.plainCache[key] = mat;
    return mat;
  }

  floorMaterial(asset, w, d, opts = {}) {
    const tile = opts.tile ?? 2.8;
    return this.makePbr(asset, [w / tile, d / tile], { roughness: opts.roughness ?? 0.84, color: opts.color ?? 0xffffff, noRough: true });
  }

  wallMaterial(asset, tile = 2.4, opts = {}) {
    return this.makePbr(asset, [tile ?? 2.4, 1.8], { color: opts.color ?? 0xffffff, roughness: opts.roughness ?? 0.9 });
  }

  // ───────────── Zone layout context ─────────────
  createLayoutContext(zoneId) {
    const zone = ZONES[zoneId];
    const W = zone.size[0], D = zone.size[1];
    const world = this;
    const group = new THREE.Group();
    this.zoneGroup.add(group);
    const tempGeoms = [];
    const ctx = {
      world, zone, W, D, group, colliders: [], portals: [], occluders: [], tempGeoms,
      defaultSpawn: [0, D * 0.28],
      addCollider(minX, maxX, minZ, maxZ) { ctx.colliders.push({ minX, maxX, minZ, maxZ }); },
      addOccluder(mesh) { ctx.occluders.push(mesh); },
      addBox(w, h, d, mat, x, y, z, opts = {}) {
        const g = new THREE.BoxGeometry(w, h, d); tempGeoms.push(g);
        const m = new THREE.Mesh(g, mat);
        m.position.set(x, y, z);
        if (opts.rot) m.rotation.set(opts.rot[0] || 0, opts.rot[1] || 0, opts.rot[2] || 0);
        m.castShadow = opts.castShadow ?? true; m.receiveShadow = opts.receiveShadow ?? true;
        (opts.parent || group).add(m);
        return m;
      },
      addPlane(w, d, mat, x, y, z, opts = {}) {
        const g = new THREE.PlaneGeometry(w, d); tempGeoms.push(g);
        const m = new THREE.Mesh(g, mat);
        m.position.set(x, y, z);
        m.rotation.x = opts.face === 'up' ? -Math.PI / 2 : opts.face === 'down' ? Math.PI / 2 : opts.rotX || 0;
        m.rotation.y = opts.rotY || 0; m.rotation.z = opts.rotZ || 0;
        m.receiveShadow = opts.receiveShadow ?? true; m.castShadow = opts.castShadow ?? false;
        (opts.parent || group).add(m);
        return m;
      },
      addCyl(rt, rb, h, mat, x, y, z, opts = {}) {
        const g = new THREE.CylinderGeometry(rt, rb, h, opts.seg || 24, 1, opts.open || false); tempGeoms.push(g);
        const m = new THREE.Mesh(g, mat); m.position.set(x, y, z);
        if (opts.rot) m.rotation.set(opts.rot[0] || 0, opts.rot[1] || 0, opts.rot[2] || 0);
        m.castShadow = opts.castShadow ?? true; m.receiveShadow = opts.receiveShadow ?? true;
        (opts.parent || group).add(m); return m;
      },
      addModel(name, x = 0, y = 0, z = 0, opts = {}) {
        const src = world.models[name];
        if (!src) return null;
        const o = src.clone(true);
        o.position.set(x, y, z);
        const s = opts.scale ?? 1;
        if (Array.isArray(s)) o.scale.set(s[0], s[1], s[2]); else o.scale.setScalar(s);
        o.rotation.y = opts.rot || 0;
        if (opts.rotX) o.rotation.x = opts.rotX;
        o.userData.modelName = name;
        (opts.parent || group).add(o);
        if (opts.collide) {
          const cw = opts.cw ?? 2, cd = opts.cd ?? 2;
          const cos = Math.abs(Math.cos(o.rotation.y)), sin = Math.abs(Math.sin(o.rotation.y));
          const ex = (cw * cos + cd * sin) * (Array.isArray(s) ? s[0] : s) / 2;
          const ez = (cw * sin + cd * cos) * (Array.isArray(s) ? s[2] ?? s[0] : s) / 2;
          ctx.addCollider(x - ex, x + ex, z - ez, z + ez);
        }
        return o;
      },
      addLight(x, y, z, color = 0xffb56b, intensity = 24, distance = 10, opts = {}) {
        const l = new THREE.PointLight(color, intensity, distance, opts.decay ?? 2.0);
        l.position.set(x, y, z);
        if (opts.shadow && !world.lite) {
          l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.bias = -0.003; l.shadow.camera.near = 0.1; l.shadow.camera.far = distance;
        }
        group.add(l);
        world.flickerLights.push({ light: l, base: intensity, phase: Math.random() * 6.28, speed: opts.speed ?? 7 + Math.random() * 5, amp: opts.amp ?? 0.14 });
        return l;
      },
      addFlame(x, y, z, size = 0.28, color = '#ffc175', parent = null) {
        const mat = new THREE.SpriteMaterial({ map: world.glowTex, color: new THREE.Color(color), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 });
        const sp = new THREE.Sprite(mat); sp.position.set(x, y, z); sp.scale.set(size, size, 1);
        (parent || group).add(sp);
        world.flames.push({ sprite: sp, base: size, phase: Math.random() * 6.28, speed: 5 + Math.random() * 5, baseOpacity: 0.9 });
        return sp;
      },
      addDust(count = 90, color = 0xd7bd91) {
        if (world.lite) return null;
        const g = new THREE.BufferGeometry(); tempGeoms.push(g);
        const arr = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          arr[i * 3] = (Math.random() - 0.5) * (W - 2); arr[i * 3 + 1] = 0.5 + Math.random() * 3.8; arr[i * 3 + 2] = (Math.random() - 0.5) * (D - 2);
        }
        g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
        const p = new THREE.Points(g, new THREE.PointsMaterial({ color, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.46, depthWrite: false, blending: THREE.AdditiveBlending, map: world.glowTex }));
        group.add(p); return p;
      },
      art(path) { return world._artTex(path); },
      addPortal(p) { ctx.portals.push(p); },
      addSky(opts = {}) {
        const top = new THREE.Color(opts.top || '#0d1826'), bottom = new THREE.Color(opts.bottom || '#1f2d39');
        const geo = new THREE.SphereGeometry(90, 32, 16); tempGeoms.push(geo);
        const mat = new THREE.ShaderMaterial({
          side: THREE.BackSide, depthWrite: false, fog: false,
          uniforms: { topColor: { value: top }, bottomColor: { value: bottom }, offset: { value: 18 }, exponent: { value: 0.78 }, flash: { value: 0 } },
          vertexShader: `varying vec3 vWorldPosition; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vWorldPosition = wp.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
          fragmentShader: `uniform vec3 topColor; uniform vec3 bottomColor; uniform float offset; uniform float exponent; uniform float flash; varying vec3 vWorldPosition; void main(){ float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y; vec3 c = mix(bottomColor, topColor, max(pow(max(h,0.0), exponent), 0.0)); c += vec3(0.55,0.68,0.9) * flash; gl_FragColor = vec4(c,1.0); }`,
        });
        world.skyMat = mat;
        const dome = new THREE.Mesh(geo, mat); group.add(dome);
        if (opts.stars !== false) {
          const sg = new THREE.BufferGeometry(); tempGeoms.push(sg);
          const n = 340, arr = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) {
            const th = Math.random() * Math.PI * 2, ph = Math.random() * 0.55 + 0.08, r = 70;
            arr[i * 3] = Math.cos(th) * Math.cos(ph) * r; arr[i * 3 + 1] = Math.sin(ph) * r + 5; arr[i * 3 + 2] = Math.sin(th) * Math.cos(ph) * r;
          }
          sg.setAttribute('position', new THREE.BufferAttribute(arr, 3));
          group.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xb9c9d9, size: 0.28, transparent: true, opacity: 0.62, depthWrite: false, fog: false })));
        }
        if (opts.moon) {
          const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
          const grd = g.createRadialGradient(118, 108, 8, 128, 128, 120);
          grd.addColorStop(0, '#fff8e3'); grd.addColorStop(0.42, '#e7dfc8'); grd.addColorStop(0.55, '#b9beb5'); grd.addColorStop(0.66, 'rgba(152,170,183,.45)'); grd.addColorStop(1, 'rgba(120,150,170,0)');
          g.fillStyle = grd; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill();
          g.globalCompositeOperation = 'source-atop';
          for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(120,118,104,${0.04 + Math.random() * 0.1})`; g.beginPath(); g.arc(70 + Math.random() * 110, 70 + Math.random() * 110, 5 + Math.random() * 22, 0, 7); g.fill(); }
          const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
          const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, color: 0xd8dee0 }));
          const mp = opts.moon || [-14, 22, -45];
          moon.position.set(mp[0], mp[1], mp[2]); moon.scale.set(opts.moonSize || 20, opts.moonSize || 20, 1); group.add(moon);
        }
        if (opts.fogColor) { world.scene.fog = new THREE.FogExp2(opts.fogColor, opts.fogDensity ?? 0.014); world.scene.background = new THREE.Color(opts.fogColor); }
        const hemi = new THREE.HemisphereLight(opts.hemiSky || 0x4a6588, opts.hemiGround || 0x0d0c0b, opts.hemiIntensity ?? 0.72); group.add(hemi);
        world._zoneHemi = hemi; world._zoneAmbient = null; world._baseHemi = hemi.intensity;
        const dir = new THREE.DirectionalLight(opts.moonColor || 0x9eb7d9, opts.moonIntensity ?? 1.25);
        const dpos = opts.moon || [-14, 22, -45];
        dir.position.set(dpos[0] * 0.5, 22, dpos[2] * 0.35 + 10);
        dir.target.position.set(0, 0, 0); group.add(dir.target);
        dir.castShadow = true; dir.shadow.mapSize.set(2048, 2048); dir.shadow.camera.left = -24; dir.shadow.camera.right = 24; dir.shadow.camera.top = 24; dir.shadow.camera.bottom = -24; dir.shadow.camera.near = 1; dir.shadow.camera.far = 80; dir.shadow.bias = -0.0008;
        group.add(dir);
        world.skyDirLight = dir;
        world._baseSun = dir.intensity;
        world.skyHemi = hemi;
        world.exterior = true;
      },
      addInteriorAmbient(color = 0x2a303b, intensity = 0.5, hemi = 0.32) {
        world.exterior = false;
        world.scene.add; // no-op guard
        const hemiLight = new THREE.HemisphereLight(0x76839d, 0x2b2119, hemi * 1.8 + 0.15);
        const ambLight = new THREE.AmbientLight(color, intensity * 2.15);
        group.add(hemiLight); group.add(ambLight);
        world._zoneHemi = hemiLight; world._zoneAmbient = ambLight;
        world._baseHemi = hemiLight.intensity; world._baseAmb = ambLight.intensity;
        world.scene.fog = new THREE.FogExp2(0x05070a, 0.022);
        world.scene.background = new THREE.Color(0x040609);
        world.skyMat = null; world.skyDirLight = null; world.skyHemi = null;
      },
    };
    return ctx;
  }

  // ───────────── Characters & dynamic actors ─────────────
  makeCharacter(modelName, { scale = 1 } = {}) {
    const src = this.models[modelName];
    const wrap = new THREE.Group();
    let root;
    if (src) {
      root = src.clone(true);
      root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
    } else {
      root = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 1.0, 4, 8), this.plain('fallback_char', '#38404e', 0, 0.8));
      root.position.y = 0.9;
    }
    root.scale.setScalar(scale);
    wrap.add(root);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.3 * scale, 1.05 * scale), new THREE.MeshBasicMaterial({ map: this.contactShadowTex, transparent: true, opacity: 0.62, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.025; wrap.add(shadow);
    wrap.userData.rig = {
      root, ArmL: root.getObjectByName('ArmL'), ArmR: root.getObjectByName('ArmR'), LegL: root.getObjectByName('LegL'), LegR: root.getObjectByName('LegR'), Head: root.getObjectByName('Head'), Body: root.getObjectByName('Body'),
      phase: Math.random() * 6.28, moving: false, speed: 0, downed: false, scale, shadow,
    };
    return wrap;
  }

  _animateChar(wrap, dt, moving, speed = 0, downed = false, opts = {}) {
    const rig = wrap.userData.rig; if (!rig) return;
    rig.moving = moving; rig.speed = speed;
    const amp = moving ? clamp(speed / 4.6, 0.45, 1.05) : 0.0;
    if (moving) rig.phase += dt * (speed > 5.3 ? 10.6 : 8.0);
    const sw = Math.sin(rig.phase) * amp;
    const idle = Math.sin(this.time * 1.3 + (wrap.userData.seed || 0)) * 0.025;
    const target = {
      ArmL: sw * 0.62 + (opts.armL || 0), ArmR: -sw * 0.62 + (opts.armR || 0),
      LegL: -sw * 0.55, LegR: sw * 0.55, HeadY: 0.04 * Math.sin(this.time * 0.45 + (wrap.userData.seed || 0)),
    };
    if (rig.ArmL) rig.ArmL.rotation.x += (target.ArmL - rig.ArmL.rotation.x) * Math.min(1, dt * 10);
    if (rig.ArmR) rig.ArmR.rotation.x += (target.ArmR - rig.ArmR.rotation.x) * Math.min(1, dt * 10);
    if (rig.LegL) rig.LegL.rotation.x += (target.LegL - rig.LegL.rotation.x) * Math.min(1, dt * 12);
    if (rig.LegR) rig.LegR.rotation.x += (target.LegR - rig.LegR.rotation.x) * Math.min(1, dt * 12);
    if (rig.Head) rig.Head.rotation.y += (target.HeadY - rig.Head.rotation.y) * Math.min(1, dt * 4);
    if (rig.Body) rig.Body.position.y = idle * (moving ? 0.25 : 1);
    const baseScale = rig.scale || 1;
    if (downed) {
      wrap.rotation.x += (-Math.PI / 2 - wrap.rotation.x) * Math.min(1, dt * 5);
      wrap.position.y = 0.34 * baseScale;
    } else {
      wrap.rotation.x += (0 - wrap.rotation.x) * Math.min(1, dt * 6);
      wrap.position.y += ((moving ? Math.abs(Math.sin(rig.phase)) * 0.035 * baseScale : 0) - wrap.position.y) * Math.min(1, dt * 10);
    }
    if (rig.shadow) rig.shadow.material.opacity = downed ? 0.42 : 0.62;
  }

  setLocalRole(role) { this.localRole = role; }

  _clearDynamic() {
    if (this.dynamicGroup) {
      this.zoneGroup.remove(this.dynamicGroup);
      disposeGroupChildren(this.dynamicGroup, this.dynamicDisposables);
    }
    this.dynamicDisposables = [];
    this.dynamicGroup = new THREE.Group();
    this.zoneGroup.add(this.dynamicGroup);
    this.markers = [];
    this.interactables = [];
  }

  _clearLabels() {
    for (const l of this.domLabels) { l.el.remove(); }
    this.domLabels = [];
  }

  enterZone(zoneId, pos = null, opts = {}) {
    if (!ZONES[zoneId]) return;
    this._clearLabels();
    if (this.zoneGroup) {
      this.scene.remove(this.zoneGroup);
      try { disposeGroupChildren(this.zoneGroup, this.layout?.tempGeoms || []); } catch {}
    }
    this.flames = [];
    this.flickerLights = [];
    this.markers = [];
    this.npcMeshes = {};
    this.remoteChars = {};
    this.wardenMesh = null; this.wardenLight = null;
    this.currentZone = zoneId;
    this.zoneGroup = new THREE.Group();
    this.scene.add(this.zoneGroup);
    this.zoneData = ZONES[zoneId];
    this.exterior = false;
    this.skyDirLight = null; this.skyHemi = null; this.skyMat = null;
    this.scene.fog = new THREE.FogExp2(0x05070a, 0.022);
    this.scene.background = new THREE.Color(0x040609);
    this.nextLightning = this.time + 6 + Math.random() * 9;
    // 旧场景的环境光/灯光引用先清空，具体数值由本 zone 的 addSky / addInteriorAmbient 重新填入
    this._zoneHemi = null; this._zoneAmbient = null; this._zoneSun = null;
    this._baseHemi = 1; this._baseAmb = 0; this._baseSun = 1;
    this._zoneAllPointLights = []; this._zoneShadowOriginals = new Map(); this._sunWantShadow = false;
    this.layout = buildZoneLayout(this, zoneId);
    this.colliders = this.layout.colliders || [];
    this.portals = this.layout.portals || [];
    this.occluders = this.layout.occluders || [];
    this.wallMeshes = this.layout.wallMeshes || null;
    this.wallSideObjects = this.layout.wallSideObjects || [];
    this.zoneAnimated = this.layout.animated || [];
    // 静态几何批处理 + 灯光/阴影预算：必须在渲染这一帧之前完成
    this._collectZoneLights();
    this._mergeStaticLayout(this.layout);
    this._applyLightBudget();
    this._applyShadowQuality();
    const sp = pos || this.layout.defaultSpawn || [0, 2];
    this.local = { zone: zoneId, x: sp[0], z: sp[1], yaw: opts.yaw ?? Math.PI };
    this.camYaw = opts.camYaw ?? 0;
    this.camPitch = opts.camPitch ?? CAM_PRESETS[zoneId]?.pitch ?? 0.30; this.camDist = opts.camDist ?? CAM_PRESETS[zoneId]?.dist ?? 5.0;
    this.roomCeil = this.layout.roomH || 4.0;
    this.keys.clear();
    if (!this.localChar) this.localChar = this.makeCharacter(ROLES[this.localRole]?.model || 'char_eleonore', { scale: 1 });
    this.zoneGroup.add(this.localChar);
    this.localChar.position.set(this.local.x, 0, this.local.z);
    this.localChar.rotation.y = this.local.yaw;
    this.localChar.visible = true;
    this.dynamicGroup = null;
    this._clearDynamic();
    this.lastDynamicKey = '';
    this.lastNpcKey = '';
    this._syncNpcs();
    this._syncCoopChars();
    this._rebuildDynamic(true);
    this.rain.visible = this.zoneData.weather === 'rain';
    this._applyLightBudget();
    this._applyShadowQuality();
    this.renderer.shadowMap.needsUpdate = true;
    this._markMaterialsDirty();
    this.audioHunt = false;
    this._updateCamera(1);
    if (this.onZoneChange) this.onZoneChange(zoneId);
  }

  onState(state, role = null) {
    if (!state) return;
    this.stateRef = state;
    if (role) this.localRole = role;
    if (!this.currentZone) return;
    // 本地角色的本地坐标由渲染层掌握；不要被服务器高频回包拽回
    if (this.localChar && state.players?.[this.localRole]?.downed) {
      // pose handled in update
    }
    this._syncNpcs();
    this._syncCoopChars();
    this._rebuildDynamic(false);
    if (this.wardenMesh) { /* position updates in tickWarden */ }
  }

  _dynamicKey() {
    const s = this.stateRef; if (!s) return '';
    return JSON.stringify([
      s.chapter, s.phase, s.huntDone, s.huntFailed,
      Object.keys(s.solved || {}).sort(), Object.keys(s.items || {}).sort(), Object.keys(s.evidence || {}).sort(),
      Object.keys(s.docsRead || {}).sort(), s.flags || {}, s.chapter === 4 ? (s.npcs?.mathilde?.stance || '') : '',
    ]);
  }

  _rebuildDynamic(force = false) {
    const s = this.stateRef; if (!s || !this.currentZone || !this.dynamicGroup) return;
    const key = this._dynamicKey();
    if (!force && key === this.lastDynamicKey) return;
    this.lastDynamicKey = key;
    this._clearDynamic();
    const zone = this.currentZone;
    const role = this.localRole;
    const add = (obj, x, z, y, color, scale = 0.44) => {
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.markerTex[color] || this.markerTex.gold, transparent: true, depthWrite: false, depthTest: true, opacity: 0.95, blending: THREE.AdditiveBlending }));
      spr.position.set(x, y, z); spr.scale.set(scale, scale, 1); spr.userData.baseY = y; spr.userData.phase = Math.random() * 6.28; spr.userData.marker = true;
      this.dynamicGroup.add(spr); this.markers.push(spr);
    };
    // 1) portals
    for (const p of this.portals) {
      const block = this.portalBlockReason(p, s);
      const item = { kind: 'portal', id: p.id || `portal_${p.to}`, label: p.label || `前往 ${ZONES[p.to]?.short || p.to}`, detail: block ? `无法通行 · ${block}` : (p.detail || 'E 前往'), pos: [p.x, p.z], radius: p.radius || 2.6, data: p, markerColor: 'green' };
      this.interactables.push(item);
      add(item, p.x, p.z, p.markerY ?? 1.35, 'green', 0.46);
    }
    // 2) documents
    for (const doc of DOCUMENTS) {
      if (doc.zone !== zone || doc.inWorld === false) continue;
      if (doc.requires && !s.flags[doc.requires]) continue;
      const [x, z] = doc.pos || [0, 0];
      const y = this._docVisual(doc, x, z);
      const read = !!s.docsRead[doc.id];
      this.interactables.push({ kind: 'doc', id: doc.id, label: `《${doc.title}》`, detail: `${doc.kind}${read ? ' · 已阅' : ''} · E 阅读`, pos: [x, z], radius: 2.45, data: doc, markerColor: read ? 'gold' : 'gold' });
      add({}, x, z, y + 0.45, 'gold', 0.4);
    }
    // 3) puzzles
    for (const pz of Object.values(PUZZLES)) {
      if (pz.zone !== zone || s.solved?.[pz.id]) continue;
      const [x, z] = pz.pos;
      this.interactables.push({ kind: 'puzzle', id: pz.id, label: pz.title, detail: `${pz.kicker} · E 解开`, pos: [x, z], radius: pz.radius || 2.6, data: pz, markerColor: 'teal' });
      add({}, x, z, pz.markerY ?? 1.6, 'teal', 0.46);
    }
    // 4) NPCs
    for (const npc of Object.values(NPCS)) {
      const pres = npcPresence(s, npc.id);
      if (!pres.present || pres.zone !== zone) continue;
      const ns = s.npcs[npc.id];
      const stance = STANCE_LABEL[ns?.stance] || '';
      this.interactables.push({ kind: 'npc', id: npc.id, label: npc.name, detail: `${npc.epithet} · ${stance} · E 交谈`, pos: pres.pos, radius: 2.5, data: npc, markerColor: 'red' });
    }
    // 5) final altar at bell tower
    if (zone === 'bell_tower' && s.flags?.bell_solved && s.phase === 'playing') {
      this.interactables.push({ kind: 'final', id: 'final_altar', label: '夜莺审判 · 终坛', detail: '回答夜莺五问，投下你的终局抉择', pos: [0, -3.0], radius: 3.2, data: null, markerColor: 'red' });
      add({}, 0, -3.0, 2.3, 'red', 0.64);
    }
  }

  _docVisual(doc, x, z) {
    const addMesh = (geom, mat, px, py, pz) => {
      this.dynamicDisposables.push(geom);
      const m = new THREE.Mesh(geom, mat);
      m.position.set(px, py, pz);
      m.castShadow = true; m.receiveShadow = true;
      this.dynamicGroup.add(m);
      return m;
    };
    const plaqueKinds = ['铭牌', '铭文', '刻文', '刻字', '告示', '通缉令', '公报'];
    const isPlaque = plaqueKinds.includes(doc.kind) || ['mercier_warrant', 'public_notice', 'parish_register'].includes(doc.id);
    if (isPlaque) {
      const y = 1.55;
      addMesh(new THREE.BoxGeometry(0.6, 0.42, 0.045), this.plain('plaque_board', '#2a2118', 0.2, 0.75), x, y, z);
      const pg = new THREE.PlaneGeometry(0.5, 0.32);
      const pmat = new THREE.MeshStandardMaterial({ color: 0xd3c4a4, roughness: 0.85, side: THREE.DoubleSide });
      addMesh(pg, pmat, x, y, z + 0.028);
      // 两条墨线，让告示像有文字
      for (let i = 0; i < 4; i++) {
        addMesh(new THREE.BoxGeometry(0.36 - i * 0.04, 0.012, 0.01), this.plain('ink_line', '#3d3125', 0, 0.9), x - (0.02 + i * 0.02), y + 0.09 - i * 0.055, z + 0.037);
      }
      return y + 0.25;
    }
    const y = 0.985;
    const isBook = ['账册', '名册', '登记簿', '日记', '手册', '抄本'].includes(doc.kind) || /ledger|book|diary|register|journal/.test(doc.id);
    if (isBook) {
      const bm = this.plain('doc_book_' + doc.id, doc.id.includes('red') || doc.id.includes('violette') ? '#5e2026' : (doc.id.includes('mathilde') ? '#3f3429' : '#342b24'), 0.05, 0.78);
      const b = addMesh(new THREE.BoxGeometry(0.32, 0.08, 0.4), bm, x, y, z); b.rotation.y = 0.35;
      const p = addMesh(new THREE.BoxGeometry(0.27, 0.025, 0.35), this.mats.paper, x + 0.012, y + 0.045, z); p.rotation.y = 0.35;
      for (let i = 0; i < 2; i++) {
        const band = addMesh(new THREE.BoxGeometry(0.05, 0.085, 0.025), this.mats.brass, x + (i ? 0.05 : -0.05), y, z + 0.16); band.rotation.y = 0.35;
      }
    } else {
      const p = addMesh(new THREE.BoxGeometry(0.36, 0.018, 0.46), this.mats.paper, x, y, z); p.rotation.set(-0.08, 0.3, 0.04);
      const ink = addMesh(new THREE.PlaneGeometry(0.28, 0.36), new THREE.MeshStandardMaterial({ color: 0xd8c9ac, roughness: 0.92 }), x - 0.01, y + 0.02, z - 0.02); ink.rotation.set(-Math.PI / 2 + 0.08, 0, 0.3);
      if (doc.kind === '书信' || doc.kind === '邀请函') {
        const seal = addMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 12), this.plain('seal_wax', '#7a1c23', 0.1, 0.45), x + 0.05, y + 0.045, z - 0.08); seal.rotation.x = Math.PI / 2;
      }
    }
    return y + 0.12;
  }

  _rememberTemp(geom) {
    if (!this.layout) this.layout = { tempGeoms: [] };
    if (!this.layout.tempGeoms) this.layout.tempGeoms = [];
    this.layout.tempGeoms.push(geom);
  }

  _syncNpcs() {
    const s = this.stateRef; if (!s || !this.zoneGroup || !this.currentZone) return [];
    const zone = this.currentZone;
    const present = [];
    for (const npc of Object.values(NPCS)) {
      const pr = npcPresence(s, npc.id);
      if (pr.present && pr.zone === zone) present.push({ npc, pr });
    }
    const sig = JSON.stringify([zone, present.map((p) => [p.npc.id, p.pr.pos[0], p.pr.pos[1], p.npc.model, s.npcs[p.npc.id]?.stance])]);
    if (sig === this.lastNpcKey) return present;
    this.lastNpcKey = sig;
    for (const [id, obj] of Object.entries(this.npcMeshes)) {
      if (obj.wrap) this.zoneGroup.remove(obj.wrap);
      if (obj.label) obj.label.remove();
      this.domLabels = this.domLabels.filter((l) => l.el !== obj.label);
      delete this.npcMeshes[id];
    }
    for (const { npc, pr } of present) {
      const scale = npc.id === 'pierre' ? 0.72 : 1.0;
      const wrap = this.makeCharacter(npc.model, { scale });
      wrap.position.set(pr.pos[0], 0, pr.pos[1]);
      wrap.rotation.y = 0; // 面向南（+Z）
      wrap.userData.seed = Math.random() * 6.28;
      wrap.userData.npcId = npc.id;
      if (npc.id === 'camille') {
        // 玻璃圣龛中的卡米耶带有微弱的冷白光
        const glow = new THREE.PointLight(0x9bc8d8, 4.5, 4.5, 2); glow.position.set(0, 1.3, 0); wrap.add(glow);
      }
      this.zoneGroup.add(wrap);
      const el = document.createElement('div');
      el.className = 'world-label npc';
      const stance = STANCE_LABEL[s.npcs[npc.id]?.stance] || '';
      el.innerHTML = `<i>◆</i><span>${npc.name}${npc.id === 'camille' ? ' · ' + stance : ''}</span>`;
      document.getElementById('world-labels').appendChild(el);
      this.npcMeshes[npc.id] = { wrap, pos: pr.pos, label: el, npc };
      this.domLabels.push({ el, getPos: () => new THREE.Vector3(pr.pos[0], 2.15 * scale + 0.25, pr.pos[1]), maxDist: 18 });
    }
    return present;
  }

  _syncCoopChars() {
    const s = this.stateRef; if (!s || !this.zoneGroup || !this.currentZone) return;
    const zone = this.currentZone;
    for (const r of ROLE_ORDER) {
      if (r === this.localRole) continue;
      const p = s.players?.[r];
      const should = p && p.connected !== false && p.zone === zone;
      if (!should) {
        if (this.remoteChars[r]) {
          this.zoneGroup.remove(this.remoteChars[r].wrap);
          if (this.remoteChars[r].label) this.remoteChars[r].label.remove();
          this.domLabels = this.domLabels.filter((l) => l.el !== this.remoteChars[r].label);
          delete this.remoteChars[r];
        }
        continue;
      }
      if (!this.remoteChars[r]) {
        const wrap = this.makeCharacter(ROLES[r].model, { scale: 1 });
        wrap.position.set(p.x, 0, p.z); wrap.rotation.y = p.yaw ?? 0;
        wrap.userData.seed = Math.random() * 6.28;
        this.zoneGroup.add(wrap);
        const el = document.createElement('div'); el.className = 'world-label npc';
        el.innerHTML = `<i>◆</i><span>${escHtml(p.name)}</span>`;
        document.getElementById('world-labels').appendChild(el);
        const roleKey = r;
        this.domLabels.push({ el, getPos: () => new THREE.Vector3(this.remoteChars[roleKey].wrap.position.x, 2.32, this.remoteChars[roleKey].wrap.position.z), maxDist: 16 });
        this.remoteChars[r] = { wrap, label: el, targetX: p.x, targetZ: p.z, targetYaw: p.yaw ?? 0, moving: false };
      }
    }
  }

  // ───────────── Portals ─────────────
  portalBlockReason(portal, s) {
    if (s.phase !== 'playing') return '此刻无法离开。';
    if (s.hunt?.active && !BASEMENT_ZONES.includes(portal.to)) return '银链门已经封死。守夜人还在密仪厅里——先解开夜莺四音锁！';
    if (portal.requiresFlags && !portal.requiresFlags.every((f) => !!s.flags[f])) return portal.lockedText || '这扇门还锁着。';
    if (portal.requiresItems && !portal.requiresItems.every((i) => !!s.items[i])) return portal.lockedText || '还缺少钥匙。';
    if (portal.notDuringHunt && s.hunt?.active) return '追猎尚未结束，现在不能离开这里。';
    const acc = zoneAccess(s, portal.to);
    if (!acc.ok) return acc.reason;
    return '';
  }

  tryPortal(portal) {
    const s = this.stateRef;
    const reason = this.portalBlockReason(portal, s);
    if (reason) { audio.playSfx('puzzle_fail', 0.7); return { ok: false, error: reason }; }
    const target = portal.to;
    const sp = portal.spawn || [0, 0];
    audio.playSfx('door_creak', 0.55);
    zoneFade(() => {
      this.enterZone(target, sp, { yaw: portal.arriveYaw ?? Math.PI, camYaw: portal.camYaw ?? 0 });
      this.net.move({ zone: target, x: sp[0], z: sp[1], yaw: this.local.yaw });
    }, 240);
    return { ok: true };
  }

  correctZone(msg) {
    if (!msg || !msg.zone) return;
    if (msg.zone !== this.currentZone) this.enterZone(msg.zone, [msg.x ?? 0, msg.z ?? 0]);
    else { this.local.x = msg.x ?? this.local.x; this.local.z = msg.z ?? this.local.z; }
  }

  // ───────────── Interactions ─────────────
  getNearestInteraction() {
    const s = this.stateRef;
    if (!s || s.phase !== 'playing' || this.blocked) { this.currentInteract = null; return null; }
    const role = this.localRole;
    if (s.players?.[role]?.downed) { this.currentInteract = null; return null; }
    let best = null, bestD = 1e9;
    for (const it of this.interactables) {
      const d = Math.hypot(it.pos[0] - this.local.x, it.pos[1] - this.local.z);
      if (d <= it.radius && d < bestD) { bestD = d; best = it; }
    }
    // 倒地的队友优先于普通交互（如果足够近）
    for (const r of ROLE_ORDER) {
      if (r === role) continue;
      const p = s.players?.[r];
      if (!p || !p.downed || p.zone !== this.currentZone) continue;
      const d = Math.hypot(p.x - this.local.x, p.z - this.local.z);
      if (d <= 4.0 && d < bestD + 0.5) {
        best = { kind: 'revive', id: r, label: `救起 ${p.name}`, detail: `${ROLES[r].epithet} 倒在你面前 · E 施救`, pos: [p.x, p.z], radius: 4.0, data: { target: r } };
        bestD = Math.min(bestD, d);
      }
    }
    this.currentInteract = best;
    return best;
  }

  // ───────────── Frame update ─────────────
  update(dt) {
    if (!this.ready || !this.currentZone) return;
    dt = Math.min(dt, 0.05);
    this.time += dt;
    const s = this.stateRef;
    const role = this.localRole;
    const lp = s?.players?.[role];
    const playing = s?.phase === 'playing';
    const downed = !!lp?.downed;
    // 本地移动
    let moving = false, speed = 0;
    if (playing && !this.blocked && !downed) {
      const f = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
      const r = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
      if (f || r) {
        const fx = -Math.sin(this.camYaw), fz = -Math.cos(this.camYaw);
        const rx = Math.cos(this.camYaw), rz = -Math.sin(this.camYaw);
        let dx = fx * f + rx * r, dz = fz * f + rz * r;
        const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
        speed = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 6.2 : 4.25;
        const step = speed * dt;
        const nx = this.local.x + dx * step, nz = this.local.z + dz * step;
        this._resolveMove(nx, nz);
        const movedD = Math.hypot(this.local.x - (nx - dx * step), this.local.z - (nz - dz * step));
        if (movedD > 0.0005) {
          moving = true;
          const desiredYaw = Math.atan2(dx, dz);
          this.local.yaw = lerpAngle(this.local.yaw, desiredYaw, Math.min(1, dt * 14));
        } else speed = 0;
      }
    }
    this.moving = moving;
    if (this.localChar) {
      this.localChar.visible = true;
      this.localChar.position.set(this.local.x, 0, this.local.z);
      this.localChar.rotation.y = this.local.yaw;
      this._animateChar(this.localChar, dt, moving, speed, downed);
    }
    // 服务器同步
    this.netMoveTimer += dt;
    if (this.netMoveTimer > 0.095 && playing) {
      this.netMoveTimer = 0;
      this.net.move({ x: +this.local.x.toFixed(2), z: +this.local.z.toFixed(2), yaw: +this.local.yaw.toFixed(2) });
    }
    // 远程玩家
    this.coopCheckTimer += dt;
    if (this.coopCheckTimer > 0.35) { this.coopCheckTimer = 0; this._syncCoopChars(); }
    for (const [r, rc] of Object.entries(this.remoteChars)) {
      const p = s.players?.[r]; if (!p) continue;
      rc.targetX = p.x; rc.targetZ = p.z; rc.targetYaw = p.yaw ?? 0;
      const ox = rc.wrap.position.x, oz = rc.wrap.position.z;
      rc.wrap.position.x += (rc.targetX - ox) * Math.min(1, dt * 8);
      rc.wrap.position.z += (rc.targetZ - oz) * Math.min(1, dt * 8);
      const moved = Math.hypot(rc.wrap.position.x - ox, rc.wrap.position.z - oz) / Math.max(dt, 0.001);
      const md = Math.hypot(rc.targetX - rc.wrap.position.x, rc.targetZ - rc.wrap.position.z);
      rc.wrap.rotation.y = lerpAngle(rc.wrap.rotation.y, rc.targetYaw, Math.min(1, dt * 9));
      this._animateChar(rc.wrap, dt, md > 0.04, clamp(md * 2.2, 0, 6), !!p.downed);
    }
    // NPC 动画
    for (const [id, obj] of Object.entries(this.npcMeshes)) {
      const dx = this.local.x - obj.pos[0], dz = this.local.z - obj.pos[1];
      const dist = Math.hypot(dx, dz);
      if (dist < 6.5) obj.wrap.rotation.y = lerpAngle(obj.wrap.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 2.2));
      this._animateChar(obj.wrap, dt, false, 0, false);
    }
    // 守夜人
    this._tickWarden(dt, s, lp);
    // 火光与灯光闪烁
    for (const fl of this.flames) {
      const k = 1 + Math.sin(this.time * fl.speed + fl.phase) * 0.11 + Math.sin(this.time * fl.speed * 2.3 + fl.phase) * 0.05;
      fl.sprite.scale.set(fl.base * k, fl.base * (k + 0.1), 1);
      fl.sprite.material.opacity = fl.baseOpacity * (0.82 + 0.18 * Math.sin(this.time * fl.speed * 1.4 + fl.phase));
    }
    for (const l of this.flickerLights) {
      const k = 1 + Math.sin(this.time * l.speed + l.phase) * l.amp + Math.sin(this.time * l.speed * 2.1 + l.phase * 1.7) * l.amp * 0.4;
      l.light.intensity = l.base * k;
    }
    // 标记漂浮
    for (const m of this.markers) {
      m.position.y = m.userData.baseY + Math.sin(this.time * 1.8 + m.userData.phase) * 0.055;
      m.material.opacity = 0.74 + 0.22 * Math.sin(this.time * 2.3 + m.userData.phase);
    }
    // 动态机关（齿轮等）
    for (const a of this.zoneAnimated) { if (a.object) a.object.rotation[a.axis || 'z'] = (a.base || 0) + this.time * (a.speed || 0.4); }
    // 雨
    if (this.rain && this.rain.visible) {
      const arr = this.rain.geometry.attributes.position.array;
      const cx = this.camera.position.x, cz = this.camera.position.z;
      for (let i = 0; i < this.rainSeeds.length; i++) {
        const d = this.rainSeeds[i];
        d.y -= d.speed * dt;
        if (d.y < -0.5) { d.y = 12 + Math.random() * 5; d.x = (Math.random() - 0.5) * 28; d.z = (Math.random() - 0.5) * 28; }
        arr[i * 6] = cx + d.x; arr[i * 6 + 1] = d.y; arr[i * 6 + 2] = cz + d.z;
        arr[i * 6 + 3] = cx + d.x - 0.09; arr[i * 6 + 4] = d.y - d.len; arr[i * 6 + 5] = cz + d.z + 0.05;
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
    // 室外闪电
    if (this.exterior) {
      if (this.time > this.nextLightning && this.flash <= 0) {
        this.flash = 0.26 + Math.random() * 0.15;
        this.nextLightning = this.time + 9 + Math.random() * 15;
        setTimeout(() => audio.playSfx('thunder', 0.55 + Math.random() * 0.25), 500 + Math.random() * 900);
      }
      if (this.flash > 0) {
        this.flash -= dt;
        const flick = Math.max(0, this.flash) * (0.5 + Math.random() * 0.8) * 9;
        if (this.skyDirLight) this.skyDirLight.intensity = 1.2 + flick;
        if (this.skyMat) this.skyMat.uniforms.flash.value = Math.min(0.8, flick * 0.08);
      } else {
        if (this.skyDirLight) this.skyDirLight.intensity += (1.2 - this.skyDirLight.intensity) * Math.min(1, dt * 6);
        if (this.skyMat) this.skyMat.uniforms.flash.value *= Math.max(0, 1 - dt * 8);
      }
    }
    // 相机
    this._updateCamera(dt);
    // DOM 标签
    this._updateDomLabels();
    // 姿态与交互提示
    this.getNearestInteraction();
    if (this.gradePass) {
      this.gradePass.uniforms.time.value = this.time;
      const urgency = this._wardenProximity || 0;
      this.gradePass.uniforms.redPulse.value += ((s?.hunt?.active ? 0.12 + urgency * 0.45 : 0) - this.gradePass.uniforms.redPulse.value) * Math.min(1, dt * 4);
    }
  }

  _resolveMove(nx, nz) {
    const W = this.zoneData.size[0], D = this.zoneData.size[1];
    const r = 0.34;
    const minX = -W / 2 + 0.55, maxX = W / 2 - 0.55, minZ = -D / 2 + 0.55, maxZ = D / 2 - 0.55;
    const blocked = (x, z) => {
      for (const c of this.colliders) {
        if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) return true;
      }
      return false;
    };
    let tx = clamp(nx, minX, maxX), tz = clamp(nz, minZ, maxZ);
    if (!blocked(tx, this.local.z)) this.local.x = tx;
    if (!blocked(this.local.x, tz)) this.local.z = tz;
  }

  _updateCamera(dt) {
    const target = new THREE.Vector3(this.local.x, 1.42, this.local.z);
    const cp = Math.cos(this.camPitch);
    const dist = this.camDist;
    const distH = cp * dist;
    let dx = Math.sin(this.camYaw) * distH, dz = Math.cos(this.camYaw) * distH;
    let v = Math.sin(this.camPitch) * dist + 0.28;
    if (!this.exterior) {
      const W = this.zoneData.size[0], D = this.zoneData.size[1];
      // 镜头贴墙时的“剖面式”处理：让挡住镜头的那一侧墙面暂时隐形，把完整房间收入镜头
      const cx = target.x + dx, cz = target.z + dz;
      const wm = this.wallMeshes;
      if (wm) {
        const margin = 0.10;
        const outsideS = cz > D / 2 - margin, outsideN = cz < -D / 2 + margin;
        const outsideE = cx > W / 2 - margin, outsideW = cx < -W / 2 + margin;
        wm.s.visible = !outsideS; wm.n.visible = !outsideN; wm.e.visible = !outsideE; wm.w.visible = !outsideW;
        for (const o of this.wallSideObjects) {
          const side = o.userData.wallSide;
          if (!side) continue;
          o.visible = !((outsideS && side === 's') || (outsideN && side === 'n') || (outsideE && side === 'e') || (outsideW && side === 'w'));
        }
      }
      const ceilH = this.zoneData.id === 'hall' ? 7.0 : Math.max(2.8, (this.roomCeil || 4.0) - 0.3);
      v = Math.min(v, Math.max(1.2, ceilH - target.y));
    }
    const finalPos = new THREE.Vector3(target.x + dx, target.y + v, target.z + dz);
    this.camera.position.lerp(finalPos, Math.min(1, dt * 10));
    const look = target.clone(); look.y += 0.15;
    this.camera.lookAt(look);
  }

  _updateDomLabels() {
    const w = this.w || window.innerWidth, h = this.h || window.innerHeight;
    for (const l of this.domLabels) {
      const wp = l.getPos();
      const dist = Math.hypot(wp.x - this.local.x, wp.z - this.local.z);
      if (dist > l.maxDist) { l.el.style.opacity = '0'; continue; }
      const v = wp.clone().project(this.camera);
      if (v.z > 1 || v.z < -1) { l.el.style.opacity = '0'; continue; }
      l.el.style.left = `${(v.x * 0.5 + 0.5) * w}px`;
      l.el.style.top = `${(-v.y * 0.5 + 0.5) * h}px`;
      l.el.style.opacity = String(clamp(1.15 - dist / l.maxDist, 0.15, 0.95) * (this.blocked ? 0.3 : 1));
    }
  }

  _tickWarden(dt, s, lp) {
    const h = s?.hunt;
    const show = !!(h?.active && h.warden && h.warden.zone === this.currentZone);
    if (!show) {
      if (this.wardenMesh) this.wardenMesh.visible = false;
      if (this.wardenLight) this.wardenLight.intensity = 0;
      this._wardenProximity = 0;
      return;
    }
    if (!this.wardenMesh) {
      this.wardenMesh = this.makeCharacter('char_warden', { scale: 1.24 });
      this.wardenMesh.userData.seed = 1.2;
      this.zoneGroup.add(this.wardenMesh);
      this.wardenLight = new THREE.PointLight(0xb01c2c, 16, 8.5, 2.0);
      this.wardenLight.position.set(0, 1.6, 0); this.wardenMesh.add(this.wardenLight);
    }
    const w = h.warden;
    this.wardenMesh.visible = true;
    const stunned = w.stunnedUntil > Date.now();
    const dormant = w.dormantUntil > Date.now();
    const dx = this.local.x - w.x, dz = this.local.z - w.z; const d = Math.hypot(dx, dz) || 0.001;
    this.wardenMesh.position.set(w.x, 0, w.z);
    this.wardenMesh.rotation.y = Math.atan2(dx, dz);
    const isWind = h.windup && h.windup.target === this.localRole;
    this._wardenProximity = clamp(1 - d / 9, 0, 1);
    if (this.wardenLight) this.wardenLight.intensity = dormant ? 2 : (stunned ? 5 : 15 + Math.sin(this.time * 7) * 4);
    const rig = this.wardenMesh.userData.rig;
    const sway = Math.sin(this.time * (dormant ? 0.8 : 2.4)) * 0.08;
    if (rig) {
      const armBase = isWind ? -1.05 : (stunned ? 0.2 : -0.25);
      if (rig.ArmL) { rig.ArmL.rotation.x += (armBase - rig.ArmL.rotation.x) * Math.min(1, dt * 7); rig.ArmL.rotation.z = 0.12 + sway; }
      if (rig.ArmR) { rig.ArmR.rotation.x += (armBase - rig.ArmR.rotation.x) * Math.min(1, dt * 7); rig.ArmR.rotation.z = -0.12 - sway; }
      if (rig.Body) rig.Body.position.y = Math.sin(this.time * 2.1) * 0.025;
      const root = rig.root;
      if (dormant) { root.position.y = -0.3; root.rotation.z = 0.12; this.wardenMesh.visible = true; this.wardenMesh.scale.setScalar(0.96); }
      else if (stunned) { root.position.y = 0.0; root.rotation.z = 0.16 * Math.sin(this.time * 12); this.wardenMesh.scale.setScalar(1.0); }
      else { root.position.y = 0; root.rotation.z = 0; this.wardenMesh.scale.setScalar(1.0); }
    }
    // 雨/雾外的红色尘光
    if (this.wardenLight) {
      const fl = this.addWardenFlame ? null : null;
    }
  }

  // 每帧渲染
  render() {
    if (!this.ready) return;
    if (this.composer && this.profile.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
  }
}
