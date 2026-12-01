// Emberfall Rush — the things that live in the arena: the lantern keeper,
// the three ember foes plus the Warden, shots, pickups, sparks and score popups.
// Each kind is a plain object made by a factory; update logic lives in world.js.

import { ENEMY_KINDS, PLAYER, PICKUPS } from './config.js';

export function makePlayer() {
  return {
    kind: 'player',
    x: 480, y: 300,
    vx: 0, vy: 0,
    radius: PLAYER.radius,
    hp: PLAYER.maxHp,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashX: 0, dashY: 1,
    invuln: 0,
    spreadTimer: 0,
    aimX: 480, aimY: 200,
    trail: 0,
  };
}

let nextId = 1;

export function makeEnemy(kind, x, y, wave) {
  const base = ENEMY_KINDS[kind];
  const hpBoost = kind === 'warden' ? 0 : Math.floor((wave - 1) / 3);
  return {
    id: nextId++,
    kind,
    x, y,
    vx: 0, vy: 0,
    radius: base.radius,
    hp: base.hp + hpBoost,
    maxHp: base.hp + hpBoost,
    speed: base.speed + wave * 3,
    score: base.score,
    shootTimer: base.shootInterval ? base.shootInterval * (0.7 + Math.random() * 0.6) : 0,
    touchTimer: 0,
    wobble: Math.random() * Math.PI * 2,
    flash: 0,
  };
}

export function makeBullet(x, y, angle, speed) {
  return {
    kind: 'bullet',
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: PLAYER.bulletRadius,
    life: 1.1,
  };
}

export function makeOrb(x, y, angle) {
  return {
    kind: 'orb',
    x, y,
    vx: Math.cos(angle) * ENEMY_KINDS.spitter.orbSpeed,
    vy: Math.sin(angle) * ENEMY_KINDS.spitter.orbSpeed,
    radius: 7,
    life: 4,
  };
}

export function makePickup(x, y, type) {
  return {
    kind: 'pickup',
    type, // 'shard' | 'heart' | 'spread' | 'shield'
    x, y,
    vx: 0, vy: 0,
    radius: 11,
    life: 12,
    bob: Math.random() * Math.PI * 2,
  };
}

export function rollPickup(x, y) {
  if (Math.random() > PICKUPS.dropChance) return null;
  const r = Math.random();
  if (r < PICKUPS.heartChance) return makePickup(x, y, 'heart');
  if (r < PICKUPS.heartChance + PICKUPS.spreadChance) return makePickup(x, y, 'spread');
  if (r < PICKUPS.heartChance + PICKUPS.spreadChance + 0.18) return makePickup(x, y, 'shield');
  return makePickup(x, y, 'shard');
}

export function makeParticle(x, y, color, count, speed, life) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    out.push({
      kind: 'particle',
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      radius: 1 + Math.random() * 2.5,
      color,
      life: life * (0.6 + Math.random() * 0.4),
      maxLife: life,
    });
  }
  return out;
}

export function makeFloatText(x, y, text, color) {
  return { kind: 'float', x, y, text, color, life: 0.9, maxLife: 0.9 };
}
