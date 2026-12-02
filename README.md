# CROSSBLOOM — a glasshouse of impossible plants

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/RieryBuild/makefun-best-gardening-game-20261201-2200-r3/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/RieryBuild/makefun-best-gardening-game-20261201-2200-r3/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A gardening game set in an evening glasshouse. Plant vegetables and flowers
in sixteen beds, water them, and harvest — but the real game is the cross:
plant two compatible crops side by side, let them both ripen, and at sleep
they breed a brand-new hybrid seed. Twelve hybrids hide in the Seed
Catalogue, each with its own shape and colour, each selling at a premium.
A Collector pays extra for the first of every hybrid and posts a standing
order each day. Four seasons, 28 days, one year goal: 800c.

## Play

- **WASD / arrows** — move the gardener (she always carries her watering can)
- **Click a bed** — plant the selected seed, water a thirsty bed, harvest a
  ready crop (Space does the same on the cursor bed)
- **1–8** — select a base seed; click a seed cell to select, its **+** corner
  to buy one
- **Click a harvest stack** — sell it at today's price; **Sell all** sells
  everything (and fills the Collector's order when it covers it)
- **C** — open the Seed Catalogue (all 12 hybrids, found and still hidden)
- **N** — sleep: the night grows crops, breeds crosses, settles weather
- **P** — pause · **M** — mute

## Systems

- **8 base crops on different schedules** (1–4 days): turnip, spinach,
  beetroot, aubergine, pansy, zinnia, orchid, moonflower. In-season crops
  yield ×2 and grow at full speed; out-of-season crops grow half as fast.
- **Hybridization**: 12 hybrids, each from one exact pair of base crops
  (every crop sits in exactly 3 pairs). Two compatible crops, adjacent and
  both ready at sleep, breed one hybrid seed. Hybrids are season-neutral —
  they grow at full speed in every season — and sell at a premium. The first
  cross of a pair pays a +8c Collector's prize.
- **Weather**: rain waters every bed free; frost stalls tender crops
  (turnip, spinach, beetroot, pansy, moonflower are hardy); heatwave dries
  beds out.
- **Market**: prices wander daily by a few coins (bounded random walk, floor
  4c, ceiling 2x base); the Collector's daily order pays +4c.
- **Soil that carries**: moisture and fertility persist between days — a crop
  drinks 1 moisture a night, a dry bed stalls, harvest drains 1 fertility,
  a fallow bed regains 1 overnight; at 0 fertility crops grow half as fast.
- **Seasons & goals**: 4 seasons × 7 days, each with a cumulative
  gross-earnings goal (150/350/550/800c — the last one is the year goal);
  year goal 800c, graded S–E.

## Run it

```sh
node serve.ts
```

Then open http://127.0.0.1:8080.

## Build

- `game/` — plain static files, no build step, no network. `node serve.ts`
  then open http://127.0.0.1:8080.
- `main.ts` (Node 22 stdlib only) copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- Screenshots are deterministic `?shot=` scenes, re-renders byte-identical
  from the fixed seed.

---

<sub>Entered on [make.fun](https://make.fun/?ref=wa8s3t3t&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
