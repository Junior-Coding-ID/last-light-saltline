# LAST LIGHT: THE SALTLINE

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Junior-Coding-ID/last-light-saltline/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Junior-Coding-ID/last-light-saltline/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Land the silver tarpon before the light dies.**

One evening on the salt line — **17:00 to 19:00**, compressed into 180
seconds. The sun is sinking, the strata are labelled, and the fish worth
real money are deep. Close the day at a gross **DAY VALUE of $360** or
better before dark.

## Play

Open `game/index.html` in a desktop browser. No build, no network, no
dependencies — it runs from `file://`. Add `?seed=N` for a deterministic
evening.

| Input | Action |
|---|---|
| Hold LMB / Space, release | Charge the cast — power is depth (0–34m) |
| A / D (or ← / →) | Work the hanging lure shallower / deeper |
| Click / Space on **HOOK NOW!** | Set the hook (0.9s bite window) |
| Hold LMB / Space | Reel — 5.5m/s, tension climbs |
| Release | Ease off — mandatory through a **SURGE** |
| Tab / L | Sidebar SHOP / LOG |
| 1 / 2 / 3 | Buy Braided Line / Glow Lure / Big Net |
| R | Fish another evening |

## The evening

- **Four species, priced by depth.** Glass Minnow $8 (0–6m), Amber Jack
  $24 (6–14m), Coral Snapper $38 (14–24m), and the **Silver Tarpon $120**
  (24–34m). Cast power is depth, so every cast is a bet on a stratum —
  and the power bar marks where tarpon water starts.
- **The fight is a tension budget.** The hook sets with 28m of line out.
  Hold to reel and tension climbs; every 3–4 seconds the fish **SURGE**s
  and holding through one is how lines die. Pin tension at the cap for
  half a second and it parts; let it go slack and the hook slips. Bring
  the fish inside 2m and it's in the net.
- **Cash is not the score.** DAY VALUE is the gross worth of everything
  you landed; spending cash on gear never lowers it. *Braided Line* $60
  raises the tension cap 25%, *Glow Lure* $45 stretches the bite window
  by 0.4s, *Big Net* $80 widens the landing radius 30%.
- **Last-fish grace.** If 19:00 falls while a fish is on, the clock
  waits. Land it or lose it, then the light dies and the day is judged.

Three tarpon close the day at exactly $360. Almost nobody lands three
tarpon. A snapper-heavy evening with one tarpon late — seven fish, $348
banked at 18:41, the eighth fish breaching in a crown of foam — is the
evening this game is about.

## Screenshots

Four real renders of the game engine (`?scene=1..4` poses each moment
through the same sim and renderer): the silver tarpon half-breaching at
18:41 with $348 banked, the lure hanging in labelled tarpon water at
27m, the shop with a Glow Lure already rigged, and the closed evening
log at 19:00.

## Build / verify

```sh
node tests/sim.test.js                       # headless sim + economy tests
mkdir -p out-test
MAKEFUN_OUTPUT_DIR=out-test node main.ts     # writes out-test/dossier.json
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` via the vendored `vendor/makefun-game.ts` under the
scorer's caps.

## Layout

```
game/index.html     page shell
game/style.css      letterbox
game/src/config.js  species, strata, shop, fight tuning, palette
game/src/sim.js     pure simulation (seeded, no DOM)
game/src/render.js  canvas renderer — bright water, breaching tarpon
game/src/main.js    input, loop, screenshot scenes
tests/sim.test.js   10 headless tests
main.ts             entry builder (dossier)
vendor/             make.fun game library, unchanged
```

MIT licensed.
