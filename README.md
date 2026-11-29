# Ember Clash — a two-player fighting game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/godnikas/ember-clash-fighting-game/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/godnikas/ember-clash-fighting-game/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

**Ember Clash** is an original two-player fighting game that runs offline in a
desktop browser from static files. Kira the ember fox faces Bramble the moss
golem on a sunset terrace: health bars, a 60-second round timer, best-of-three
rounds, jabs, kicks, heavy attacks with distinct reach and recovery, blocking,
a meter that charges into a special move, hitstop, screen shake, hit sparks,
damage numbers and procedural WebAudio sound.

## How to play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open
http://localhost:8080).

- **Player 1:** A/D move · W jump · S block · F jab · G kick · H heavy · T special
- **Player 2:** ←/→ move · ↑ jump · ↓ block · , jab · . kick · / heavy · Right-Shift special
- **Menu:** pick fighters with A/D (P1) and ←/→ (P2), ENTER or click FIGHT
- **During a match:** P pauses, M mutes

First to win 2 rounds takes the match. Blocking stops most damage (1 chip).
A full meter unleashes the fighter's special: Kira's Ember Burst or Bramble's
Boulder Rush.

## Layout

- `game/` — the playable game (plain static files, no build step, no network)
  - `game/index.html`, `game/src/config.js` (fighters & moves), `game/src/input.js`,
    `game/src/audio.js` (procedural WebAudio), `game/src/fighters.js` (fighter
    state machine), `game/src/engine.js` (match, rounds, hits, autopilot),
    `game/src/render.js` (stage, sprites, HUD), `game/src/shots.js` (screenshot
    scenes), `game/src/main.js` (screens & frame loop)
- `screenshots/` — 4 real renders of the game in a browser
- `main.ts` — the program that hands the game in (writes game/, screenshots/
  and dossier.json to /output)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Entry

Built for the make.fun competition
[Make the best two-player fighting game](https://make.fun/c/best-two-player-fighting-game-20261129-1200).
