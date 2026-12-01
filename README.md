[![competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/vansouthrace/tidebreak-arcade/rank.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/vansouthrace/tidebreak-arcade/reward.svg)](https://make.fun/competitions/best-arcade-game-20261201-2000)

# Tidebreak — Ride the Ember Current

An original arcade game for the [make.fun "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000): steer a little lantern skiff down a dark river at night, catch the gold drift-orbs, dodge the rocks and mines, and skim past danger for near-miss bonuses while the current keeps getting faster.

## How to play

- **Steer** with Arrow keys / WASD, or move the mouse — the skiff eases toward your pointer.
- **The current drags you downstream.** Fight it: orbs drift past quickly, and the banks are not the only danger.
- **Catch gold orbs** for +10 each. Chain them within 2.5 seconds to build a combo; every 5 chained orbs raises the multiplier, up to x5.
- **Dodge rocks and mines.** Mines start appearing from wave 2 and pulse red — give them room.
- **Near miss pays +25.** Slip past a rock or mine close beside your skiff without touching it. Risk is the fastest way to a big score — but one touch costs a lantern.
- **Waves:** every 20 orbs clears a wave (+100 bonus) and the river flows faster with denser spawns.
- **Lives:** 3 lanterns, shown top-right. A hit costs one lantern, breaks your combo, and grants 2.2 seconds of blinking safety. At 0 lives the run ends and the game-over screen shows your final score, wave, and orbs caught.
- **Keys:** Enter/click to launch and restart (R works too), P pause, M mute.

## The look and sound

A dark teal river at night: glowing gold orbs, fireflies over reed banks, a wooden skiff carrying one warm lantern, screen shake and particle bursts on every hit. All sound is synthesized live with WebAudio — pickup blips that climb in pitch with your combo, a near-miss shimmer, a wave-clear arpeggio, and a quiet river drone. No audio files, no images, no network requests: the whole game is hand-written canvas code.

## How it runs

Static files under `game/` — open `game/index.html` in desktop Chrome (serve the folder with any static server) and play. `main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell and canvas
- `game/style.css` — page frame around the canvas
- `game/src/config.js` — tuning constants and the seeded RNG
- `game/src/audio.js` — synthesized WebAudio sounds and the river drone
- `game/src/input.js` — keyboard + mouse input
- `game/src/world.js` — simulation: skiff, current, spawning, collisions, waves
- `game/src/render.js` — all canvas painting: river, banks, skiff, HUD, menus
- `game/src/shots.js` — deterministic `?shot=start|play|end` states for screenshots
- `game/src/main.js` — frame loop and state machine
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real renders of the game in a browser (cover first)

## License

MIT — see [LICENSE](LICENSE).
