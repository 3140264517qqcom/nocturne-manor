export * from './characters.js';
export * from './zones.js';
export * from './documents.js';
export * from './puzzles.js';
export * from './npcs.js';
export * from './finale.js';
export * from './items.js';

import { DOCUMENTS } from './documents.js';
import { PUZZLES } from './puzzles.js';
import { NPCS, NPC_ORDER } from './npcs.js';
import { ROLES, ROLE_ORDER } from './characters.js';

export const DOC_BY_ID = Object.fromEntries(DOCUMENTS.map((d) => [d.id, d]));
export const PUZZLE_LIST = Object.values(PUZZLES);
export const ROLE_LIST = ROLE_ORDER.map((id) => ROLES[id]);
export const NPC_LIST = NPC_ORDER.map((id) => NPCS[id]);

// 游戏时钟：23:47 开场，每 30 秒现实时间推进 1 分钟（到 06:00 为止）。
export function gameClock(state) {
  const started = state?.startedAt || Date.now();
  const mins = Math.min(400, Math.floor((Date.now() - started) / 30000));
  const total = 23 * 60 + 47 + mins;
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function gameDateLine(state) {
  return `霜月十七日 · ${gameClock(state)}`;
}
