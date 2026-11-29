// The match engine: rounds, timer, hit resolution, particles, announcements
// and a simple autopilot that plays both sides for the demo and screenshots.

import { ARENA, MATCH, FIGHTERS, clamp, makeRng } from './config.js';
import { Fighter, STATE } from './fighters.js';

export const PHASE = {
  INTRO: 'intro',
  FIGHT: 'fight',
  ROUND_END: 'roundEnd',
  MATCH_END: 'matchEnd',
};

export class Particle {
  constructor(x, y, vx, vy, life, size, color) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.color = color;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 900 * dt;
    this.life -= dt;
  }
}

export class Engine {
  constructor(defA = FIGHTERS.kira, defB = FIGHTERS.bramble, seed = 1) {
    this.rng = makeRng(seed);
    this.p1 = new Fighter(defA, 1, 300);
    this.p2 = new Fighter(defB, -1, 900);
    this.phase = PHASE.INTRO;
    this.phaseTime = 0;
    this.round = 1;
    this.timer = MATCH.roundSeconds;
    this.announce = 'ROUND 1';
    this.announceTime = 0;
    this.particles = [];
    this.floaters = []; // damage numbers: {x, y, text, life, color}
    this.hitstop = 0;
    this.shake = 0;
    this.winner = null;
    this.roundWinner = null;
    this.timeScale = 1;
    this.events = [];
  }

  get fighters() {
    return [this.p1, this.p2];
  }

  startRound() {
    this.p1.reset(300, 1);
    this.p2.reset(900, -1);
    this.phase = PHASE.INTRO;
    this.phaseTime = 0;
    this.timer = MATCH.roundSeconds;
    this.announce = `ROUND ${this.round}`;
    this.announceTime = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.roundWinner = null;
    this.events.push('roundStart');
  }

  startMatch() {
    this.round = 1;
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.winner = null;
    this.startRound();
  }

  burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = this.rng() * Math.PI * 2;
      const s = speed * (0.4 + this.rng() * 0.8);
      this.particles.push(
        new Particle(x, y, Math.cos(a) * s, Math.sin(a) * s - 120, 0.35 + this.rng() * 0.3, 3 + this.rng() * 5, color),
      );
    }
  }

  floater(x, y, text, color) {
    this.floaters.push({ x, y, text, life: 0.9, color });
  }

  /** Resolve one attack box against the other fighter. */
  resolveHits() {
    const pairs = [
      [this.p1, this.p2],
      [this.p2, this.p1],
    ];
    for (const [attacker, defender] of pairs) {
      const box = attacker.attackBox();
      if (!box || !attacker.attack || attacker.attack.hitLanded) continue;
      const body = defender.bodyBox();
      const overlap =
        box.x < body.x + body.w && box.x + box.w > body.x &&
        box.y < body.y + body.h && box.y + box.h > body.y;
      if (!overlap) continue;
      attacker.attack.hitLanded = true;
      const { data } = attacker.attack;
      const result = defender.takeHit(data, attacker.facing);
      const hx = defender.centerX;
      const hy = defender.y - defender.height * 0.7;
      if (result === 'blocked') {
        this.burst(hx, hy, '#9fd8ff', 8, 260);
        this.floater(hx, hy - 20, 'BLOCK', '#9fd8ff');
        this.events.push('block');
        this.hitstop = 0.03;
      } else {
        const big = data.damage >= 12;
        this.burst(hx, hy, big ? '#ffd23f' : '#ff9a3d', big ? 22 : 14, big ? 520 : 380);
        this.burst(hx, hy, '#ffffff', 6, 300);
        this.floater(hx, hy - 24, `-${data.damage}`, big ? '#ffd23f' : '#ffffff');
        this.events.push(big ? 'heavyHit' : 'hit');
        this.hitstop = data.hitstop;
        this.shake = big ? 10 : 5;
        attacker.meter = clamp(attacker.meter + data.meter, 0, MATCH.maxMeter);
        if (result === 'ko') {
          this.endRound(attacker === this.p1 ? this.p1 : this.p2);
        }
      }
    }
  }

  endRound(winner) {
    this.roundWinner = winner;
    winner.roundsWon += 1;
    this.phase = PHASE.ROUND_END;
    this.phaseTime = 0;
    if (winner === this.p1) {
      this.p2.state = STATE.KO;
      this.p1.state = STATE.WIN;
    } else {
      this.p1.state = STATE.KO;
      this.p2.state = STATE.WIN;
    }
    this.announce = 'K.O.!';
    this.announceTime = 0;
    this.events.push('ko');
    this.shake = 14;
    this.hitstop = 0;
  }

  endRoundTimeout() {
    const winner = this.p1.health === this.p2.health ? null : this.p1.health > this.p2.health ? this.p1 : this.p2;
    if (winner) {
      this.roundWinner = winner;
      winner.roundsWon += 1;
      this.announce = 'TIME!';
    } else {
      this.roundWinner = null;
      this.announce = 'DRAW!';
    }
    this.phase = PHASE.ROUND_END;
    this.phaseTime = 0;
    this.announceTime = 0;
    this.events.push('ko');
  }

  /** One fixed step of the match. `moves` are per-player {axis, jump, block} + attacks. */
  step(dt, move1, attacks1, move2, attacks2) {
    this.events = [];
    this.phaseTime += dt;
    if (this.announceTime < 10) this.announceTime += dt;

    if (this.hitstop > 0) {
      this.hitstop -= dt;
      this.updateFx(dt);
      return this.events;
    }

    if (this.phase === PHASE.INTRO) {
      if (this.phaseTime > 0.7) {
        this.announce = 'FIGHT!';
        this.announceTime = 0;
      }
      if (this.phaseTime > 1.5) {
        this.phase = PHASE.FIGHT;
        this.phaseTime = 0;
      }
      this.updateFx(dt);
      return this.events;
    }

    if (this.phase === PHASE.FIGHT) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = 0;
        this.endRoundTimeout();
        this.updateFx(dt);
        return this.events;
      }
      // Face each other.
      this.p1.facing = this.p1.centerX <= this.p2.centerX ? 1 : -1;
      this.p2.facing = this.p2.centerX <= this.p1.centerX ? 1 : -1;
      this.events.push(...this.p1.update(dt, move1, attacks1));
      this.events.push(...this.p2.update(dt, move2, attacks2));
      this.resolveHits();
      // Keep the fighters from walking through each other.
      const a = this.p1;
      const b = this.p2;
      if (a.x < b.x + b.width && a.x + a.width > b.x && Math.abs(a.y - b.y) < 40) {
        const overlap = a.x + a.width - b.x;
        const push = overlap / 2;
        if (a.centerX < b.centerX) {
          a.x = clamp(a.x - push, ARENA.leftWall, ARENA.rightWall - a.width);
          b.x = clamp(b.x + push, ARENA.leftWall, ARENA.rightWall - b.width);
        } else {
          a.x = clamp(a.x + push, ARENA.leftWall, ARENA.rightWall - a.width);
          b.x = clamp(b.x - push, ARENA.leftWall, ARENA.rightWall - b.width);
        }
      }
      this.updateFx(dt);
      return this.events;
    }

    if (this.phase === PHASE.ROUND_END) {
      this.p1.update(dt, { axis: 0, jump: false, block: false }, []);
      this.p2.update(dt, { axis: 0, jump: false, block: false }, []);
      this.updateFx(dt);
      if (this.phaseTime > 2.2) {
        if (this.p1.roundsWon >= MATCH.roundsToWin || this.p2.roundsWon >= MATCH.roundsToWin) {
          this.winner = this.p1.roundsWon >= MATCH.roundsToWin ? this.p1 : this.p2;
          this.phase = PHASE.MATCH_END;
          this.phaseTime = 0;
          this.announce = `${this.winner.def.name} WINS!`;
          this.announceTime = 0;
        } else {
          this.round += 1;
          this.startRound();
        }
      }
      return this.events;
    }

    // MATCH_END: winner idles, loser stays down.
    this.p1.update(dt, { axis: 0, jump: false, block: false }, []);
    this.p2.update(dt, { axis: 0, jump: false, block: false }, []);
    this.updateFx(dt);
    return this.events;
  }

  updateFx(dt) {
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 40);
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      this.particles[i].update(dt);
      if (this.particles[i].life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floaters.length - 1; i >= 0; i -= 1) {
      this.floaters[i].life -= dt;
      this.floaters[i].y -= 46 * dt;
      if (this.floaters[i].life <= 0) this.floaters.splice(i, 1);
    }
  }

  /** Autopilot: a simple bot that walks in, attacks in range, blocks sometimes. */
  autopilot(fighter, foe, dt) {
    const rng = this.rng;
    const dist = Math.abs(fighter.centerX - foe.centerX);
    const dir = foe.centerX > fighter.centerX ? 1 : -1;
    const move = { axis: 0, jump: false, block: false };
    const attacks = [];
    if (fighter.busy) return { move, attacks };
    const foeAttacking = foe.state === STATE.ATTACK;
    if (foeAttacking && dist < 180 && rng() < 0.45) {
      move.block = true;
      return { move, attacks };
    }
    if (dist > 110) {
      move.axis = dir;
      if (rng() < 0.004) move.jump = true;
    } else {
      const roll = rng();
      if (fighter.meter >= MATCH.maxMeter && roll < 0.08) attacks.push('special');
      else if (roll < 0.22) attacks.push('jab');
      else if (roll < 0.38) attacks.push('kick');
      else if (roll < 0.48) attacks.push('heavy');
      else if (roll < 0.6) move.axis = -dir;
    }
    return { move, attacks };
  }
}

export { FIGHTERS };
