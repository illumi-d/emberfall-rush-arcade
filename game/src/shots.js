// Emberfall Rush — deterministic screenshot scenes. A shot URL looks like
//   game/index.html?shot=play&seed=1
// The scene is built from a seeded RNG at a fixed simulated moment, drawn
// once, and window.__shotReady is set so a headless browser knows the frame
// is final. Nothing here runs the live game loop.

import { VIEW, mulberry32 } from './config.js';
import { makeEnemy, makeBullet, makeOrb, makePickup, makeParticle, makeFloatText } from './entities.js';

function place(rng, list, x, y) {
  list.push({ x, y });
  return list;
}

// Build the exact world state a named shot shows. `world` is a real World
// instance; this only arranges its pieces, it never starts the loop.
export function buildShot(world, name, seed) {
  const rng = mulberry32(seed || 1);
  const p = world.player;

  if (name === 'start') {
    world.state = 'title';
    world.best = 2480;
    world.enemies = [];
    const spots = [[180, 420], [760, 130], [820, 420], [120, 150], [640, 90]];
    for (const [x, y] of spots) {
      const e = makeEnemy('drifter', x, y, 1);
      e.y = y;
      world.enemies.push(e);
    }
    return;
  }

  if (name === 'victory') {
    world.state = 'victory';
    world.score = 9840;
    world.kills = 87;
    world.wave = 5;
    world.runTime = 283;
    world.best = 9840;
    world.mult = 5;
    world.enemies = [];
    world.particles.push(...makeParticle(480, 240, '#ffd75e', 40, 200, 1.2));
    world.particles.push(...makeParticle(300, 300, '#ffb347', 24, 160, 1.0));
    world.particles.push(...makeParticle(660, 300, '#4de3ff', 24, 160, 1.0));
    return;
  }

  if (name === 'over') {
    world.state = 'over';
    world.score = 3420;
    world.kills = 41;
    world.wave = 4;
    world.runTime = 196;
    world.best = 3420;
    world.mult = 2;
    p.hp = 0;
    world.enemies = [];
    for (let i = 0; i < 4; i++) {
      const e = makeEnemy(i % 2 ? 'spitter' : 'drifter', 180 + i * 180, 130 + (i % 2) * 60, 4);
      world.enemies.push(e);
    }
    world.particles.push(...makeParticle(480, 300, '#ff5d7a', 30, 200, 1.0));
    return;
  }

  // Default: 'play' — a busy wave-3 moment with HUD, combo and pickups.
  world.state = 'play';
  world.wave = 3;
  world.score = 1240;
  world.kills = 23;
  world.runTime = 74;
  world.best = 2480;
  world.combo = 9;
  world.mult = 3;
  world.comboTimer = 2.1;
  world.banner = '';
  world.bannerTimer = 0;
  p.x = 380;
  p.y = 320;
  p.hp = 3;
  p.aimX = 640;
  p.aimY = 210;
  p.spreadTimer = 6;
  world.shield = true;

  const foes = [
    ['drifter', 640, 210], ['drifter', 700, 260], ['drifter', 560, 150],
    ['spitter', 780, 140], ['brute', 830, 330], ['drifter', 240, 160],
  ];
  world.enemies = foes.map(([kind, x, y]) => makeEnemy(kind, x, y, 3));
  world.bullets = [
    makeBullet(430, 300, -0.5, 540),
    makeBullet(460, 285, -0.42, 540),
    makeBullet(415, 315, -0.58, 540),
  ];
  for (const b of world.bullets) { b.x += 60; b.y -= 28; }
  world.orbs = [makeOrb(740, 180, 2.6)];
  world.pickups = [makePickup(520, 380, 'shard'), makePickup(300, 420, 'heart')];
  world.particles.push(...makeParticle(640, 210, '#ff7b2f', 14, 170, 0.7));
  world.particles.push(...makeParticle(520, 380, '#ffd75e', 8, 120, 0.6));
  world.floats.push(makeFloatText(640, 180, '+150', '#ffd75e'));
  world.floats.push(makeFloatText(300, 400, '+1 HEART', '#7dffb0'));
  void rng;
  void place;
  void VIEW;
}
