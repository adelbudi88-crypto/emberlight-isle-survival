# Emberlight Isle — a survival game

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/adelbudi88-crypto/emberlight-isle-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/adelbudi88-crypto/emberlight-isle-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A castaway on a volcanic island. Gather wood, stone, berries and resin by
day; craft a torch and palisade walls by dusk; survive the wolves that hunt
when night falls. Hunger drains, the day turns, and every piece of wood is a
choice: light for the night, or a wall against it.

**Play:** `node serve.ts`, then open http://localhost:8080 in desktop Chrome.
WASD/arrows to move, E to gather, Q to eat a berry, C to craft, Space to
thrust the spear, P to pause. No network request, no build step, no library.

**Entry:** `best-survival-game-20261130-2200` on make.fun. The program at
`main.ts` hands the game in: it copies `game/` and `screenshots/` to
`/output` and writes `/output/dossier.json` with the kit's `buildDossier`.
