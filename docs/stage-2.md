# Stage 2: play with friends

Status: steps 1 to 6 are built and tested on one machine. Step 7, a real world with friends, has not happened yet.

## Goal

A small server that a group of friends hosts at home. The world runs in real time. A fief keeps working, defending and marching while its player is away. Everything runs from one Docker image.

## How it works

**One page.** The server sends the same file as the game alone. It adds a mark, and the page then asks the server for a world. Without the mark, the page plays alone.

**One view for each clan.** The server never sends the world. It builds a new view from an empty form and fills in what the clan may see. A new field stays hidden until somebody adds it. The random seed never leaves the server, and the server takes new luck before every order and every moon. The numbers of marches, officers, battles and news are also different for each seat, because a shared count would show how busy the others are.

| A player sees | A player does not see |
|---|---|
| Own fiefs, stores, officers and marches | Stores, people, works and officers of others |
| Owner of every fief, name, renown and ally of every clan | Truces between other clans |
| Results of own scouts, as old as they are | Scouts of others |
| Enemy marches close to an own fief, without size or mission | Marches elsewhere |
| Own battles, and who conquered which fief | Raids and failed attacks of others |
| | That a steward plays for an absent person |

**Orders.** Every order passes a strict check of its form. Then the engine decides, as in the game alone. Each order has a number made by the page. The same number never runs twice, so a retry is safe. The same number with another order is refused.

**Storage.** Node has its own SQLite, so the server needs no package. The world, the order and the news are saved in one transaction. The list of orders gives the same world again. A test checks this.

**Clock.** One moon passes after the time that the host chose. After a stop, the server plays the missed moons, up to the limit of the host. Then the clock starts again from now.

**Steward.** A person who does not come for some moons gets a steward. The steward builds, trains and arranges the defence. The steward starts no war, hires nobody and spends no points. An open page alone does not count as a visit.

**News.** The first screen tells what happened since the last visit.

**Eras.** When a game ends, the winner stays on the screen for four moons. Then a new era starts, and the players change places on the map.

**Pacts between people.** A truce or an oath needs an offer and an answer. The offer is open for four moons. An ally who is a person gets no automatic calls. Instead, men can march to the fief of the ally and serve there.

**Entering.** Each seat has one link with a long random key. The server stores only its hash. The key leaves the address bar at once and becomes a cookie that scripts cannot read. When the host replaces a link, the old link and its browsers stop working.

**The host.** The host page shows names, moons and the day of the last visit. It never shows what a clan owns. A host who also plays has one cookie for each role.

## Tests against cheating

An agent with one player link and the source tried to read secrets, to order for others, to repeat and race orders, to use old links and to flood the server. It found two leaks through shared counts and one misleading answer. All three are fixed and have tests. Orders for others, double spending, old links, script in names, requests from other sites and floods were all stopped.

## Limits

- There is no HTTPS inside. In a home network this is fine. From outside, use a VPN such as Tailscale or a proxy with HTTPS.
- Whoever holds a link holds the seat. Send it in private.
- The host owns the machine, and could read the database file.
- The entry for Umbrel is ready, but nobody has installed it yet.
- The release workflow starts the image on amd64 and arm64, uses a world and restarts it. No long game has run on arm64.

## Open choices

- Length of a moon: 2 hours gives an era of 5 days. Ask the group.
- Attacks at night: a daily truce of some hours keeps the game fair for people who sleep.
- Alliances: an oath joins two clans. Larger teams need a shared victory rule.
- Balance: the numbers were tuned with computers in every seat. A world with several people is not measured.
