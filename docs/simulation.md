# Simulator results

The simulator plays whole games with computer clans in every seat. Seat 0 gets a style or a limit, and we compare how often it wins. The last recorded run played 792 games, 24 for each line. The full tables are in [the simulator output](simulation-data.md).

With 24 games, a result can move about 10 points by luck. Small gaps mean nothing.

## What it shows

- **Games end.** An average game lasts about 50 of the 60 moons. About 80% end by conquest and the rest by score.
- **No style wins always.** The six styles win between 17% (raider) and 46% (fierce). An equal share among six clans would be 17%.
- **No single troop is enough.** An army of only spearmen wins 25% and only archers 33%, against 33% for a mixed army. Only cavalry, only samurai or only sappers win 0%.
- **Mixed troops help.** Leaving out one troop lowers the wins to between 8% and 25%. Samurai are missed the most.
- **No building is a trick.** Leaving out one building gives between 25% and 42%, close to the normal 33%. Paddies are the exception: without better paddies the seat wins 4%.
- **No house way dominates.** They win between 29% and 46%.
- **Hiding does not win.** A clan that never attacks survives every time, but never wins.
- **Posts matter in a battle.** With 180 attackers against 190 defenders, a good arrangement always holds. With all men in the keep, it holds 18% of the time.

## Weak points

- Posts matter in one battle, but not yet in a whole game between computer clans. A clan that keeps all men in the keep wins 38%, about the same as normal.
- The lumber camp, mine and walls show no clear gain for the computer clans. They may use these buildings badly.
- The rivals are not equal. Kogane wins 32% of all games and Iwagaki 2%. This gives each rival its own weight, but Iwagaki may be too passive.
- An army of only archers does as well as a mixed one for a computer clan.
- The computer plays both sides. A person may find a strong plan that it never tries.

## Run it again

`npm run sim` plays 10 games for each line in about a minute. Add `-- --games 24 --write` to record a longer run, which takes about two minutes. `--only` runs some groups.
