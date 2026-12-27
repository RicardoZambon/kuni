# Simulator results

The simulator plays whole games with computer clans in every seat. Seat 0 gets a style or a limit, and we compare how often it wins. The last recorded run played 840 games, 24 for each line. The full tables are in [the simulator output](simulation-data.md).

Small gaps mean nothing with few games. The balance pass below used a larger run.

## Balance pass: before and after

The "before" run has 80 games for each line. The "after" run has 400. The ± is two standard errors, so a gap larger than both margins is not luck.

| Seat 0 | Before | After |
|---|---|---|
| Mixed army, balanced style | 46% ±11 | 27% ±4 |
| Only spearmen | 38% ±11 | 18% ±4 |
| Only archers | 38% ±11 | 12% ±3 |
| No lumber camp | 43% ±11 | 18% ±4 |

| Share of all wins | Before | After | Survives before | Survives after |
|---|---|---|---|---|
| Seat 0 | 41% | 19% ±2 | | 62% |
| Iwagaki | 2% ±1 | 9% ±1 | 31% | 60% |
| Kogane | 32% ±4 | 16% ±2 | 76% | 54% |
| Kagerō | 3% | 15% ±2 | | 51% |
| Hayakaze | 7% | 19% ±2 | | 46% |
| Akaoni | 15% | 23% ±2 | | 47% |

**Why it was wrong, and what changed**

- **Iwagaki was locked in.** Its home was poor in rice and had three strong neighbours. It now starts on the coast, with better paddies and works. It also attacks a little earlier.
- **Rivals started unequal.** Each one now starts with works that fit its character.
- **One kind of troop had no weakness.** A mixed army now fights up to about 40% better in a siege, because one troop covers the other. Raids do not change. Spearmen are weaker against spearmen and archers.
- **Wood had no use.** Rice limited everything, and wood piled up. Works now cost more wood and less rice. The lumber camp gives more wood and a little food. The computer sells spare wood by caravan.

The player seat wins less than before, because all rivals are stronger. An equal share among six clans is 17%. A person can choose the calm level.

## What it shows

These lines have only 24 games each. One line can move almost 20 points by luck.

- **Games end.** An average game lasts about 49 of the 60 moons. About three in four end by conquest and the rest by score.
- **No style always wins.** The six styles win between 17% and 33%.
- **Three troops cannot stand alone.** Only cavalry, only samurai or only sappers win 0%.
- **Spearmen and archers are the base.** Without spearmen the seat wins 0%, and without archers 8%.
- **No house way dominates.** The five ways win between 13% and 29%.
- **Hiding does not win.** A clan that never attacks survives almost every time, but never wins.

## Weak points

- Akaoni still wins more than twice as often as Iwagaki.
- Sappers, stables, the house of shadows, towers and traps show no gain for the computer clans. The computer may use them badly.
- Posts matter clearly in one battle, but less in a whole game between computer clans.
- The computer plays both sides. A person may find a strong plan that it never tries.
- No run has several people. The numbers for a world of friends are not measured.

## Run it again

`npm run sim` plays 10 games for each line in about a minute. Add `-- --games 24 --write` to record a longer run, which takes about two minutes. `--only` runs some groups. `--lines "plays balanced,only spear"` runs only these lines, so many more games fit in the same time.
