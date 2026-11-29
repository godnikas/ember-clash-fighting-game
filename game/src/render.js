// Canvas drawing for Ember Clash: the sunset terrace stage, the two fighters
// drawn as procedural vector sprites, hit sparks, and the whole HUD.

import { ARENA, FIGHTERS, MATCH } from './config.js';
import { STATE } from './fighters.js';
import { PHASE } from './engine.js';

const SKY_TOP = '#2b1a4d';
const SKY_MID = '#b83a4b';
const SKY_LOW = '#ff8c42';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLantern(ctx, x, y, scale, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (glow) {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
    g.addColorStop(0, 'rgba(255,190,90,0.55)');
    g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(-2, -34, 4, 6);
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c22e1e';
  ctx.fillRect(-16, -4, 32, 3);
  ctx.fillRect(-16, 6, 32, 3);
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(-2, 22, 4, 6);
  ctx.restore();
}

function drawStage(ctx, time) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.groundY);
  sky.addColorStop(0, SKY_TOP);
  sky.addColorStop(0.55, SKY_MID);
  sky.addColorStop(1, SKY_LOW);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.groundY + 4);
  // Sun.
  const sun = ctx.createRadialGradient(640, 470, 10, 640, 470, 190);
  sun.addColorStop(0, 'rgba(255,236,170,0.95)');
  sun.addColorStop(0.4, 'rgba(255,170,80,0.55)');
  sun.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(640, 470, 190, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(640, 470, 62, 0, Math.PI * 2);
  ctx.fill();
  // Mountains.
  ctx.fillStyle = '#5d2a52';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(180, 380);
  ctx.lineTo(360, 560);
  ctx.lineTo(520, 420);
  ctx.lineTo(700, 560);
  ctx.lineTo(900, 360);
  ctx.lineTo(1080, 560);
  ctx.lineTo(1280, 430);
  ctx.lineTo(1280, 560);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#47203f';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(260, 470);
  ctx.lineTo(520, 560);
  ctx.lineTo(820, 460);
  ctx.lineTo(1100, 560);
  ctx.lineTo(1280, 500);
  ctx.lineTo(1280, 560);
  ctx.closePath();
  ctx.fill();
  // Terrace pillars and hanging lanterns.
  ctx.fillStyle = '#2e1f38';
  ctx.fillRect(28, 240, 26, 330);
  ctx.fillRect(1226, 240, 26, 330);
  ctx.fillStyle = '#3d2b4a';
  ctx.fillRect(18, 226, 46, 16);
  ctx.fillRect(1216, 226, 46, 16);
  drawLantern(ctx, 120, 300 + Math.sin(time * 1.2) * 4, 1, true);
  drawLantern(ctx, 1160, 300 + Math.cos(time * 1.1) * 4, 1, true);
  drawLantern(ctx, 640, 268, 0.8, true);
  // Wooden floor.
  const floor = ctx.createLinearGradient(0, ARENA.groundY, 0, ARENA.height);
  floor.addColorStop(0, '#7a4a2b');
  floor.addColorStop(1, '#4a2a17');
  ctx.fillStyle = floor;
  ctx.fillRect(0, ARENA.groundY, ARENA.width, ARENA.height - ARENA.groundY);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let x = 0; x < ARENA.width; x += 80) ctx.fillRect(x, ARENA.groundY, 3, ARENA.height - ARENA.groundY);
  ctx.fillStyle = '#8f5a33';
  ctx.fillRect(0, ARENA.groundY, ARENA.width, 6);
  // Centre emblem on the floor.
  ctx.strokeStyle = 'rgba(255,210,63,0.5)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(640, 668, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(640, 668, 26, 0, Math.PI * 2);
  ctx.stroke();
}

