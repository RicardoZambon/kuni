# Kuni

Kuni is a strategy RPG for the browser, set in feudal Japan. You are the lord of one fief. You raise troops, place them on your defences, choose who marches, and try to unite the island of Akitsu.

You play alone against five computer clans, or host a world for up to six friends. A game alone lasts one or two evenings. It runs on desktop and phone, in Brazilian Portuguese and English.

## Play now

Open `dist/index.html` in a browser. It is one file and needs no server and no internet.

The game saves by itself in the browser after every order. The menu can also save the game to a file and open it again, for example on another machine.

## Host a world for friends

You need one machine that stays on, with Docker.

1. Start the server:
   ```sh
   docker compose up -d --build
   docker compose logs kuni
   ```
2. The log shows the link of the host, only once. Replace `localhost` with the address of the machine, for example `192.168.0.20`, and open the link in that way. Your friends need this address in their links too.
3. Create a world. Two hours for each moon gives an era of 5 days.
4. Send one invite link to each friend, in private. The links appear only once. You need one for yourself if you play.
5. When everybody has chosen a clan, open the era. The computer plays the clans that are left.

**From outside your home,** use a VPN such as Tailscale, or a proxy with HTTPS. Do not open the port of the server to the internet.

**Lost links:** the host page replaces the link of a player. For a new host link, run `docker compose run --rm kuni node main.js --new-host-link` while the server is stopped, copy the link, stop it with Ctrl+C and start the server again.

**Backup:** stop the server, copy its data folder, and start it again:

```sh
docker compose stop
docker compose cp kuni:/data ./kuni-backup
docker compose start
```

**Without Docker:** `npm install && npm run build && npm start`. The world is saved in the `data` folder.

| Setting | Meaning | Default |
|---|---|---|
| `KUNI_PORT` | Port of the server | 8080 |
| `KUNI_ADDRESS` | Address to listen on | all |
| `KUNI_DATA` | Folder of the world | `data` |
| `KUNI_HOST_KEY` | Your own host key, 16 characters or more | made at the first start |
| `KUNI_BEHIND_PROXY` | `1` if a proxy changes the host name | off |

**Published image:** `ghcr.io/ricardozambon/kuni`, for amd64 and arm64. **On Umbrel:** see [the store entry](deploy/umbrel/README.md).

## How to play

1. Keep the first-game guide on. It teaches building, training, scouting, defending and attacking.
2. **Fief:** build works and train troops. People are both workers and recruits, so a big army means empty paddies.
3. **Defence:** place troops at the gate, on the wall, in the fields or in the keep. "Arrange for me" gives a good start.
4. **Map:** tap a fief to scout it. Scouts can be wrong and reports get old.
5. **March:** choose a target, the troops, the officers and the wing of each one. "Plan of the council" suggests an attack and shows its chance. The men are away for some moons, so look at who stays home.
6. **End the moon:** all clans act, marches move and battles happen.
7. **Battles:** each report says why the battle was won or lost.

You win when you hold 8 of the 14 fiefs. If nobody does by moon 60, the best score wins. You lose when you hold no fief.

| Troop | Beats | Loses to |
|---|---|---|
| Spearmen | Cavalry | Samurai |
| Archers | Samurai | Cavalry in the fields |
| Cavalry | Archers | Spearmen |
| Samurai | Spearmen | Archers |
| Sappers | Walls and gates | Every troop |

Autumn brings most of the rice. Winter brings almost none and makes marches longer.

**Allies:** ask a clan for a truce, then propose an oath. The ally sends men or raids an enemy when you ask. **Caravans**, on the clan screen, trade what you can spare.

Kuni is inspired by old browser strategy games. All its names, texts, numbers and art are its own.

## Develop

You need Node 24 or newer.

```sh
npm install
npm run dev        # development server
npm test           # engine tests
npm run typecheck  # type check
npm run build      # type check, the page in dist/index.html and the server in dist-server
npm start          # run the built server
npm run sim        # play many games and check the balance
```

The simulator takes about a minute. Options go after `--`:

- `--games 24`: more games per line. The default is 10.
- `--only characters,units`: only some groups. The groups are `characters`, `units`, `without`, `buildings`, `ways` and `habits`.
- `--write`: also record the result in the docs.

## How it is made

- `src/engine`: the rules. Plain TypeScript with no browser code. The whole game is one JSON value, and the random seed is inside it. The same seed and the same orders always give the same game.
- `src/sim`: plays games with computer clans in every seat.
- `src/ui`: the screens, in Vue. All art is drawn by code.
- `server`: worlds for friends. It uses only Node: HTTP, a live stream and SQLite.
- `tests`: tests of the rules, the screens, the view of one clan and the server.

## Documents

- [Design](docs/design.md)
- [Simulator results](docs/simulation.md)
- [Playing with friends: how the server works](docs/stage-2.md)
