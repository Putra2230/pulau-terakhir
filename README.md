# Pulau Terakhir — Last Island Survival

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Putra2230/pulau-terakhir/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Putra2230/pulau-terakhir/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A 2D top-down survival game built for make.fun's
[**"Make the best survival game" bounty**](https://make.fun/bounty/best-survival-game-20261130-2200)
($100 total, $20 first place).

> Stranded on a remote island. Gather wood, stone, and berries by day,
> build a campfire and a shelter before dark — and drive off the wolves
> that come out at night. How many days can you survive?

## How to play

- **Move** — WASD / arrow keys, or click anywhere to walk there.
- **Gather** — hold **E** near a tree (+2 wood), rock (+2 stone), or berry
  bush (+3 berries). Harvested nodes regrow after 45 seconds.
- **Build** — press **1** for a campfire (5 wood + 3 stone) or **2** for a
  shelter (8 wood + 2 stone). Wolves fear the fire; resting near a fire or
  shelter restores health. The HUD buttons are clickable too.
- **Eat** — press **F** to eat a berry (+30 hunger, +6 health).
- **Fight** — press **Space** to swing your stick and scare wolves away.
- **Pause** — **P**. **Enter** starts and restarts.

Survive the day/night cycle (one day = 120 seconds). Hunger drains
constantly; at zero hunger your health drains. Eating well and resting by
the fire heals you. Each new day is worth +100 points.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no dependencies, no network at runtime: plain ES modules
under `game/`. Screenshots are staged deterministically with
`?shot=start|day|night|built&seed=1`.

## Referral

Built with [make.fun](https://make.fun/r/y42a41xa) — referral code `y42a41xa`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=y42a41xa&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
