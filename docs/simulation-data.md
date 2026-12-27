# Simulator output

Made by `npm run sim -- --write`.

840 games, 24 seeds per line, 118 s with 11 workers.

| Seat 0 | Wins | Survives | Mean fiefs | Moons | Ends by conquest |
|---|---|---|---|---|---|
| plays balanced | 46% | 88% | 5.0 | 47 | 88% |
| plays fierce | 50% | 92% | 5.7 | 47 | 83% |
| plays patient | 33% | 96% | 5.3 | 52 | 71% |
| plays raider | 29% | 79% | 3.7 | 51 | 71% |
| plays rich | 46% | 100% | 5.6 | 49 | 79% |
| plays sly | 33% | 96% | 5.5 | 53 | 54% |
| only spear | 42% | 96% | 5.5 | 51 | 83% |
| only archer | 42% | 100% | 6.3 | 52 | 75% |
| only cavalry | 0% | 17% | 0.3 | 48 | 88% |
| only samurai | 0% | 21% | 0.6 | 49 | 88% |
| only sapper | 0% | 29% | 0.5 | 51 | 71% |
| no spear | 33% | 75% | 3.6 | 52 | 63% |
| no archer | 17% | 75% | 3.3 | 52 | 67% |
| no cavalry | 38% | 83% | 4.8 | 52 | 58% |
| no samurai | 29% | 88% | 4.6 | 51 | 67% |
| no sapper | 46% | 96% | 5.8 | 51 | 79% |
| no paddies | 4% | 83% | 2.1 | 47 | 75% |
| no lumber | 58% | 92% | 6.0 | 49 | 96% |
| no mine | 29% | 83% | 4.4 | 47 | 83% |
| no village | 38% | 79% | 4.6 | 50 | 79% |
| no dojo | 29% | 92% | 4.8 | 49 | 79% |
| no stables | 42% | 88% | 5.2 | 47 | 92% |
| no shinobi | 46% | 88% | 4.9 | 46 | 92% |
| no walls | 38% | 88% | 5.1 | 46 | 96% |
| no gate | 38% | 88% | 4.8 | 46 | 88% |
| no towers | 25% | 79% | 4.0 | 46 | 92% |
| no traps | 42% | 88% | 5.0 | 47 | 83% |
| way of the blade | 46% | 92% | 5.3 | 51 | 67% |
| way of the stone | 46% | 88% | 5.0 | 47 | 88% |
| way of the field | 38% | 79% | 4.9 | 49 | 79% |
| way of the shadow | 38% | 92% | 5.3 | 49 | 79% |
| way of the tide | 33% | 100% | 5.5 | 49 | 83% |
| seeks an ally | 42% | 83% | 4.8 | 51 | 75% |
| never attacks | 0% | 100% | 1.0 | 51 | 75% |
| no posts, all in the keep | 29% | 83% | 4.7 | 50 | 79% |

| Computer clan | Share of all wins |
|---|---|
| Seat 0 | 33% |
| Iwagaki | 2% |
| Kogane | 31% |
| Kagerō | 6% |
| Hayakaze | 7% |
| Akaoni | 20% |

Battles per game: 43.4, attacker wins 60%. Raids: 9.0, won 87%.

**Fields, same cost on both sides** (attacker in rows, chance to win)

| | spear | archer | cavalry | samurai | sapper |
|---|---|---|---|---|---|
| spear | 13% | 6% | 100% | 0% | 100% |
| archer | 14% | 21% | 0% | 100% | 100% |
| cavalry | 0% | 100% | 9% | 0% | 100% |
| samurai | 60% | 0% | 72% | 11% | 100% |
| sapper | 0% | 0% | 0% | 0% | 0% |

**Gate level 1, attacker spends 1.6 times more** (attacker in rows, chance to win)

| | spear | archer | cavalry | samurai | sapper |
|---|---|---|---|---|---|
| spear | 10% | 23% | 100% | 0% | 100% |
| archer | 26% | 18% | 2% | 90% | 100% |
| cavalry | 0% | 100% | 83% | 0% | 100% |
| samurai | 100% | 84% | 100% | 100% | 100% |
| sapper | 0% | 0% | 0% | 0% | 31% |

**Wall level 1, attacker spends 1.6 times more** (attacker in rows, chance to win)

| | spear | archer | cavalry | samurai | sapper |
|---|---|---|---|---|---|
| spear | 35% | 0% | 100% | 3% | 100% |
| archer | 100% | 30% | 100% | 100% | 100% |
| cavalry | 0% | 0% | 0% | 0% | 1% |
| samurai | 100% | 0% | 100% | 100% | 100% |
| sapper | 0% | 0% | 0% | 0% | 100% |

**Where 190 defenders stand** (works at level 2, chance to hold by attacker size)

| | 180 | 220 | 260 | 300 | 340 | 380 |
|---|---|---|---|---|---|---|
| Arranged by troop type | 100% | 37% | 0% | 0% | 0% | 0% |
| All at the gate | 100% | 46% | 0% | 0% | 0% | 0% |
| All on the wall | 100% | 9% | 0% | 0% | 0% | 0% |
| All in the fields | 97% | 2% | 0% | 0% | 0% | 0% |
| All in the keep | 18% | 0% | 0% | 0% | 0% | 0% |
