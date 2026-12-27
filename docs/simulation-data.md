# Simulator output

Made by `npm run sim -- --write`.

840 games, 24 seeds per line, 118 s with 11 workers.

| Seat 0 | Wins | Survives | Mean fiefs | Moons | Ends by conquest |
|---|---|---|---|---|---|
| plays balanced | 29% ±19 | 50% | 2.9 | 48 | 79% |
| plays fierce | 17% ±15 | 54% | 2.6 | 44 | 79% |
| plays patient | 17% ±15 | 67% | 2.8 | 48 | 71% |
| plays raider | 33% ±19 | 50% | 3.1 | 47 | 71% |
| plays rich | 17% ±15 | 83% | 3.9 | 49 | 79% |
| plays sly | 17% ±15 | 58% | 2.8 | 51 | 71% |
| only spear | 25% ±18 | 50% | 2.8 | 50 | 67% |
| only archer | 13% ±14 | 88% | 3.5 | 49 | 75% |
| only cavalry | 0% ±0 | 0% | 0.0 | 48 | 83% |
| only samurai | 0% ±0 | 0% | 0.0 | 48 | 83% |
| only sapper | 0% ±0 | 0% | 0.0 | 46 | 79% |
| no spear | 0% ±0 | 25% | 0.6 | 49 | 75% |
| no archer | 8% ±11 | 29% | 0.9 | 51 | 67% |
| no cavalry | 4% ±8 | 46% | 1.5 | 49 | 83% |
| no samurai | 8% ±11 | 46% | 1.6 | 49 | 79% |
| no sapper | 33% ±19 | 63% | 3.6 | 52 | 67% |
| no paddies | 29% ±19 | 54% | 2.8 | 48 | 75% |
| no lumber | 13% ±14 | 50% | 2.0 | 49 | 71% |
| no mine | 25% ±18 | 54% | 3.0 | 50 | 75% |
| no village | 21% ±17 | 46% | 2.2 | 49 | 67% |
| no dojo | 17% ±15 | 58% | 2.1 | 48 | 79% |
| no stables | 29% ±19 | 50% | 3.0 | 48 | 75% |
| no shinobi | 29% ±19 | 50% | 2.9 | 48 | 79% |
| no walls | 21% ±17 | 50% | 2.7 | 50 | 75% |
| no gate | 29% ±19 | 46% | 2.9 | 49 | 75% |
| no towers | 25% ±18 | 50% | 2.8 | 50 | 75% |
| no traps | 29% ±19 | 50% | 2.9 | 48 | 79% |
| way of the blade | 25% ±18 | 54% | 2.9 | 50 | 75% |
| way of the stone | 29% ±19 | 50% | 2.9 | 48 | 79% |
| way of the field | 17% ±15 | 67% | 3.2 | 49 | 88% |
| way of the shadow | 13% ±14 | 38% | 1.8 | 45 | 88% |
| way of the tide | 25% ±18 | 58% | 3.1 | 49 | 79% |
| seeks an ally | 25% ±18 | 54% | 2.4 | 53 | 50% |
| never attacks | 0% ±0 | 96% | 1.0 | 51 | 67% |
| no posts, all in the keep | 21% ±17 | 42% | 2.3 | 50 | 83% |

| Clan | Share of all wins | Survives |
|---|---|---|
| Seat 0 | 18% ±3 | 49% |
| Iwagaki | 11% ±2 | 65% |
| Kogane | 11% ±2 | 48% |
| Kagerō | 18% ±3 | 56% |
| Hayakaze | 16% ±3 | 48% |
| Akaoni | 25% ±3 | 48% |

Battles per game: 54.1, attacker wins 56%. Raids: 10.3, won 84%.

**Fields, same cost on both sides** (attacker in rows, chance to win)

| | spear | archer | cavalry | samurai | sapper |
|---|---|---|---|---|---|
| spear | 9% | 0% | 100% | 0% | 100% |
| archer | 34% | 21% | 0% | 79% | 100% |
| cavalry | 0% | 100% | 9% | 0% | 100% |
| samurai | 100% | 0% | 72% | 11% | 100% |
| sapper | 0% | 0% | 0% | 0% | 0% |

**Gate level 1, attacker spends 1.6 times more** (attacker in rows, chance to win)

| | spear | archer | cavalry | samurai | sapper |
|---|---|---|---|---|---|
| spear | 0% | 0% | 100% | 0% | 100% |
| archer | 52% | 18% | 0% | 76% | 100% |
| cavalry | 0% | 100% | 83% | 0% | 100% |
| samurai | 100% | 100% | 100% | 100% | 100% |
| sapper | 0% | 0% | 0% | 0% | 31% |

**Wall level 1, attacker spends 1.6 times more** (attacker in rows, chance to win)

| | spear | archer | cavalry | samurai | sapper |
|---|---|---|---|---|---|
| spear | 11% | 0% | 100% | 0% | 100% |
| archer | 100% | 41% | 100% | 100% | 100% |
| cavalry | 0% | 0% | 0% | 0% | 1% |
| samurai | 100% | 3% | 100% | 100% | 100% |
| sapper | 0% | 0% | 0% | 0% | 100% |

**Where 190 defenders stand** (works at level 2, chance to hold by attacker size)

| | 180 | 220 | 260 | 300 | 340 | 380 |
|---|---|---|---|---|---|---|
| Arranged by troop type | 100% | 20% | 0% | 0% | 0% | 0% |
| All at the gate | 100% | 42% | 0% | 0% | 0% | 0% |
| All on the wall | 100% | 11% | 0% | 0% | 0% | 0% |
| All in the fields | 96% | 3% | 0% | 0% | 0% | 0% |
| All in the keep | 25% | 0% | 0% | 0% | 0% | 0% |
