# Simulator output

Made by `npm run sim -- --write`.

792 games, 24 seeds per line, 117 s with 11 workers.

| Seat 0 | Wins | Survives | Mean fiefs | Moons | Ends by conquest |
|---|---|---|---|---|---|
| plays balanced | 33% | 92% | 4.9 | 50 | 71% |
| plays fierce | 46% | 92% | 5.5 | 45 | 92% |
| plays patient | 42% | 100% | 5.7 | 47 | 88% |
| plays raider | 17% | 88% | 4.3 | 51 | 79% |
| plays rich | 33% | 92% | 5.3 | 52 | 67% |
| plays sly | 42% | 100% | 5.6 | 49 | 92% |
| only spear | 25% | 96% | 4.8 | 50 | 83% |
| only archer | 33% | 96% | 5.6 | 48 | 83% |
| only cavalry | 0% | 17% | 0.3 | 50 | 79% |
| only samurai | 0% | 13% | 0.3 | 49 | 83% |
| only sapper | 0% | 17% | 0.3 | 52 | 67% |
| no spear | 21% | 75% | 3.8 | 49 | 83% |
| no archer | 21% | 75% | 3.5 | 49 | 79% |
| no cavalry | 25% | 79% | 3.9 | 46 | 92% |
| no samurai | 8% | 79% | 3.8 | 48 | 92% |
| no sapper | 25% | 92% | 5.2 | 51 | 79% |
| no paddies | 4% | 75% | 2.3 | 48 | 79% |
| no lumber | 42% | 96% | 6.0 | 49 | 88% |
| no mine | 42% | 96% | 5.2 | 49 | 88% |
| no village | 25% | 88% | 4.5 | 51 | 88% |
| no dojo | 25% | 92% | 4.9 | 48 | 83% |
| no stables | 33% | 92% | 4.8 | 49 | 88% |
| no shinobi | 25% | 92% | 4.9 | 50 | 79% |
| no walls | 42% | 92% | 5.3 | 50 | 79% |
| no gate | 25% | 92% | 4.8 | 50 | 71% |
| no towers | 33% | 96% | 5.0 | 48 | 88% |
| no traps | 29% | 92% | 4.7 | 49 | 75% |
| way of the blade | 33% | 88% | 5.0 | 51 | 75% |
| way of the stone | 33% | 92% | 4.9 | 50 | 71% |
| way of the field | 29% | 92% | 4.7 | 50 | 79% |
| way of the shadow | 46% | 92% | 5.5 | 51 | 67% |
| never attacks | 0% | 100% | 1.0 | 53 | 58% |
| no posts, all in the keep | 38% | 88% | 4.4 | 50 | 71% |

| Computer clan | Share of all wins |
|---|---|
| Seat 0 | 27% |
| Iwagaki | 2% |
| Kogane | 32% |
| Kagerō | 4% |
| Hayakaze | 11% |
| Akaoni | 23% |

Battles per game: 43.5, attacker wins 60%. Raids: 9.6, won 86%.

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
