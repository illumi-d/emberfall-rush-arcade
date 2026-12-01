// Emberfall Rush — the game itself: states, waves, movement, collisions,
// scoring and combos. Rendering lives in render.js; this file only moves
// numbers around, so it can be reasoned about without a canvas.

import { VIEW, PLAYER, WAVES, COMBO, PICKUPS, ENEMY_KINDS, clamp, dist2 } from './config.js';
import { makePlayer, makeEnemy, makeBullet, makeOrb, makePickup, rollPickup, makeParticle, makeFloatText } from './entities.js';

export const BEST_KEY = 'emberfall-rush-best';

export function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(score) {
  try {
    if (score > loadBest()) window.localStorage.setItem(BEST_KEY, String(score));
  } catch { /* storage unavailable: best score just does not persist */ }
}

export class World {
  constructor(sound) {
    this.sound = sound;
    this.state = 'title'; // title | play | pause | victory | over
    this.best = loadBest();
    this.resetRun();
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      this.stars.push({
        x: Math.random() * VIEW.width,
        y: Math.random() * VIEW.height,
        r: 0.5 + Math.random() * 1.4,
        tw: Math.random() * Math.PI * 2,
      });
    }
    this.shake = 0;
    this.banner = '';
    this.bannerTimer = 0;
    this.time = 0;
  }

  resetRun() {
    this.player = makePlayer();
    this.enemies = [];
    this.bullets = [];
    this.orbs = [];
    this.pickups = [];
    this.particles = [];
    this.floats = [];
    this.score = 0;
    this.kills = 0;
    this.wave = 0;
    this.waveLeft = 0;
    this.spawnTimer = 0;
    this.betweenTimer = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.mult = 1;
    this.runTime = 0;
    this.shield = false;
    this.banner = '';
    this.bannerTimer = 0;
    this.shake = 0;
  }

  startGame() {
    this.resetRun();
    this.state = 'play';
    this.nextWave();
    this.sound.stopDrone();
    this.sound.wave();
  }

  nextWave() {
    this.wave += 1;
    const isBoss = this.wave === WAVES.bossWave;
    this.waveLeft = isBoss ? 1 : WAVES.base + WAVES.step * this.wave;
    this.spawnTimer = 0.4;
    this.betweenTimer = 0;
    this.banner = isBoss ? 'THE WARDEN AWAKENS' : `WAVE ${this.wave}`;
    this.bannerTimer = 2.0;
    if (isBoss) {
      this.enemies.push(makeEnemy('warden', VIEW.width / 2, -50, this.wave));
      this.waveLeft = 0; // boss counts as the whole wave
    }
  }

  spawnOne() {
    const edge = Math.floor(Math.random() * 4);
    let x;
    let y;
    if (edge === 0) { x = Math.random() * VIEW.width; y = -24; }
    else if (edge === 1) { x = VIEW.width + 24; y = Math.random() * VIEW.height; }
    else if (edge === 2) { x = Math.random() * VIEW.width; y = VIEW.height + 24; }
    else { x = -24; y = Math.random() * VIEW.height; }
    let kind = 'drifter';
    const r = Math.random();
    if (this.wave >= 2 && r < 0.3) kind = 'spitter';
    else if (this.wave >= 3 && r < 0.5) kind = 'brute';
    this.enemies.push(makeEnemy(kind, x, y, this.wave));
    this.waveLeft -= 1;
  }

  addScore(base, x, y) {
    const gained = base * this.mult;
    this.score += gained;
    this.floats.push(makeFloatText(x, y, `+${gained}`, this.mult > 1 ? '#ffd75e' : '#f4f1ff'));
  }

  bumpCombo() {
    this.combo += 1;
    this.comboTimer = COMBO.window;
    this.mult = Math.min(COMBO.maxMult, 1 + Math.floor(this.combo / 4));
  }

  killEnemy(e, index) {
    this.enemies.splice(index, 1);
    this.kills += 1;
    this.bumpCombo();
    this.addScore(e.score, e.x, e.y);
    this.particles.push(...makeParticle(e.x, e.y, ENEMY_KINDS[e.kind].color, e.kind === 'warden' ? 46 : 16, 190, 0.6));
    this.sound.kill();
    this.shake = Math.max(this.shake, e.kind === 'warden' ? 14 : 5);
    const drop = rollPickup(e.x, e.y);
    if (drop) this.pickups.push(drop);
    if (e.kind === 'warden') {
      this.state = 'victory';
      saveBest(this.score);
      this.best = Math.max(this.best, this.score);
      this.sound.victory();
    }
  }

  hurtPlayer() {
    const p = this.player;
    if (p.invuln > 0 || this.state !== 'play') return;
    if (this.shield) {
      this.shield = false;
      p.invuln = 1.0;
      this.particles.push(...makeParticle(p.x, p.y, '#4de3ff', 22, 220, 0.5));
      this.floats.push(makeFloatText(p.x, p.y - 24, 'SHIELD!', '#4de3ff'));
      this.sound.hit();
      return;
    }
    p.hp -= 1;
    p.invuln = PLAYER.hurtInvuln;
    this.combo = 0;
    this.mult = 1;
    this.shake = 12;
    this.particles.push(...makeParticle(p.x, p.y, '#ff5d7a', 26, 240, 0.6));
    this.sound.hurt();
    if (p.hp <= 0) {
      this.state = 'over';
      saveBest(this.score);
      this.best = Math.max(this.best, this.score);
      this.sound.gameOver();
    }
  }

  update(dt, input) {
    this.time += dt;
    for (const s of this.stars) s.tw += dt * 2;
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);

    // Particles and floating text drift on every screen, so end screens feel alive.
    this.updateParticles(dt);

    if (this.state === 'title') {
      this.sound.startDrone();
      // A few drifters wander behind the title for atmosphere.
      if (this.enemies.length < 5 && Math.random() < dt * 0.8) {
        this.enemies.push(makeEnemy('drifter', Math.random() * VIEW.width, -24, 1));
      }
      for (const e of this.enemies) {
        e.y += 26 * dt;
        e.wobble += dt;
      }
      this.enemies = this.enemies.filter((e) => e.y < VIEW.height + 40);
      return;
    }
    if (this.state !== 'play') return;

    this.runTime += dt;
    const p = this.player;

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) { this.combo = 0; this.mult = 1; }
    }
    if (p.invuln > 0) p.invuln -= dt;
    if (p.spreadTimer > 0) p.spreadTimer -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;

    // --- movement + dash ---
    const mv = input.moveVector();
    p.aimX = input.mouseX;
    p.aimY = input.mouseY;
    if (input.wasPressed('shift') && p.dashCooldown <= 0 && (mv.x !== 0 || mv.y !== 0)) {
      p.dashTimer = PLAYER.dashTime;
      p.dashCooldown = PLAYER.dashCooldown;
      p.dashX = mv.x;
      p.dashY = mv.y;
      this.sound.dash();
      this.particles.push(...makeParticle(p.x, p.y, '#4de3ff', 10, 140, 0.35));
    }
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.x += p.dashX * PLAYER.dashSpeed * dt;
      p.y += p.dashY * PLAYER.dashSpeed * dt;
      p.invuln = Math.max(p.invuln, 0.12);
    } else {
      p.x += mv.x * PLAYER.speed * dt;
      p.y += mv.y * PLAYER.speed * dt;
    }
    p.x = clamp(p.x, PLAYER.radius, VIEW.width - PLAYER.radius);
    p.y = clamp(p.y, PLAYER.radius, VIEW.height - PLAYER.radius);
    p.trail += dt;
    if (p.trail > 0.05 && (mv.x !== 0 || mv.y !== 0)) {
      p.trail = 0;
      this.particles.push(...makeParticle(p.x, p.y, '#ffb347', 1, 30, 0.3));
    }

    // --- firing: hold mouse or Space, toward the mouse (or nearest foe) ---
    p.fireTimer -= dt;
    const firing = input.mouseDown || input.down(' ');
    if (firing && p.fireTimer <= 0) {
      p.fireTimer = PLAYER.fireInterval;
      let angle = Math.atan2(p.aimY - p.y, p.aimX - p.x);
      if (!input.mouseSeen) {
        const near = this.nearestEnemy(p.x, p.y);
        if (near) angle = Math.atan2(near.y - p.y, near.x - p.x);
      }
      const shots = p.spreadTimer > 0 ? [-0.22, 0, 0.22] : [0];
      for (const off of shots) {
        this.bullets.push(makeBullet(
          p.x + Math.cos(angle) * 18,
          p.y + Math.sin(angle) * 18,
          angle + off,
          PLAYER.bulletSpeed,
        ));
      }
      this.sound.shoot();
    }

    // --- spawning ---
    if (this.waveLeft > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = WAVES.spawnInterval;
        this.spawnOne();
      }
    } else if (this.enemies.length === 0 && this.state === 'play') {
      this.betweenTimer += dt;
      if (this.betweenTimer >= WAVES.betweenWaves) {
        this.score += 100 * this.wave;
        this.floats.push(makeFloatText(VIEW.width / 2, 120, `WAVE BONUS +${100 * this.wave}`, '#ffd75e'));
        if (this.wave >= WAVES.bossWave) {
          // Boss already handled victory in killEnemy; this is unreachable, kept as a guard.
          this.state = 'victory';
        } else {
          this.nextWave();
          this.sound.wave();
        }
      }
    }

    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updateOrbs(dt);
    this.updatePickups(dt, p);
  }

  nearestEnemy(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const e of this.enemies) {
      const d = dist2(x, y, e.x, e.y);
      if (d < bestD) { bestD = d; best = e; }
    }
    return best;
  }

  updateEnemies(dt) {
    const p = this.player;
    for (const e of this.enemies) {
      e.flash = Math.max(0, e.flash - dt * 6);
      e.wobble += dt * 2;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (e.kind === 'spitter') {
        // Keep a ring's distance, strafe slowly, and shoot.
        const want = 230;
        const dir = d > want ? 1 : -0.7;
        e.x += (dx / d) * e.speed * dir * dt + Math.cos(e.wobble) * 12 * dt;
        e.y += (dy / d) * e.speed * dir * dt + Math.sin(e.wobble) * 12 * dt;
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && d < 520) {
          e.shootTimer = ENEMY_KINDS.spitter.shootInterval;
          this.orbs.push(makeOrb(e.x, e.y, Math.atan2(dy, dx)));
          this.sound.tone(240, 0.12, 'square', 0.06, 120);
        }
      } else if (e.kind === 'warden') {
        e.x += (dx / d) * e.speed * dt;
        e.y += (dy / d) * e.speed * dt;
        e.shootTimer -= dt;
        if (e.shootTimer <= 0) {
          e.shootTimer = 1.6;
          for (let i = 0; i < 8; i++) {
            this.orbs.push(makeOrb(e.x, e.y, (i / 8) * Math.PI * 2 + e.wobble * 0.2));
          }
          this.sound.tone(180, 0.2, 'sawtooth', 0.1, 70);
        }
        // The Warden sheds drifters while it lives.
        if (Math.random() < dt * 0.35 && this.enemies.length < 14) {
          this.enemies.push(makeEnemy('drifter', e.x, e.y, this.wave));
        }
      } else {
        e.x += (dx / d) * e.speed * dt;
        e.y += (dy / d) * e.speed * dt;
      }
      // Touching a foe hurts.
      if (dist2(e.x, e.y, p.x, p.y) < (e.radius + p.radius - 3) * (e.radius + p.radius - 3)) {
        this.hurtPlayer();
      }
    }
  }

  updateBullets(dt) {
    const p = this.player;
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > VIEW.width + 20 || b.y < -20 || b.y > VIEW.height + 20) {
        this.bullets.splice(i, 1);
        continue;
      }
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        const rr = e.radius + b.radius;
        if (dist2(b.x, b.y, e.x, e.y) < rr * rr) {
          this.bullets.splice(i, 1);
          e.hp -= 1;
          e.flash = 1;
          this.particles.push(...makeParticle(b.x, b.y, '#ffd75e', 5, 130, 0.3));
          this.sound.hit();
          if (e.hp <= 0) this.killEnemy(e, j);
          break;
        }
      }
    }
  }

  updateOrbs(dt) {
    const p = this.player;
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.life -= dt;
      if (o.life <= 0 || o.x < -20 || o.x > VIEW.width + 20 || o.y < -20 || o.y > VIEW.height + 20) {
        this.orbs.splice(i, 1);
        continue;
      }
      const rr = o.radius + p.radius - 4;
      if (dist2(o.x, o.y, p.x, p.y) < rr * rr) {
        this.orbs.splice(i, 1);
        this.hurtPlayer();
      }
    }
  }

  updatePickups(dt, p) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      pk.bob += dt * 4;
      if (pk.life <= 0) { this.pickups.splice(i, 1); continue; }
      const d = Math.hypot(p.x - pk.x, p.y - pk.y) || 1;
      if (d < PICKUPS.magnetRadius) {
        pk.x += ((p.x - pk.x) / d) * 190 * dt;
        pk.y += ((p.y - pk.y) / d) * 190 * dt;
      }
      const rr = pk.radius + p.radius;
      if (d < rr) {
        this.pickups.splice(i, 1);
        this.applyPickup(pk);
      }
    }
  }

  applyPickup(pk) {
    const p = this.player;
    if (pk.type === 'shard') {
      this.addScore(25, pk.x, pk.y);
    } else if (pk.type === 'heart') {
      p.hp = Math.min(PLAYER.maxHp, p.hp + 1);
      this.floats.push(makeFloatText(pk.x, pk.y - 16, '+1 HEART', '#7dffb0'));
    } else if (pk.type === 'spread') {
      p.spreadTimer = PICKUPS.spreadTime;
      this.floats.push(makeFloatText(pk.x, pk.y - 16, 'TRIPLE SHOT!', '#4de3ff'));
    } else if (pk.type === 'shield') {
      this.shield = true;
      this.floats.push(makeFloatText(pk.x, pk.y - 16, 'SHIELD UP', '#4de3ff'));
    }
    this.particles.push(...makeParticle(pk.x, pk.y, '#ffd75e', 12, 150, 0.4));
    this.sound.pickup();
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.98;
      pt.vy *= 0.98;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.y -= 34 * dt;
      f.life -= dt;
      if (f.life <= 0) this.floats.splice(i, 1);
    }
  }
}
