# Simulator results

The simulator plays whole games with computer clans in every seat. Seat 0 gets a style or a limit, and we compare how often it wins. The last recorded run played 840 games, 24 for each line. The full tables are in [the simulator output](simulation-data.md).

With 24 games, a result can move about 10 points by luck. Small gaps mean nothing.

## What it shows

- **Games end.** An average game lasts about 50 of the 60 moons. About 80% end by conquest and the rest by score.
- **No style always wins.** The six styles win between 29% (raider) and 50% (fierce). An equal share among six clans would be 17%.
- **Three troops cannot stand alone.** Only cavalry, only samurai or only sappers win 0%. A mixed army wins 46%.
- **Leaving out one troop** gives between 17% (no archers) and 46% (no sappers).
- **Paddies are the one building nobody can skip.** Without better paddies the seat wins 4%. Leaving out any other building gives between 25% and 58%.
- **No house way dominates.** The five ways win between 33% and 46%.
- **An ally does not decide the game.** A clan that looks for an ally and calls it often wins 42%, against 46% without.
- **Hiding does not win.** A clan that never attacks survives every time, but never wins.
- **Posts matter in a battle.** With 180 attackers against 190 defenders, a good arrangement always holds. With all men in the keep, it holds 18% of the time.

## Weak points

- Posts matter clearly in one battle, but less in a whole game between computer clans. A clan that keeps all men in the keep wins 29%, against 46%. The gap is only a little larger than luck.
- The lumber camp shows no gain for the computer clans: without it they win 58%. The sappers and the house of shadows show none either. The computer may use them badly.
- The rivals are not equal. Kogane wins 31% of all games and Iwagaki 2%. This gives each rival its own weight, but Iwagaki may be too passive.
- An army of only spearmen or only archers wins 42%, about as much as a mixed one.
- The computer plays both sides. A person may find a strong plan that it never tries.

## Run it again

`npm run sim` plays 10 games for each line in about a minute. Add `-- --games 24 --write` to record a longer run, which takes about two minutes. `--only` runs some groups.
