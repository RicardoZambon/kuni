# Simulator output

Made by `npm run sim -- --write`.

792 games, 24 seeds per line, 148 s with 8 workers.

| Seat 0 | Wins | Survives | Mean fiefs | Moons | Ends by conquest |
|---|---|---|---|---|---|
| plays balanced | 42% | 92% | 4.9 | 50 | 75% |
| plays fierce | 42% | 92% | 5.2 | 45 | 88% |
| plays patient | 25% | 100% | 5.5 | 48 | 88% |
| plays raider | 21% | 88% | 4.0 | 50 | 79% |
| plays rich | 21% | 96% | 5.1 | 49 | 79% |
| plays sly | 42% | 96% | 4.9 | 50 | 83% |
| only spear | 21% | 96% | 4.8 | 48 | 92% |
| only archer | 29% | 96% | 5.4 | 50 | 75% |
| only cavalry | 0% | 17% | 0.2 | 49 | 79% |
| only samurai | 0% | 17% | 0.5 | 49 | 79% |
| only sapper | 0% | 25% | 0.5 | 47 | 79% |
| no spear | 25% | 71% | 3.7 | 47 | 88% |
| no archer | 33% | 79% | 4.0 | 53 | 58% |
| no cavalry | 17% | 83% | 4.5 | 47 | 88% |
| no samurai | 13% | 88% | 4.4 | 48 | 92% |
| no sapper | 29% | 92% | 5.0 | 49 | 92% |
| no paddies | 8% | 83% | 2.5 | 51 | 71% |
| no lumber | 50% | 92% | 6.0 | 49 | 92% |
| no mine | 46% | 96% | 5.3 | 51 | 71% |
| no village | 29% | 92% | 4.9 | 51 | 75% |
| no dojo | 25% | 96% | 4.7 | 51 | 63% |
| no stables | 42% | 92% | 5.4 | 51 | 75% |
| no shinobi | 42% | 92% | 5.0 | 51 | 75% |
| no walls | 46% | 92% | 5.2 | 51 | 75% |
| no gate | 46% | 92% | 5.6 | 52 | 79% |
| no towers | 38% | 92% | 5.3 | 50 | 83% |
| no traps | 42% | 92% | 5.0 | 51 | 75% |
| way of the blade | 54% | 92% | 5.8 | 51 | 83% |
| way of the stone | 42% | 92% | 4.9 | 50 | 75% |
| way of the field | 33% | 92% | 5.1 | 48 | 79% |
| way of the shadow | 38% | 96% | 5.7 | 50 | 71% |
| never attacks | 0% | 100% | 1.0 | 54 | 67% |
| no posts, all in the keep | 33% | 88% | 4.8 | 51 | 71% |

| Computer clan | Share of all wins |
|---|---|
| Seat 0 | 29% |
| Iwagaki | 3% |
| Kogane | 32% |
| Kagerō | 6% |
| Hayakaze | 9% |
| Akaoni | 20% |

Battles per game: 44.3, attacker wins 60%. Raids: 9.6, won 87%.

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
