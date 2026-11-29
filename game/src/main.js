// Ember Clash entry point: screens, the frame loop, and input wiring.
// Screens: title (fighter select) -> match -> result (rematch / change fighters).
// ?shot=menu|fight|special|ko&seed=N stages a screenshot scene instead of the
// title, playing the real match forward with autopilot bots.

import { ARENA, FIGHTERS } from './config.js';
import { Input, P1_KEYS, P2_KEYS } from './input.js';
import { SoundBank } from './audio.js';
import { Engine, PHASE } from './engine.js';
import { drawTitle, drawResult, drawMatch } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = ARENA.width;
canvas.height = ARENA.height;

const input = new Input();
input.attach(canvas);
const sounds = new SoundBank();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7');

let screen = 'title';
let selA = 'kira';
let selB = 'bramble';
let engine = new Engine(FIGHTERS.kira, FIGHTERS.bramble, seed);
let time = 0;
let last = performance.now();
let muted = false;
let paused = false;
let shotEngine = null;

if (shotName) {
  const staged = stageShot(shotName, seed);
  shotEngine = staged.engine;
  screen = staged.screen === 'title' ? 'titleShot' : 'shot';
  if (shotEngine) engine = shotEngine;
  document.title = `Ember Clash — ${shotName}`;
}

function playSoundEvent(event) {
  if (muted) return;
  switch (event) {
    case 'swing': sounds.swing(); break;
    case 'hit': sounds.hit(); break;
    case 'heavyHit': sounds.heavyHit(); break;
    case 'block': sounds.block(); break;
    case 'jump': sounds.jump(); break;
    case 'ko': sounds.ko(); break;
    case 'special': sounds.special(); break;
    case 'roundStart': sounds.roundStart(); break;
    default: break;
  }
}

function startMatch() {
  engine = new Engine(FIGHTERS[selA], FIGHTERS[selB], seed);
  engine.startMatch();
  screen = 'match';
  sounds.unlock();
  sounds.startMusic();
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;

  if (screen === 'titleShot') {
    drawTitle(ctx, time, 'kira', 'bramble', false, muted);
    window.__shotReady = true;
    return;
  }
  if (screen === 'shot') {
    drawMatch(ctx, engine, time);
    window.__shotReady = true;
    return;
  }

  // Mute toggle.
  if (input.wasPressed('KeyM')) {
    muted = !muted;
    if (muted) sounds.stopMusic();
    else sounds.startMusic();
  }

  if (screen === 'title') {
    if (input.wasPressed(P1_KEYS.left) || input.wasPressed(P1_KEYS.right)) {
      selA = selA === 'kira' ? 'bramble' : 'kira';
      sounds.unlock();
      sounds.select();
    }
    if (input.wasPressed(P2_KEYS.left) || input.wasPressed(P2_KEYS.right)) {
      selB = selB === 'kira' ? 'bramble' : 'kira';
      sounds.unlock();
      sounds.select();
    }
    const hoverFight = input.hoverRect(520, 580, 240, 56);
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.clickedRect(520, 580, 240, 56)) {
      sounds.unlock();
      startMatch();
    }
    drawTitle(ctx, time, selA, selB, hoverFight, muted);
  } else if (screen === 'match') {
    if (input.wasPressed('KeyP')) paused = !paused;
    if (!paused) {
      const move1 = input.moveState(P1_KEYS);
      const move2 = input.moveState(P2_KEYS);
      const attacks1 = input.attackPresses(P1_KEYS);
      const attacks2 = input.attackPresses(P2_KEYS);
      const events = engine.step(dt, move1, attacks1, move2, attacks2);
      for (const event of events) playSoundEvent(event);
      if (engine.phase === PHASE.MATCH_END) screen = 'result';
    }
    drawMatch(ctx, engine, time);
    if (paused) {
      ctx.save();
      ctx.fillStyle = 'rgba(10,5,20,0.6)';
      ctx.fillRect(0, 0, ARENA.width, ARENA.height);
      ctx.font = 'bold 56px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('PAUSED — P to resume', 640, 360);
      ctx.restore();
    }
  } else if (screen === 'result') {
    const hoverRematch = input.hoverRect(440, 360, 400, 56);
    const hoverMenu = input.hoverRect(490, 436, 300, 48);
    if (input.wasPressed('Enter') || input.clickedRect(440, 360, 400, 56)) {
      sounds.select();
      startMatch();
    } else if (input.wasPressed('Escape') || input.clickedRect(490, 436, 300, 48)) {
      sounds.select();
      screen = 'title';
    }
    drawResult(ctx, engine, time, hoverRematch, hoverMenu);
  }

  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
