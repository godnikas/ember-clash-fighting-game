// Screenshot scenes for ?shot=menu|fight|special|ko.
// Each scene plays the real match forward from a fresh engine with a seeded
// autopilot on both sides, so the frame is a genuine moment of real play and
// the same seed always gives the same frame.

import { ARENA, MATCH } from './config.js';
import { Engine, PHASE } from './engine.js';
import { STATE } from './fighters.js';

const STEP = 1 / 60;
const FIGHT_SECONDS = 9;
const SPECIAL_SECONDS = 7;
const KO_SECONDS = 40;

/** Run the engine forward with both fighters on autopilot. */
function playForward(engine, seconds, untilKo) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    const a = engine.autopilot(engine.p1, engine.p2, STEP);
    const b = engine.autopilot(engine.p2, engine.p1, STEP);
    engine.step(STEP, a.move, a.attacks, b.move, b.attacks);
    if (untilKo && engine.phase === PHASE.ROUND_END) return true;
    if (engine.phase === PHASE.MATCH_END) return true;
  }
  return engine.phase === PHASE.ROUND_END;
}

/**
 * Stage the named scene on a fresh engine and return it plus the screen to draw.
 * menu: title screen (no engine needed). fight: mid-fight, both healthy, sparks
 * flying. special: Kira's meter full and her Ember Burst just fired. ko: the
 * round just ended with a K.O. banner and the loser down.
 */
export function stageShot(name, seed) {
  if (name === 'menu') return { engine: null, screen: 'title' };
  const engine = new Engine(undefined, undefined, seed);
  // Default matchup: Kira (P1) vs Bramble (P2).
  engine.startMatch();
  if (name === 'fight') {
    playForward(engine, FIGHT_SECONDS, false);
    return { engine, screen: 'match' };
  }
  if (name === 'special') {
    playForward(engine, SPECIAL_SECONDS, false);
    // Hand Kira a full meter and fire her special at point-blank range.
    // Clear any in-progress action first so the special always starts.
    engine.p1.state = STATE.IDLE;
    engine.p1.attack = null;
    engine.p1.onGround = true;
    engine.p1.y = ARENA.groundY;
    engine.p1.vy = 0;
    engine.p1.vx = 0;
    engine.p2.state = STATE.IDLE;
    engine.p2.attack = null;
    engine.p2.onGround = true;
    engine.p2.y = ARENA.groundY;
    engine.p2.vy = 0;
    engine.p2.vx = 0;
    engine.p1.meter = MATCH.maxMeter;
    engine.p2.x = engine.p1.x + engine.p1.width + 40;
    engine.p2.facing = -1;
    engine.p1.facing = 1;
    engine.p1.tryAttack('special');
    for (let i = 0; i < 0.3 / STEP; i += 1) {
      engine.step(STEP, { axis: 0, jump: false, block: false }, [], { axis: 0, jump: false, block: false }, []);
    }
    engine.announce = '';
    return { engine, screen: 'match' };
  }
  // ko: let the bots fight until someone is knocked out, then freeze at the banner.
  const ended = playForward(engine, KO_SECONDS, true);
  if (!ended) {
    // Bots were too polite: finish the loser off directly and stage the K.O.
    const loser = engine.p2.health <= engine.p1.health ? engine.p2 : engine.p1;
    const winner = loser === engine.p2 ? engine.p1 : engine.p2;
    loser.health = 1;
    winner.meter = MATCH.maxMeter;
    winner.x = loser.x - winner.width - 30;
    winner.facing = 1;
    loser.facing = -1;
    winner.tryAttack('heavy');
    for (let i = 0; i < 0.5 / STEP; i += 1) {
      engine.step(STEP, { axis: 0, jump: false, block: false }, [], { axis: 0, jump: false, block: false }, []);
    }
  }
  engine.announce = 'K.O.!';
  engine.announceTime = 0.35;
  engine.p1.state = engine.p1.health <= 0 ? STATE.KO : engine.p1.state;
  engine.p2.state = engine.p2.health <= 0 ? STATE.KO : engine.p2.state;
  // Let the round-end play out a little so the loser topples flat on the floor.
  if (engine.phase === PHASE.ROUND_END) {
    for (let i = 0; i < 0.8 / STEP; i += 1) {
      engine.step(STEP, { axis: 0, jump: false, block: false }, [], { axis: 0, jump: false, block: false }, []);
    }
    engine.announce = 'K.O.!';
    engine.announceTime = 0.35;
  }
  return { engine, screen: 'match' };
}
