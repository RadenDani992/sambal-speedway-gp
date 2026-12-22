# sambal-speedway-gp

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/RadenDani992/sambal-speedway-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/RadenDani992/sambal-speedway-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Sambal Speedway GP** — an original sunset kart racer on the Volcano Bay
circuit. Eight karts grid up under the gantry, you start on the back row,
and three laps later somebody crosses the finish first. Make it you.

- **Drift with intent:** hold Shift through a corner, blue sparks turn
  orange, release for a mini-turbo.
- **Items that create comebacks:** drive through the glowing ? boxes for
  a Sambal Chili boost, a Coconut Shield that eats one hit, or a Durian
  Drop that spins a rival exactly once. Trailing karts draw stronger items.
- **A shortcut worth finding:** cut the sand inside the Palm Hairpin for
  boost pads — brave, fast, and easy to overcook.
- **A living circuit:** Lagoon Sweep, Volcano Climb, Harbour S-curves and
  the Sunset Sweep, with palms, lanterns, boats, a smoking volcano,
  synthesized engine/drift/item sound and a pentatonic sunset loop.
  No assets, no libraries, no network requests.

## Play

**[Play Sambal Speedway GP](https://radendani992.github.io/sambal-speedway-gp/game/)**

| Control | Action |
|---|---|
| Arrow keys / WASD | drive, accelerate, brake |
| Shift or Space (hold) | drift — release for boost |
| E, Enter or click | use item |
| Mouse move + hold | steer and accelerate |
| Touch buttons | steer, gas, drift, item |
| P / Esc | pause and help |
| F | reset kart to the road |
| R | restart race |
| M | mute |

## Run locally

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` through any static file server. The hand-in
program is `main.ts`: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

## Layout

- `game/index.html`, `game/style.css` — page shell
- `game/src/main.js` — boot, race state machine, player physics
- `game/src/track.js` — the Volcano Bay circuit, corners, shortcut, minimap
- `game/src/racers.js` — grid, rival driving brains, standings
- `game/src/items.js` — item boxes, comeback weighting, hazards, icons
- `game/src/kart-art.js` — karts and drivers, drawn from behind
- `game/src/scenery.js` — sunset backdrop, palms, lanterns, gantry
- `game/src/render.js` — pseudo-3D road projection and layering
- `game/src/hud.js` — lap counter, position, item slot, minimap, screens
- `game/src/audio.js` — synthesized engine, drift, jingles, music
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/particles.js` — sparks, flames, dust, confetti
- `game/src/shots.js` — deterministic screenshot presets
- `screenshots/` — four real renders of the game running
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
