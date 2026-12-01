// Emberfall Rush — everything the player sees. Canvas 2D only, no images:
// the art is drawn shapes, glow and a starfield, so the game has no assets
// to load and its screenshots are renders of this file's code.

import { VIEW, PALETTE, PLAYER, ENEMY_KINDS } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(world, input) {
    const ctx = this.ctx;
    ctx.save();
    if (world.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    this.drawBackground(world);
    this.drawPickups(world);
    this.drawEnemies(world);
    this.drawBullets(world);
    this.drawOrbs(world);
    this.drawPlayer(world);
    this.drawParticles(world);
    this.drawFloats(world);
    ctx.restore();

    if (world.state === 'play' || world.state === 'pause') this.drawHud(world);
    if (world.bannerTimer > 0 && world.state === 'play') this.drawBanner(world);
    if (world.state === 'title') this.drawTitle(world);
    if (world.state === 'pause') this.drawPause();
    if (world.state === 'victory') this.drawEnd(world, true);
    if (world.state === 'over') this.drawEnd(world, false);
  }

  drawBackground(world) {
    const ctx = this.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, PALETTE.bgTop);
    g.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);

    ctx.strokeStyle = PALETTE.grid;
    ctx.lineWidth = 1;
    for (let x = 0; x <= VIEW.width; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, VIEW.height); ctx.stroke();
    }
    for (let y = 0; y <= VIEW.height; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW.width, y); ctx.stroke();
    }
    for (const s of world.stars) {
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(s.tw));
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPlayer(world) {
    const ctx = this.ctx;
    const p = world.player;
    if (world.state === 'over') return;
    const blink = p.invuln > 0 && Math.floor(world.time * 14) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;

    // Lantern glow, then the keeper orb, then its flame.
    const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 46);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(p.x, p.y, 46, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.emberHot;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath(); ctx.arc(p.x - 3, p.y - 4, 3.5, 0, Math.PI * 2); ctx.fill();

    // Aim tick toward the mouse.
    const ang = Math.atan2(p.aimY - p.y, p.aimX - p.x);
    ctx.strokeStyle = 'rgba(255, 215, 94, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(ang) * 20, p.y + Math.sin(ang) * 20);
    ctx.lineTo(p.x + Math.cos(ang) * 28, p.y + Math.sin(ang) * 28);
    ctx.stroke();

    if (world.shield) {
      ctx.strokeStyle = 'rgba(77, 227, 255, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius + 7, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Dash cooldown pip under the player.
    if (p.dashCooldown > 0) {
      const frac = 1 - p.dashCooldown / 1.15;
      ctx.fillStyle = 'rgba(77, 227, 255, 0.35)';
      ctx.fillRect(p.x - 16, p.y + p.radius + 8, 32 * frac, 3);
    }
  }

  drawEnemies(world) {
    const ctx = this.ctx;
    for (const e of world.enemies) {
      const base = ENEMY_KINDS[e.kind];
      ctx.save();
      if (e.flash > 0) ctx.globalAlpha = 0.6 + 0.4 * e.flash;
      ctx.fillStyle = base.color;
      ctx.shadowColor = base.color;
      ctx.shadowBlur = 14;
      if (e.kind === 'drifter') {
        // A spiked ember: a diamond with a hot core.
        ctx.beginPath();
        ctx.moveTo(e.x, e.y - e.radius);
        ctx.lineTo(e.x + e.radius, e.y);
        ctx.lineTo(e.x, e.y + e.radius);
        ctx.lineTo(e.x - e.radius, e.y);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fff3d6';
        ctx.beginPath(); ctx.arc(e.x, e.y, 4, 0, Math.PI * 2); ctx.fill();
      } else if (e.kind === 'spitter') {
        ctx.beginPath(); ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#2a1040';
        ctx.beginPath(); ctx.arc(e.x - 5, e.y - 2, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x + 5, e.y - 2, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PALETTE.ember;
        ctx.beginPath(); ctx.arc(e.x, e.y + 5, 4, 0, Math.PI); ctx.fill();
      } else if (e.kind === 'brute') {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + e.wobble * 0.3;
          const px = e.x + Math.cos(a) * e.radius;
          const py = e.y + Math.sin(a) * e.radius;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffd7de';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(e.x - 10, e.y - 4); ctx.lineTo(e.x + 10, e.y - 4); ctx.stroke();
      } else {
        // The Warden: a crowned ring of gold, slow and huge.
        ctx.beginPath(); ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#fff3d6';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.radius - 8, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#2a1a00';
        ctx.beginPath(); ctx.arc(e.x - 12, e.y - 4, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(e.x + 12, e.y - 4, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PALETTE.rose;
        ctx.beginPath(); ctx.arc(e.x, e.y + 10, 5, 0, Math.PI * 2); ctx.fill();
      }
      // Health bar over anything hurt.
      if (e.hp < e.maxHp) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.fillRect(e.x - 18, e.y - e.radius - 12, 36, 5);
        ctx.fillStyle = '#7dffb0';
        ctx.fillRect(e.x - 18, e.y - e.radius - 12, 36 * (e.hp / e.maxHp), 5);
      }
      ctx.restore();
    }
  }

  drawBullets(world) {
    const ctx = this.ctx;
    ctx.fillStyle = '#ffe9a8';
    ctx.shadowColor = '#ffb347';
    ctx.shadowBlur = 10;
    for (const b of world.bullets) {
      ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  drawOrbs(world) {
    const ctx = this.ctx;
    for (const o of world.orbs) {
      ctx.fillStyle = '#e0aaff';
      ctx.shadowColor = '#b388ff';
      ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  drawPickups(world) {
    const ctx = this.ctx;
    for (const pk of world.pickups) {
      const bobY = pk.y + Math.sin(pk.bob) * 3;
      const fade = pk.life < 3 ? 0.4 + 0.6 * Math.abs(Math.sin(world.time * 8)) : 1;
      ctx.globalAlpha = fade;
      if (pk.type === 'shard') {
        ctx.fillStyle = PALETTE.gold;
        ctx.shadowColor = PALETTE.gold;
        ctx.shadowBlur = 10;
        ctx.save();
        ctx.translate(pk.x, bobY);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-6, -6, 12, 12);
        ctx.restore();
      } else if (pk.type === 'heart') {
        ctx.fillStyle = '#ff5d7a';
        ctx.shadowColor = '#ff5d7a';
        ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(pk.x - 4, bobY - 2, 5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(pk.x + 4, bobY - 2, 5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(pk.x - 8, bobY); ctx.lineTo(pk.x, bobY + 9); ctx.lineTo(pk.x + 8, bobY); ctx.closePath(); ctx.fill();
      } else if (pk.type === 'spread') {
        ctx.fillStyle = '#4de3ff';
        ctx.shadowColor = '#4de3ff';
        ctx.shadowBlur = 12;
        for (const off of [-7, 0, 7]) {
          ctx.beginPath(); ctx.arc(pk.x + off, bobY, 4, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        ctx.strokeStyle = '#4de3ff';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#4de3ff';
        ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(pk.x, bobY, 10, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
  }

  drawParticles(world) {
    const ctx = this.ctx;
    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloats(world) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    for (const f of world.floats) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  drawHud(world) {
    const ctx = this.ctx;
    const p = world.player;
    ctx.textAlign = 'left';
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`SCORE ${world.score}`, 18, 34);
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(`WAVE ${world.wave}  •  BEST ${world.best}`, 18, 58);

    // Hearts, top right.
    for (let i = 0; i < PLAYER.maxHp; i++) {
      const x = VIEW.width - 30 - i * 30;
      const y = 26;
      ctx.fillStyle = i < p.hp ? '#ff5d7a' : 'rgba(255, 93, 122, 0.25)';
      ctx.beginPath(); ctx.arc(x - 4, y - 2, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 4, y - 2, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x, y + 9); ctx.lineTo(x + 8, y); ctx.closePath(); ctx.fill();
    }
    // Combo + spread timer, top right under the hearts.
    ctx.textAlign = 'right';
    if (world.mult > 1) {
      ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(`COMBO x${world.mult}`, VIEW.width - 18, 62);
    }
    if (p.spreadTimer > 0) {
      ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
      ctx.fillStyle = PALETTE.cyan;
      ctx.fillText(`TRIPLE SHOT ${Math.ceil(p.spreadTimer)}s`, VIEW.width - 18, 84);
    }
    if (world.shield) {
      ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
      ctx.fillStyle = PALETTE.cyan;
      ctx.fillText('SHIELD READY', VIEW.width - 18, 104);
    }
    // Dash readiness, bottom left.
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.fillStyle = p.dashCooldown <= 0 ? PALETTE.cyan : PALETTE.dim;
    ctx.fillText(p.dashCooldown <= 0 ? 'DASH READY  [Shift]' : 'DASH CHARGING…', 18, VIEW.height - 16);
    // Wave progress, bottom right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.dim;
    const left = world.enemies.length + world.waveLeft;
    ctx.fillText(world.wave === 5 ? 'DEFEAT THE WARDEN' : `FOES LEFT: ${left}`, VIEW.width - 18, VIEW.height - 16);
  }

  drawBanner(world) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
    ctx.globalAlpha = Math.min(1, world.bannerTimer);
    ctx.fillStyle = PALETTE.gold;
    ctx.shadowColor = PALETTE.emberHot;
    ctx.shadowBlur = 18;
    ctx.fillText(world.banner, VIEW.width / 2, 110);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(7, 8, 22, 0.82)';
    ctx.strokeStyle = 'rgba(255, 179, 71, 0.55)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.stroke();
  }

  drawTitle(world) {
    const ctx = this.ctx;
    this.panel(ctx, 180, 78, 600, 384);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.ember;
    ctx.shadowColor = PALETTE.emberHot;
    ctx.shadowBlur = 22;
    ctx.font = 'bold 54px "Trebuchet MS", sans-serif';
    ctx.fillText('EMBERFALL', VIEW.width / 2, 158);
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText('R U S H', VIEW.width / 2, 196);
    ctx.shadowBlur = 0;
    ctx.font = '17px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('Lanterns of the Last Light', VIEW.width / 2, 228);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '15px "Trebuchet MS", sans-serif';
    ctx.fillText('The embers are falling. Keep your lantern lit through 5 waves', VIEW.width / 2, 262);
    ctx.fillText('and banish the Warden — dash through danger, chain combos,', VIEW.width / 2, 284);
    ctx.fillText('and grab every shard you can.', VIEW.width / 2, 306);
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.fillText('WASD move  •  mouse aim  •  hold click / Space to fire  •  Shift dash', VIEW.width / 2, 344);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY', VIEW.width / 2, 392);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillText(world.best > 0 ? `Best score: ${world.best}` : 'No best score yet — set the first one.', VIEW.width / 2, 424);
  }

  drawPause() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(7, 8, 22, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 40px "Trebuchet MS", sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 260);
    ctx.font = '16px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText('Press P to resume  •  R to restart', VIEW.width / 2, 296);
  }

  drawEnd(world, won) {
    const ctx = this.ctx;
    this.panel(ctx, 210, 92, 540, 356);
    ctx.textAlign = 'center';
    if (won) {
      ctx.fillStyle = PALETTE.gold;
      ctx.shadowColor = PALETTE.emberHot;
      ctx.shadowBlur = 18;
      ctx.font = 'bold 40px "Trebuchet MS", sans-serif';
      ctx.fillText('THE LIGHT HOLDS!', VIEW.width / 2, 168);
      ctx.shadowBlur = 0;
      ctx.font = '18px "Trebuchet MS", sans-serif';
      ctx.fillStyle = PALETTE.text;
      ctx.fillText('The Warden is banished. Dawn returns to the valley.', VIEW.width / 2, 202);
    } else {
      ctx.fillStyle = PALETTE.rose;
      ctx.shadowColor = PALETTE.rose;
      ctx.shadowBlur = 18;
      ctx.font = 'bold 40px "Trebuchet MS", sans-serif';
      ctx.fillText('THE EMBERS FADE', VIEW.width / 2, 168);
      ctx.shadowBlur = 0;
      ctx.font = '18px "Trebuchet MS", sans-serif';
      ctx.fillStyle = PALETTE.text;
      ctx.fillText('Your lantern goes dark on wave ' + world.wave + '.', VIEW.width / 2, 202);
    }
    const mins = Math.floor(world.runTime / 60);
    const secs = Math.floor(world.runTime % 60).toString().padStart(2, '0');
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`SCORE  ${world.score}`, VIEW.width / 2, 252);
    ctx.font = '16px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(`Waves cleared: ${won ? 5 : Math.max(0, world.wave - 1)}   •   Foes banished: ${world.kills}`, VIEW.width / 2, 284);
    ctx.fillText(`Time: ${mins}:${secs}   •   Best combo: x${world.mult}   •   Best score: ${world.best}`, VIEW.width / 2, 310);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 19px "Trebuchet MS", sans-serif';
    ctx.fillText(won ? 'PRESS R TO PLAY AGAIN' : 'PRESS R TO TRY AGAIN', VIEW.width / 2, 366);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillText('Enter also restarts.', VIEW.width / 2, 396);
  }
}
