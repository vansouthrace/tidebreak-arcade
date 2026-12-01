// Tidebreak render: every pixel the player sees, painted on one canvas.
// The signature look is a dark teal river at night, gold drift-orbs, and a
// little wooden skiff carrying one warm lantern.

import { VIEW, RIVER, SKIFF, ORB, HAZARD, COLORS } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawWater(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, COLORS.waterMid);
  grad.addColorStop(0.55, COLORS.waterDeep);
  grad.addColorStop(1, '#03161d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Current streaks: long faint lines that rush downstream.
  ctx.save();
  ctx.strokeStyle = 'rgba(125, 249, 208, 0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const lane = RIVER.leftBank + 14 + ((i * 137.5) % (RIVER.rightBank - RIVER.leftBank - 28));
    const speed = 60 + (i % 5) * 26;
    const y = ((world.time * speed + i * 173) % (VIEW.height + 120)) - 60;
    ctx.beginPath();
    ctx.moveTo(lane, y);
    ctx.lineTo(lane + Math.sin(world.time + i) * 6, y + 46);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBanks(ctx, world) {
  // Left and right banks with reeds and fireflies.
  for (const side of ['left', 'right']) {
    const x0 = side === 'left' ? 0 : RIVER.rightBank;
    const w = side === 'left' ? RIVER.leftBank : VIEW.width - RIVER.rightBank;
    ctx.fillStyle = COLORS.bank;
    ctx.fillRect(x0, 0, w, VIEW.height);
    ctx.fillStyle = 'rgba(255, 209, 102, 0.06)';
    ctx.fillRect(side === 'left' ? RIVER.leftBank - 8 : RIVER.rightBank, 0, 8, VIEW.height);
    // Reeds sway at the waterline.
    ctx.strokeStyle = COLORS.reed;
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const bx = x0 + 8 + ((i * 53) % Math.max(1, w - 16));
      const baseY = ((i * 211 + world.time * 24) % (VIEW.height + 40)) - 20;
      const sway = Math.sin(world.time * 1.4 + i * 1.7) * 7;
      ctx.beginPath();
      ctx.moveTo(bx, baseY + 34);
      ctx.quadraticCurveTo(bx + sway, baseY + 14, bx + sway * 1.6, baseY - 8);
      ctx.stroke();
    }
    // Fireflies drift over the banks.
    for (let i = 0; i < 5; i++) {
      const fx = x0 + 14 + ((i * 37 + Math.sin(world.time * 0.7 + i * 2.3) * 18) % Math.max(1, w - 28));
      const fy = ((i * 151 + world.time * 31) % VIEW.height);
      const glow = 0.35 + 0.35 * Math.sin(world.time * 2.2 + i * 1.9);
      ctx.fillStyle = `rgba(255, 209, 102, ${glow.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawOrb(ctx, orb) {
  const bobX = Math.sin(orb.bob) * 3;
  const x = orb.x + bobX;
  const pulse = 1 + Math.sin(orb.bob * 2) * 0.12;
  const glow = ctx.createRadialGradient(x, orb.y, 2, x, orb.y, orb.r * 3.2);
  glow.addColorStop(0, 'rgba(255, 209, 102, 0.55)');
  glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, orb.y, orb.r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.orb;
  ctx.beginPath();
  ctx.arc(x, orb.y, orb.r * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.orbCore;
  ctx.beginPath();
  ctx.arc(x - 3, orb.y - 3, orb.r * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

function drawRock(ctx, hazard) {
  ctx.save();
  ctx.translate(hazard.x, hazard.y);
  ctx.rotate(hazard.angle);
  ctx.fillStyle = COLORS.rock;
  ctx.strokeStyle = COLORS.rockEdge;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const r = hazard.r;
  ctx.moveTo(-r * 0.9, -r * 0.4);
  ctx.lineTo(-r * 0.3, -r * 1.0);
  ctx.lineTo(r * 0.7, -r * 0.7);
  ctx.lineTo(r * 1.0, r * 0.2);
  ctx.lineTo(r * 0.4, r * 0.9);
  ctx.lineTo(-r * 0.6, r * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Foam ring where the rock breaks the water.
  ctx.strokeStyle = 'rgba(234, 252, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r + 5 + Math.sin(hazard.wobble * 2) * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawMine(ctx, hazard, world) {
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 6 + hazard.wobble);
  const glow = ctx.createRadialGradient(hazard.x, hazard.y, 2, hazard.x, hazard.y, hazard.r * 2.6);
  glow.addColorStop(0, `rgba(255, 77, 109, ${0.35 * pulse})`);
  glow.addColorStop(1, 'rgba(255, 77, 109, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(hazard.x, hazard.y, hazard.r * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(hazard.x, hazard.y);
  ctx.rotate(hazard.angle);
  ctx.fillStyle = COLORS.mine;
  ctx.strokeStyle = '#241a26';
  ctx.lineWidth = 2;
  // Spikes first, then the body, so the spikes read as part of the mine.
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.moveTo(Math.cos(a) * hazard.r * 0.7, Math.sin(a) * hazard.r * 0.7);
    ctx.lineTo(Math.cos(a) * (hazard.r + 9), Math.sin(a) * (hazard.r + 9));
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, hazard.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.mineCore;
  ctx.beginPath();
  ctx.arc(0, 0, hazard.r * 0.34 * (0.8 + pulse * 0.4), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSkiff(ctx, world) {
  const skiff = world.skiff;
  const blink = world.invulnerableTimer > 0 && Math.floor(world.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(skiff.x, skiff.y);
  ctx.rotate(skiff.tilt);
  if (blink) ctx.globalAlpha = 0.35;
  // Lantern glow behind the boat.
  const glow = ctx.createRadialGradient(0, -14, 2, 0, -14, 64);
  glow.addColorStop(0, 'rgba(255, 183, 3, 0.5)');
  glow.addColorStop(1, 'rgba(255, 183, 3, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -14, 64, 0, Math.PI * 2);
  ctx.fill();
  // Hull: a little wooden boat pointing upstream.
  ctx.fillStyle = COLORS.skiffWood;
  ctx.strokeStyle = COLORS.skiffTrim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.quadraticCurveTo(18, -8, 14, 12);
  ctx.quadraticCurveTo(8, 20, 0, 20);
  ctx.quadraticCurveTo(-8, 20, -14, 12);
  ctx.quadraticCurveTo(-18, -8, 0, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Plank lines across the hull.
  ctx.strokeStyle = 'rgba(122, 74, 33, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-11, -4);
  ctx.lineTo(11, -4);
  ctx.moveTo(-12, 8);
  ctx.lineTo(12, 8);
  ctx.stroke();
  // The lantern on its pole.
  ctx.strokeStyle = COLORS.skiffTrim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(0, -30);
  ctx.stroke();
  ctx.fillStyle = COLORS.lantern;
  ctx.beginPath();
  ctx.arc(0, -33, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(0, -33, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = '700 17px "Trebuchet MS", Verdana, sans-serif';
  for (const pop of world.popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pop.life / pop.maxLife));
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;
}

function drawLanternIcon(ctx, x, y, lit) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 14);
    glow.addColorStop(0, 'rgba(255, 183, 3, 0.6)');
    glow.addColorStop(1, 'rgba(255, 183, 3, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = lit ? COLORS.lantern : '#3a4a4d';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lit ? '#fff3c4' : '#20292b';
  ctx.beginPath();
  ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  // Top bar: wave left, score centre, lives right.
  ctx.fillStyle = 'rgba(3, 20, 26, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, 52);
  ctx.fillStyle = 'rgba(125, 249, 208, 0.25)';
  ctx.fillRect(0, 52, VIEW.width, 2);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, 20, 20);
  ctx.font = '400 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`${world.orbsCollected} orbs`, 20, 40);

  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '800 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 26);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`SCORE  ·  BEST ${world.best}`, VIEW.width / 2, 45);

  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('LIVES', VIEW.width - 96, 27);
  for (let i = 0; i < 3; i++) {
    drawLanternIcon(ctx, VIEW.width - 74 + i * 24, 27, i < world.lives);
  }

  // Combo meter under the score when a chain is alive.
  if (world.combo >= 2) {
    const frac = Math.max(0, world.comboTimer / 2.5);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`COMBO x${world.multiplier}  ·  ${world.combo} CHAIN`, VIEW.width / 2, 72);
    ctx.fillStyle = 'rgba(255, 209, 102, 0.25)';
    ctx.fillRect(VIEW.width / 2 - 60, 82, 120, 5);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(VIEW.width / 2 - 60, 82, 120 * frac, 5);
  }
}

function drawBanner(ctx, world) {
  if (world.bannerTimer <= 0) return;
  const alpha = Math.min(1, world.bannerTimer / 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(3, 20, 26, 0.6)';
  ctx.fillRect(0, 128, VIEW.width, 58);
  ctx.fillStyle = '#7df9d0';
  ctx.font = '800 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(world.bannerText, VIEW.width / 2, 158);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('catch the gold orbs · dodge rocks and mines · near misses pay +25', VIEW.width / 2, 176);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(3, 16, 21, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 76px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('TIDEBREAK', VIEW.width / 2, 218);
  ctx.fillStyle = '#7df9d0';
  ctx.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('RIDE THE EMBER CURRENT', VIEW.width / 2, 256);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '400 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Steer your lantern skiff down the river.', VIEW.width / 2, 316);
  ctx.fillText('Catch the gold drift-orbs. Dodge the rocks and mines.', VIEW.width / 2, 342);
  ctx.fillText('Skim past danger for a NEAR MISS bonus. Survive the waves.', VIEW.width / 2, 368);
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW.width / 2, 436);
  }
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '400 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Arrows / WASD or mouse to steer  ·  P pause  ·  M mute', VIEW.width / 2, 492);
  ctx.fillText(`BEST ${world.best}`, VIEW.width / 2, 520);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(3, 12, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff4d6d';
  ctx.font = '800 54px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('THE CURRENT TOOK YOU', VIEW.width / 2, 190);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('GAME OVER', VIEW.width / 2, 226);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '800 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(world.score), VIEW.width / 2, 312);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 348);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '400 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Wave ${world.wave}  ·  ${world.orbsCollected} orbs caught  ·  Best ${world.best}`, VIEW.width / 2, 396);
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO RIDE AGAIN', VIEW.width / 2, 462);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(3, 16, 21, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '800 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '400 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press P to keep riding', VIEW.width / 2, VIEW.height / 2 + 36);
}

/** Paint one frame. */
export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawWater(ctx, world);
  drawBanks(ctx, world);
  for (const orb of world.orbs) drawOrb(ctx, orb);
  for (const hazard of world.hazards) {
    if (hazard.kind === 'mine') drawMine(ctx, hazard, world);
    else drawRock(ctx, hazard);
  }
  drawSkiff(ctx, world);
  drawParticles(ctx, world);
  drawPopups(ctx, world);
  ctx.restore();

  drawHud(ctx, world);
  drawBanner(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'over') drawGameOver(ctx, world);
  if (world.state === 'paused') drawPaused(ctx);
}