/** Draw Kira the ember fox: slim body, big ears, tail flame. */
function drawKira(ctx, f, time) {
  const h = f.height;
  const w = f.width;
  const x = f.x;
  const y = f.y;
  const dir = f.facing;
  const crouch = f.state === STATE.CROUCH || f.state === STATE.BLOCK;
  const bob = f.state === STATE.WALK ? Math.sin(f.walkPhase) * 3 : Math.sin(time * 2.4) * 1.5;
  const squash = crouch ? 0.82 : 1;
  ctx.save();
  ctx.translate(x + w / 2, y);
  ctx.scale(dir, 1);
  ctx.translate(0, -h * 0.5 * squash + bob * 0.4);
  ctx.scale(1, squash);
  // Tail with flame tip.
  const wag = Math.sin(time * 3 + f.walkPhase) * 8;
  ctx.strokeStyle = f.def.dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.4, 10);
  ctx.quadraticCurveTo(-w * 1.1, -10 + wag, -w * 0.9, -h * 0.42 + wag);
  ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(-w * 0.9, -h * 0.42 + wag, 9, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.fillStyle = '#8a3a10';
  ctx.fillRect(-14, h * 0.32, 11, h * 0.18);
  ctx.fillRect(4, h * 0.32, 11, h * 0.18);
  // Body.
  ctx.fillStyle = f.def.color;
  roundRect(ctx, -w * 0.42, -h * 0.28, w * 0.84, h * 0.62, 14);
  ctx.fill();
  ctx.fillStyle = f.def.light;
  roundRect(ctx, -w * 0.3, -h * 0.2, w * 0.6, h * 0.4, 10);
  ctx.fill();
  // Attacking arm extended.
  const attacking = f.state === STATE.ATTACK;
  const armLen = attacking ? 52 : 26;
  ctx.fillStyle = f.def.color;
  roundRect(ctx, w * 0.2, -h * 0.22, armLen, 13, 6);
  ctx.fill();
  ctx.fillStyle = f.def.dark;
  ctx.beginPath();
  ctx.arc(w * 0.2 + armLen, -h * 0.22 + 6, 8, 0, Math.PI * 2);
  ctx.fill();
  if (attacking && f.attack && f.attack.key === 'special') {
    ctx.fillStyle = 'rgba(255,120,40,0.85)';
    ctx.beginPath();
    ctx.arc(w * 0.2 + armLen + 14, -h * 0.22 + 6, 16 + Math.sin(time * 20) * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Head with ears.
  ctx.fillStyle = f.def.color;
  ctx.beginPath();
  ctx.arc(w * 0.08, -h * 0.4, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w * 0.08 - 18, -h * 0.4 - 12);
  ctx.lineTo(w * 0.08 - 26, -h * 0.4 - 38);
  ctx.lineTo(w * 0.08 - 2, -h * 0.4 - 24);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w * 0.08 + 16, -h * 0.4 - 14);
  ctx.lineTo(w * 0.08 + 26, -h * 0.4 - 38);
  ctx.lineTo(w * 0.08 + 30, -h * 0.4 - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = f.def.light;
  ctx.beginPath();
  ctx.moveTo(w * 0.08 - 17, -h * 0.4 - 14);
  ctx.lineTo(w * 0.08 - 22, -h * 0.4 - 30);
  ctx.lineTo(w * 0.08 - 6, -h * 0.4 - 22);
  ctx.closePath();
  ctx.fill();
  // Snout and eye.
  ctx.fillStyle = f.def.light;
  ctx.beginPath();
  ctx.ellipse(w * 0.08 + 20, -h * 0.4 + 8, 12, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d0f08';
  ctx.beginPath();
  ctx.arc(w * 0.08 + 30, -h * 0.4 + 6, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(w * 0.08 + 12, -h * 0.4 - 4, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Headband.
  ctx.strokeStyle = f.def.accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w * 0.08 - 22, -h * 0.4 - 12);
  ctx.quadraticCurveTo(w * 0.08, -h * 0.4 - 22, w * 0.08 + 24, -h * 0.4 - 12);
  ctx.stroke();
  ctx.restore();
}

/** Draw Bramble the moss golem: wide stone body, moss shoulders, rock fists. */
function drawBramble(ctx, f, time) {
  const h = f.height;
  const w = f.width;
  const x = f.x;
  const y = f.y;
  const dir = f.facing;
  const crouch = f.state === STATE.CROUCH || f.state === STATE.BLOCK;
  const bob = f.state === STATE.WALK ? Math.sin(f.walkPhase) * 2 : Math.sin(time * 1.8) * 1;
  const squash = crouch ? 0.85 : 1;
  ctx.save();
  ctx.translate(x + w / 2, y);
  ctx.scale(dir, 1);
  ctx.translate(0, -h * 0.5 * squash + bob * 0.4);
  ctx.scale(1, squash);
  // Legs.
  ctx.fillStyle = '#4a4a48';
  ctx.fillRect(-20, h * 0.3, 16, h * 0.2);
  ctx.fillRect(5, h * 0.3, 16, h * 0.2);
  // Body: stacked stone.
  ctx.fillStyle = '#6d6d68';
  roundRect(ctx, -w * 0.46, -h * 0.3, w * 0.92, h * 0.62, 12);
  ctx.fill();
  ctx.fillStyle = '#8a8a82';
  roundRect(ctx, -w * 0.4, -h * 0.26, w * 0.8, h * 0.22, 8);
  ctx.fill();
  // Moss patches.
  ctx.fillStyle = f.def.color;
  ctx.beginPath();
  ctx.ellipse(-w * 0.3, -h * 0.28, 16, 9, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(w * 0.28, -h * 0.05, 14, 8, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, h * 0.2, 18, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Shoulder boulders.
  ctx.fillStyle = '#5a5a55';
  ctx.beginPath();
  ctx.arc(-w * 0.42, -h * 0.3, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w * 0.42, -h * 0.3, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = f.def.light;
  ctx.beginPath();
  ctx.arc(-w * 0.42, -h * 0.34, 8, 0, Math.PI * 2);
  ctx.fill();
  // Attacking arm: big rock fist.
  const attacking = f.state === STATE.ATTACK;
  const armLen = attacking ? 56 : 30;
  ctx.fillStyle = '#6d6d68';
  roundRect(ctx, w * 0.3, -h * 0.24, armLen, 18, 8);
  ctx.fill();
  ctx.fillStyle = '#4a4a48';
  ctx.beginPath();
  ctx.arc(w * 0.3 + armLen + 6, -h * 0.24 + 9, 15, 0, Math.PI * 2);
  ctx.fill();
  if (attacking && f.attack && f.attack.key === 'special') {
    ctx.fillStyle = 'rgba(165,214,126,0.85)';
    ctx.beginPath();
    ctx.arc(w * 0.3 + armLen + 22, -h * 0.24 + 9, 18 + Math.sin(time * 18) * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Head.
  ctx.fillStyle = '#7d7d76';
  roundRect(ctx, -20, -h * 0.48, 44, 34, 8);
  ctx.fill();
  ctx.fillStyle = f.def.color;
  ctx.beginPath();
  ctx.ellipse(2, -h * 0.48 + 2, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Glowing eyes.
  ctx.fillStyle = '#d8ff9e';
  ctx.fillRect(6, -h * 0.48 + 12, 8, 5);
  ctx.fillRect(20, -h * 0.48 + 12, 8, 5);
  // Jaw line.
  ctx.strokeStyle = '#4a4a48';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(2, -h * 0.48 + 26);
  ctx.lineTo(34, -h * 0.48 + 26);
  ctx.stroke();
  ctx.restore();
}

function drawFighter(ctx, f, time, showTag = true) {
  ctx.save();
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(f.centerX, ARENA.groundY + 8, f.width * 0.62, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Block shimmer.
  if (f.state === STATE.BLOCK) {
    ctx.strokeStyle = 'rgba(159,216,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(f.centerX, f.y - f.height * 0.55, f.height * 0.55, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
  }
  // KO: the loser topples over and ends up lying flat on the floor.
  if (f.state === STATE.KO) {
    const p = Math.min(1, (f.koFall || 0) / 0.5);
    ctx.translate(f.centerX, ARENA.groundY + 4);
    ctx.rotate(f.facing * 1.45 * p);
    ctx.translate(-f.centerX, -(ARENA.groundY + 4));
  }
  // Hit flash.
  if (f.flash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.flash * 8);
    if (f.def.id === 'kira') drawKira(ctx, f, time);
    else drawBramble(ctx, f, time);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.restore();
  }
  if (f.def.id === 'kira') drawKira(ctx, f, time);
  else drawBramble(ctx, f, time);
  ctx.restore();
  // Name tag under the fighter during the intro.
  if (showTag && f.state !== STATE.KO) {
    ctx.save();
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,10,30,0.75)';
    const label = f.def.name;
    const tw = ctx.measureText(label).width + 18;
    roundRect(ctx, f.centerX - tw / 2, f.y - f.height - 34, tw, 22, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, f.centerX, f.y - f.height - 19);
    ctx.restore();
  }
}

function drawHealthBar(ctx, x, y, w, fighter, flip) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,20,0.8)';
  roundRect(ctx, x - 3, y - 3, w + 6, 26, 8);
  ctx.fill();
  const frac = Math.max(0, fighter.health / MATCH.maxHealth);
  const barW = w * frac;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (!flip) {
    grad.addColorStop(0, '#ffe14d');
    grad.addColorStop(1, '#ff5a3c');
  } else {
    grad.addColorStop(0, '#ff5a3c');
    grad.addColorStop(1, '#ffe14d');
  }
  ctx.fillStyle = grad;
  if (flip) roundRect(ctx, x + w - barW, y, barW, 20, 6);
  else roundRect(ctx, x, y, barW, 20, 6);
  ctx.fill();
  // Damage flash edge when low.
  if (frac < 0.3) {
    ctx.strokeStyle = `rgba(255,60,40,${0.5 + 0.5 * Math.sin(Date.now() / 120)})`;
    ctx.lineWidth = 2;
    roundRect(ctx, x - 3, y - 3, w + 6, 26, 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMeter(ctx, x, y, w, fighter, flip) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,20,0.8)';
  roundRect(ctx, x - 2, y - 2, w + 4, 12, 6);
  ctx.fill();
  const frac = fighter.meter / MATCH.maxMeter;
  const ready = frac >= 1;
  ctx.fillStyle = ready ? '#7df9ff' : '#4d8fd1';
  const mw = w * frac;
  if (flip) roundRect(ctx, x + w - mw, y, mw, 8, 4);
  else roundRect(ctx, x, y, mw, 8, 4);
  ctx.fill();
  if (ready) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px system-ui, sans-serif';
    if (flip) {
      ctx.textAlign = 'right';
      ctx.fillText('SPECIAL READY', x - 8, y + 9);
    } else {
      ctx.textAlign = 'left';
      ctx.fillText('SPECIAL READY', x + w + 8, y + 9);
    }
  }
  ctx.restore();
}

function drawHud(ctx, engine) {
  const { p1, p2 } = engine;
  drawHealthBar(ctx, 40, 30, 480, p1, false);
  drawHealthBar(ctx, 760, 30, 480, p2, true);
  // Names and round pips.
  ctx.save();
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(p1.def.name, 40, 78);
  ctx.fillStyle = p1.def.light;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(p1.def.title, 40, 96);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(p2.def.name, 1240, 78);
  ctx.fillStyle = p2.def.light;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(p2.def.title, 1240, 96);
  // Round pips.
  for (let i = 0; i < MATCH.roundsToWin; i += 1) {
    ctx.beginPath();
    ctx.arc(52 + i * 26, 112, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < p1.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1228 - i * 26, 112, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < p2.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.fill();
  }
  ctx.restore();
  drawMeter(ctx, 40, 128, 220, p1, false);
  drawMeter(ctx, 1020, 128, 220, p2, true);
  // Timer.
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,20,0.85)';
  ctx.beginPath();
  ctx.arc(640, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = engine.timer <= 10 ? '#ff5a3c' : '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(engine.timer)), 640, 63);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(`ROUND ${engine.round}`, 640, 104);
  ctx.restore();
}

function drawParticles(ctx, engine) {
  for (const p of engine.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const fl of engine.floaters) {
    ctx.globalAlpha = Math.max(0, fl.life);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.restore();
}

function drawAnnounce(ctx, engine) {
  if (engine.announceTime > 1.6 || !engine.announce) return;
  const t = engine.announceTime;
  const scale = t < 0.18 ? 0.6 + (t / 0.18) * 0.5 : 1.1 - Math.min(0.1, (t - 0.18) * 0.1);
  ctx.save();
  ctx.translate(640, 300);
  ctx.scale(scale, scale);
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,8,30,0.9)';
  ctx.strokeText(engine.announce, 0, 0);
  ctx.fillStyle = engine.announce === 'K.O.!' ? '#ff3b2f' : '#ffd23f';
  ctx.fillText(engine.announce, 0, 0);
  ctx.restore();
}

function drawButton(ctx, x, y, w, h, label, hover, accent) {
  ctx.save();
  ctx.fillStyle = hover ? accent : 'rgba(20,10,30,0.85)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.fillStyle = hover ? '#1d0f08' : '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 8);
  ctx.restore();
}

function drawControls(ctx) {
  ctx.save();
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('P1 — A/D move · W jump · S block · F jab · G kick · H heavy · T special', 640, 690);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , jab · . kick · / heavy · Right-Shift special', 640, 708);
  ctx.restore();
}

/** The title screen: both fighters, the name, controls and the FIGHT button. */
export function drawTitle(ctx, time, selA, selB, hoverFight, muted) {
  drawStage(ctx, time);
  const kira = { x: 330, y: ARENA.groundY, width: 62, height: 148, def: FIGHTERS.kira, facing: 1, state: STATE.IDLE, walkPhase: 0, flash: 0 };
  const bramble = { x: 880, y: ARENA.groundY, width: 84, height: 168, def: FIGHTERS.bramble, facing: -1, state: STATE.IDLE, walkPhase: 0, flash: 0 };
  drawFighter(ctx, selA === 'kira' ? kira : bramble, time);
  drawFighter(ctx, selB === 'kira' ? kira : bramble, time);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(20,8,30,0.9)';
  ctx.strokeText('EMBER CLASH', 640, 150);
  const grad = ctx.createLinearGradient(0, 80, 0, 150);
  grad.addColorStop(0, '#ffe14d');
  grad.addColorStop(1, '#ff7a2f');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 640, 150);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Two fighters. One terrace. No mercy.', 640, 190);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('P1 picks with A / D — P2 picks with ← / → — ENTER or click FIGHT to begin', 640, 224);
  ctx.restore();
  // Picker hints and blurbs below the fighters, clear of the FIGHT button.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = FIGHTERS[selA].color;
  ctx.fillText('P1 — A / D to change', 360, 634);
  ctx.fillStyle = FIGHTERS[selB].color;
  ctx.fillText('P2 — ← / → to change', 920, 634);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText(FIGHTERS[selA].blurb, 360, 656);
  ctx.fillText(FIGHTERS[selB].blurb, 920, 656);
  ctx.restore();
  drawButton(ctx, 520, 580, 240, 56, '⚔  FIGHT  ⚔', hoverFight, '#ffd23f');
  drawControls(ctx);
  ctx.save();
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText(muted ? 'Sound: OFF (M)' : 'Sound: ON (M)', 1268, 40);
  ctx.restore();
}

/** The match-end screen over the frozen arena. */
export function drawResult(ctx, engine, time, hoverRematch, hoverMenu) {
  drawStage(ctx, time);
  drawFighter(ctx, engine.p1, time);
  drawFighter(ctx, engine.p2, time);
  ctx.save();
  ctx.fillStyle = 'rgba(10,5,20,0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,8,30,0.9)';
  ctx.strokeText(engine.announce, 640, 260);
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(engine.announce, 640, 260);
  const winner = engine.winner;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(
    winner ? `${winner.def.name} takes the terrace ${winner.roundsWon}–${winner === engine.p1 ? engine.p2.roundsWon : engine.p1.roundsWon}. First to ${MATCH.roundsToWin} rounds.` : '',
    640, 310,
  );
  ctx.restore();
  drawButton(ctx, 440, 360, 400, 56, 'REMATCH  (Enter)', hoverRematch, '#ffd23f');
  drawButton(ctx, 490, 436, 300, 48, 'Change fighters', hoverMenu, '#9fd8ff');
  drawControls(ctx);
}

/** Draw one frame of the live match. */
export function drawMatch(ctx, engine, time) {
  ctx.save();
  if (engine.shake > 0) {
    ctx.translate((Math.random() - 0.5) * engine.shake, (Math.random() - 0.5) * engine.shake);
  }
  drawStage(ctx, time);
  const showTag = engine.phase === PHASE.INTRO;
  drawFighter(ctx, engine.p1, time, showTag);
  drawFighter(ctx, engine.p2, time, showTag);
  // Special-move burst glow at the attacker's fist, drawn over both fighters.
  for (const f of [engine.p1, engine.p2]) {
    if (f.state === STATE.ATTACK && f.attack && f.attack.key === 'special') {
      const fx = f.facing === 1 ? f.x + f.width + 66 : f.x - 66;
      const fy = f.y - f.height * 0.72;
      const glow = ctx.createRadialGradient(fx, fy, 4, fx, fy, 64);
      glow.addColorStop(0, f.def.id === 'kira' ? 'rgba(255,150,50,0.95)' : 'rgba(165,214,126,0.95)');
      glow.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(fx, fy, 64, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawParticles(ctx, engine);
  ctx.restore();
  drawHud(ctx, engine);
  drawAnnounce(ctx, engine);
  // Attack range hint during the intro.
  if (engine.phase === PHASE.INTRO) {
    ctx.save();
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText('Jab is fast and short · Heavy is slow and long · Block with S / ↓ · Full meter: special!', 640, 660);
    ctx.restore();
  }
}
