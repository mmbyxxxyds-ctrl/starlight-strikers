# Starlight Strikers

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/mmbyxxxyds-ctrl/starlight-strikers/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/mmbyxxxyds-ctrl/starlight-strikers/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

A complete, original 5v5 arcade soccer game for [make.fun's best soccer game competition](https://make.fun/c/best-soccer-game-20261207-1600). It plays offline in a desktop browser from its own files — no network requests, no libraries, just Canvas 2D and vanilla JavaScript, with synthesized WebAudio sound.

## The game

Under the night lights, Starlight (star blue) take on Ember (ember orange) in a two-minute match. Control the player nearest the ball, shape the move with passes, and shoot before the Ember keeper reads you.

- **Move**: WASD or arrow keys — control switches automatically to the Starlight player nearest the ball.
- **Pass**: Space or K — a pass that travels, with a lead for a moving teammate.
- **Shoot**: Shift or J — a powerful shot rises off the ground; a soft tap keeps it low.
- **Sprint**: hold the move keys hard and your player sprints, draining the stamina bar; ease off and it recovers.
- **Mouse**: click the pitch to aim a pass toward that spot.
- **Match flow**: kickoff, two minutes on the clock, goals with a roaring crowd, full time, then press R to play again.
- **Screenshots**: open the game with `?shot=1`, `?shot=2` or `?shot=3` to stage kickoff, a shot on goal, and full time — each stage runs the same state the match itself reaches.

## How to run

```sh
cd game && python3 -m http.server 8123
```

Then open http://127.0.0.1:8123/index.html in a desktop browser.

## How to hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json` with the vendored make.fun library.
