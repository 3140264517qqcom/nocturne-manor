// 性能基线/回归测量：真实 Chromium + WebGL，统计多个地点的帧时间、Draw Call、三角面与后处理负担。
// 用法：node tools/profile_perf.mjs [rtx|intel|both] [outfile]
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const mode = process.argv[2] || 'both';
const outFile = process.argv[3] || `downloads/perf_profile_${Date.now()}.json`;
const URL_BASE = process.env.GAME_URL || 'http://127.0.0.1:8787';
const ZONES = ['forecourt', 'hall', 'village_square', 'gallery', 'church', 'cellar', 'crypt', 'bell_tower'];
const gpuFlag = { rtx: '--force_high_performance_gpu', intel: null };
const which = mode === 'both' ? ['rtx', 'intel'] : [mode];

function stats(ms) {
  const a = ms.slice().sort((x, y) => x - y);
  const sum = a.reduce((s, v) => s + v, 0);
  const q = (p) => a[Math.min(a.length - 1, Math.floor(a.length * p))] || 0;
  return { fps: a.length ? +(1000 / (sum / a.length)).toFixed(1) : 0, avgMs: +(sum / (a.length || 1)).toFixed(2), p50: +q(0.5).toFixed(2), p95: +q(0.95).toFixed(2), maxMs: +a[a.length - 1].toFixed(2), frames: a.length };
}

const result = { when: new Date().toISOString(), viewport: { width: 1920, height: 1080 }, mode, runs: [] };
for (const gpu of which) {
  const args = ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--enable-webgl', '--no-sandbox', '--disable-gpu-sandbox', '--window-size=1920,1080'];
  if (gpuFlag[gpu]) args.push(gpuFlag[gpu]);
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const logs = [];
  page.on('pageerror', (e) => logs.push(e.message));
  await page.goto(`${URL_BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => document.querySelector('#loading-screen')?.classList.contains('hidden'), null, { timeout: 90000 });
  const rendererName = await page.evaluate(() => { const c = document.createElement('canvas'); const gl = c.getContext('webgl2'); const e = gl?.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; });
  console.log(`\n=== ${gpu.toUpperCase()}: ${rendererName} ===`);
  await page.click('#btn-quick-solo');
  await page.waitForFunction(() => document.querySelector('#app')?.dataset.screen === 'game', null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  const run = { gpu, rendererName, zones: [], logs };
  for (const zone of ZONES) {
    if (zone !== 'forecourt') {
      await page.evaluate((z) => { const w = window.__NOCTURNE__.world; w.enterZone(z, null, { camYaw: 0 }); document.querySelectorAll('#toasts .toast').forEach((e) => e.remove()); }, zone);
    }
    await page.waitForTimeout(800);
    const m = await page.evaluate(() => new Promise((resolve) => {
      const w = window.__NOCTURNE__.world; const intervals = []; let last = performance.now(); const start = last;
      function f(t) { intervals.push(t - last); last = t; if (t - start < 2600) requestAnimationFrame(f); else {
        intervals.shift();
        // 用最后一次 render 后的 renderer.info（完整帧的 calls 包括 composer 的多个 pass，我们另做一次直接 render 来取基础场景的 calls）
        w.render();
        const info = w.renderer.info;
        const baseCalls = info.render.calls, baseTris = info.render.triangles;
        const lights = []; w.zoneGroup.traverse((o) => { if (o.isLight) lights.push({ type: o.type, castShadow: !!o.castShadow, intensity: o.intensity, shadowMap: o.shadow ? o.shadow.mapSize.x : 0 }); });
        const mats = new Set(); let meshes = 0, opaqueMeshes = 0, transparentMeshes = 0, spriteCount = 0, pointsCount = 0;
        w.zoneGroup.traverse((o) => { if (o.isMesh) { meshes++; if (o.material) { if (Array.isArray(o.material)) o.material.forEach((mm) => mats.add(mm.uuid)); else mats.add(o.material.uuid); } if (o.material?.transparent) transparentMeshes++; else opaqueMeshes++; } else if (o.isSprite) spriteCount++; else if (o.isPoints) pointsCount++; });
        resolve({
          zone: w.currentZone, intervals,
          composer: !!w.composer, pixelRatio: w.renderer.getPixelRatio(), canvas: [w.renderer.domElement.width, w.renderer.domElement.height],
          baseCalls, baseTris, lights: lights.length, shadowLights: lights.filter((l) => l.castShadow).length,
          lightDetails: lights, materials: mats.size, meshes, opaqueMeshes, transparentMeshes, spriteCount, pointsCount,
          programs: w.renderer.info.programs?.length || 0, geometries: w.renderer.info.memory.geometries, textures: w.renderer.info.memory.textures,
          bloom: w.bloomPass ? { strength: w.bloomPass.strength, radius: w.bloomPass.radius, threshold: w.bloomPass.threshold } : null,
          occluders: w.occluders?.length, domLabels: w.domLabels?.length,
        });
      } }
      requestAnimationFrame(f);
    }));
    const s = stats(m.intervals);
    const out = { zone: m.zone, ...s, baseCalls: m.baseCalls, baseTris: m.baseTris, lights: m.lights, shadowLights: m.shadowLights, materials: m.materials, meshes: m.meshes, transparentMeshes: m.transparentMeshes, spriteCount: m.spriteCount, pointsCount: m.pointsCount, canvas: m.canvas, pixelRatio: m.pixelRatio, composer: m.composer, programs: m.programs, geometries: m.geometries, textures: m.textures, lightDetails: m.lightDetails };
    run.zones.push(out);
    console.log(`${zone.padEnd(14)} fps ${String(s.fps).padStart(5)}  avg ${String(s.avgMs).padStart(6)}ms  p95 ${String(s.p95).padStart(6)}ms  calls ${String(m.baseCalls).padStart(4)}  tris ${String(m.baseTris).padStart(7)}  meshes ${String(m.meshes).padStart(4)}  lights ${m.lights} (shadow ${m.shadowLights})  mats ${m.materials}`);
  }
  result.runs.push(run);
  await browser.close();
}
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
console.log('\nSaved', outFile);
