// Emberfall Rush — tuning numbers and palette in one place.
// Every other module reads from here so a balance change is a one-line edit.

export const VIEW = { width: 960, height: 540 };

export const PALETTE = {
  bgTop: '#0a0c1e',
  bgBottom: '#141030',
  grid: 'rgba(120, 130, 255, 0.07)',
  star: '#cfd6ff',
  ember: '#ffb347',
  emberHot: '#ff7b2f',
  cyan: '#4de3ff',
  mint: '#7dffb0',
  rose: '#ff5d7a',
  violet: '#b388ff',
  gold: '#ffd75e',
  text: '#f4f1ff',
  dim: '#9aa0c3',
};

export const PLAYER = {
  radius: 14,
  speed: 265,
  maxHp: 3,
  fireInterval: 0.16,
  bulletSpeed: 540,
  bulletRadius: 5,
  dashSpeed: 720,
  dashTime: 0.16,
  dashCooldown: 1.15,
  hurtInvuln: 1.1,
};

export const COMBO = { window: 3.0, maxMult: 5 };

export const WAVES = {
  // Wave n (1-based) spawns base + step * n foes, then a Warden on wave 5.
  base: 4,
  step: 2,
  bossWave: 5,
  spawnInterval: 0.85,
  betweenWaves: 2.2,
};

export const ENEMY_KINDS = {
  drifter: { hp: 1, speed: 72, radius: 13, score: 50, color: '#ff7b2f' },
  spitter: { hp: 2, speed: 58, radius: 14, score: 90, color: '#b388ff', shootInterval: 2.3, orbSpeed: 150 },
  brute: { hp: 6, speed: 52, radius: 22, score: 200, color: '#ff5d7a' },
  warden: { hp: 46, speed: 42, radius: 38, score: 1500, color: '#ffd75e' },
};

export const PICKUPS = {
  dropChance: 0.18,
  heartChance: 0.16,
  spreadChance: 0.42,
  spreadTime: 10,
  magnetRadius: 130,
};

// Small deterministic RNG (mulberry32) so screenshot scenes are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}
