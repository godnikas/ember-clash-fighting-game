// The fighters: state, moves, damage and knockback for one combatant.
// States: idle, walk, jump, crouch, block, attack, hit, ko, win.
// An attack runs startup -> active (one hit lands) -> recover; a hit while
// blocking becomes a chip-damage block instead of a full hit.

import { ARENA, MATCH, clamp } from './config.js';

export const STATE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  CROUCH: 'crouch',
  BLOCK: 'block',
  ATTACK: 'attack',
  HIT: 'hit',
  KO: 'ko',
  WIN: 'win',
};

export class Fighter {
  constructor(def, side, x) {
    this.def = def;
    this.side = side; // 1 faces right, -1 faces left
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.width = def.width;
    this.height = def.height;
    this.health = MATCH.maxHealth;
    this.meter = 0;
    this.state = STATE.IDLE;
    this.stateTime = 0;
    this.attack = null; // { key, data, hitLanded, phase }
    this.attackTime = 0;
    this.facing = side;
    this.onGround = true;
    this.walkPhase = 0;
    this.flash = 0; // white hit-flash timer
    this.roundsWon = 0;
    this.koFall = 0;
  }

  get centerX() {
    return this.x + this.width / 2;
  }

  get feetY() {
    return this.y;
  }

  get busy() {
    return (
      this.state === STATE.ATTACK ||
      this.state === STATE.HIT ||
      this.state === STATE.KO ||
      this.state === STATE.WIN
    );
  }

  reset(x, side) {
    this.x = x;
    this.side = side;
    this.facing = side;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.health = MATCH.maxHealth;
    this.meter = 0;
    this.state = STATE.IDLE;
    this.stateTime = 0;
    this.attack = null;
    this.flash = 0;
    this.koFall = 0;
  }

  /** Start an attack if able; returns true when it started. */
  tryAttack(key) {
    if (this.busy || !this.onGround) return false;
    const data = this.def.moves[key];
    if (!data) return false;
    if (key === 'special' && this.meter < MATCH.maxMeter) return false;
    this.attack = { key, data, hitLanded: false };
    this.attackTime = 0;
    this.state = STATE.ATTACK;
    this.stateTime = 0;
    if (key === 'special') this.meter = 0;
    return true;
  }

  /** Apply a hit. Returns 'blocked' | 'hit' | 'ko'. */
  takeHit(data, attackerFacing) {
    if (this.state === STATE.KO) return 'hit';
    const blocking =
      (this.state === STATE.BLOCK || this.state === STATE.CROUCH) &&
      this.facing !== attackerFacing;
    if (blocking) {
      this.health = Math.max(0, this.health - 1);
      this.meter = clamp(this.meter + 4, 0, MATCH.maxMeter);
      this.vx = attackerFacing * 90;
      return 'blocked';
    }
    this.health = Math.max(0, this.health - data.damage);
    this.meter = clamp(this.meter + data.meter * 0.5, 0, MATCH.maxMeter);
    this.vx = attackerFacing * data.push;
    this.flash = 0.12;
    this.attack = null;
    if (this.health <= 0) {
      this.state = STATE.KO;
      this.stateTime = 0;
      this.vy = -320;
      this.onGround = false;
      return 'ko';
    }
    this.state = STATE.HIT;
    this.stateTime = 0;
    return 'hit';
  }

  /** Per-frame update: movement, gravity, attack timing. Returns events. */
  update(dt, move, attacks) {
    const events = [];
    this.stateTime += dt;
    if (this.flash > 0) this.flash -= dt;

    if (this.state === STATE.KO) {
      this.koFall += dt;
      this.vy += MATCH.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= ARENA.groundY) {
        this.y = ARENA.groundY;
        this.vy = 0;
        this.onGround = true;
      }
      this.vx *= 0.9;
      this.x = clamp(this.x + this.vx * dt, ARENA.leftWall, ARENA.rightWall - this.width);
      return events;
    }

    if (this.state === STATE.HIT) {
      if (this.stateTime > 0.28) {
        this.state = STATE.IDLE;
        this.stateTime = 0;
      }
    } else if (this.state === STATE.ATTACK && this.attack) {
      this.attackTime += dt;
      const { data } = this.attack;
      const total = data.startup + data.active + data.recover;
      if (this.attack.key === 'special') {
        // The special lunges forward during its active window.
        if (this.attackTime > data.startup && this.attackTime < data.startup + data.active) {
          this.vx = this.facing * 620;
        } else {
          this.vx = 0;
        }
      }
      if (this.attackTime >= total) {
        this.attack = null;
        this.state = STATE.IDLE;
        this.stateTime = 0;
        this.vx = 0;
      }
    } else if (this.state !== STATE.WIN) {
      // Free movement.
      if (move.block && this.onGround) {
        this.state = STATE.BLOCK;
        this.vx = 0;
      } else if (move.axis !== 0 && this.onGround) {
        this.state = STATE.WALK;
        this.vx = move.axis * this.def.speed;
        this.walkPhase += dt * 11;
      } else if (!this.onGround) {
        this.state = STATE.JUMP;
      } else {
        this.state = STATE.IDLE;
        this.vx = 0;
      }
      if (move.jump && this.onGround) {
        this.vy = -this.def.jump;
        this.onGround = false;
        this.state = STATE.JUMP;
        events.push('jump');
      }
      for (const key of attacks) {
        if (this.tryAttack(key)) {
          events.push(key === 'special' ? 'special' : 'swing');
          break;
        }
      }
    }

    // Gravity and floor.
    if (!this.onGround) {
      this.vy += MATCH.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= ARENA.groundY) {
        this.y = ARENA.groundY;
        this.vy = 0;
        this.onGround = true;
        if (this.state === STATE.JUMP) {
          this.state = STATE.IDLE;
          this.stateTime = 0;
        }
      }
    }
    this.x = clamp(this.x + this.vx * dt, ARENA.leftWall, ARENA.rightWall - this.width);
    // Friction while sliding from a hit.
    if (this.state === STATE.HIT) this.vx *= 0.86;
    return events;
  }

  /** The attack's reach box while it is in its active window, else null. */
  attackBox() {
    if (this.state !== STATE.ATTACK || !this.attack) return null;
    const { data } = this.attack;
    if (this.attackTime < data.startup || this.attackTime > data.startup + data.active) return null;
    const front = this.facing === 1 ? this.x + this.width : this.x;
    const x0 = this.facing === 1 ? front : front - data.range;
    return { x: x0, y: this.y - this.height - 6, w: data.range, h: this.height + 6 };
  }

  bodyBox() {
    const crouch = this.state === STATE.CROUCH || this.state === STATE.BLOCK;
    const h = crouch ? this.height * 0.78 : this.height;
    return { x: this.x, y: this.y - h, w: this.width, h };
  }
}
