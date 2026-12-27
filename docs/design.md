# Kuni: design

Kuni (国, "province" or "country") is a strategy RPG for the browser. You are the lord of one fief on the island of Akitsu. You raise troops, place them on your defences, and choose who marches. You win when you unite the island.

## Where the idea comes from

The idea comes from good memories of Ryudragon, a Brazilian browser game that closed long ago. Kuni takes the feeling and not the content. All names, texts, numbers, art and code here are new.

What sources say about Ryudragon:

- Decadium Studios, from Santa Maria (Rio Grande do Sul), made it. The public alpha was in October 2004 and the official release in January 2005.
- It was a turn-based web game. A fief kept producing, attacking and defending while its player was offline.
- Players managed workers, rice, wood and gold. They built walls and training centres, and trained attack and defence units. A 2010 list also mentions spies.
- Players fought in clans of ten. Each fief had one of five origins and grew through ten levels by winning attacks.
- An era lasted two months. Then the world started again.

Later research added more. Players and one former developer tell this, and we did not check it against the game:

- It ran from 2004 to 2011. One turn passed every 30 minutes.
- Technology points, trade carts, heroes and a dragon came with higher levels.
- Attack slots were limited. Clan mates attacked and defended together.
- In a later version, spying was a small battle between ninjas.
- Players missed the clan, the rivalry, the ranking, and checking each morning what had happened.

The sources are fan forum posts, a developer's page and lists of browser games. We found no exact rules or numbers, so Kuni does not claim to copy any.

## Shape of a game

- One turn is one moon. Three moons make a season and twelve make a year.
- A game lasts at most 60 moons, about two to four hours.
- Before moon 7 clans may only attack free land. Nobody falls in the opening.
- You win at once when you hold 8 of the 14 fiefs. If nobody does, the best score wins after moon 60: renown plus 15 for each fief.
- You lose when you hold no fief.

## The lord

- Four attributes: war (attack), command (defence and army size), rule (production) and cunning (scouts and traps).
- A house way, chosen at the start, sets the first attributes and a small bonus.
- Battles and buildings give experience. Each level gives one attribute point. Levels 3, 6 and 9 offer one of three lasting talents.
- Events ask for a choice, for example a ronin who offers service or monks who ask for rice.

## The fief

- Resources: rice, wood and iron are shared by the clan. People belong to each fief.
- People are both workers and recruits. A big army means empty paddies.
- Works: keep, paddies, lumber camp, mine, village, dojo, stables, shinobi house.
- Defences: walls, gate, towers, traps. The keep level limits all other levels.
- A fief can have a steward, who builds alone. This keeps a large realm easy to run.

## Allies and trade

- A clan in truce with you may swear an oath. You can have one ally.
- You can call the ally every five moons. It sends men who stay in your fief, or raids an enemy and keeps the loot.
- The oath ends when one side falls or holds 7 fiefs. Nobody helps a clan that is about to win.
- Caravans turn spare goods into others. The trip takes three moons, and nobody can spend or steal the load. A house on the way of the tide sends two and loses nothing.

## Troops

| Troop | Good against | Weak against | Role |
|---|---|---|---|
| Spearmen | Cavalry | Samurai | Cheap line, holds the gate |
| Archers | Samurai | Cavalry in the fields | Best on the wall |
| Cavalry | Archers, sappers | Spearmen | Rules the fields, useless on walls |
| Samurai | Spearmen | Archers | Strong everywhere, expensive |
| Sappers | Walls and gates | Everyone | Open the way |

Training raises drill. Drill and officers multiply strength.

## The heart: who stays, where they stand, who marches

A fief has four posts: **gate**, **wall**, **fields** and **keep** (the reserve). An attacker splits the army into three wings: gate, wall and fields.

1. The fields fight first. The winner there flanks the other two fronts.
2. Gate and wall fight behind their structures. Sappers break the structures.
3. If one of them falls, the fight moves to the keep. The reserve and everyone who fell back make the last stand.

A raid attacks only the fields. It steals stores and takes no land.

Every march needs a leader. An officer who marches does not defend. Marching takes two or three moons each way, one more in winter. The men are gone all that time.

## Incomplete information

You see who owns a fief. You do not see its troops. Scouts bring a rough count, a composition, or exact posts, depending on skill and luck. Reports get old. Your council uses the last report to judge an attack, so an old report gives bad advice. Computer clans follow the same rules.

## Battle reports

The battle code records every multiplier it uses: numbers, match-up, cover, towers, traps, flank, drill, officers and season. The report ranks them, names the biggest reasons, and gives one piece of advice.

## Seasons

- Spring: people grow faster.
- Summer: rain weakens archers.
- Autumn: most of the rice comes now. Raids steal more.
- Winter: almost no rice, longer marches, weaker cavalry, and armies away from home eat more.

## Computer clans

| Clan | Character |
|---|---|
| Akaoni | Attacks early and often, with samurai |
| Iwagaki | Builds walls and waits |
| Hayakaze | Raids with cavalry |
| Kogane | Gets rich, then buys an army |
| Kagero | Scouts everyone and strikes weak fiefs |

When a clan grows large, the others turn against it.

## Look

The model is aizuri-e, the blue woodblock print. Indigo ink does most of the work, on cool grey paper, with one safflower red for seals and danger. Each season prints the same block in other inks. That is the memorable thing, so the rest stays quiet. The map, the castle town, the crests and the posts are all drawn in code.

## Technical decisions

- **Engine:** plain TypeScript, no dependencies, no clock and no `Math.random`. State is plain JSON. All clans use the same `order` function. `advance` moves the world one tick.
- **Text:** the engine returns keys and numbers. The interface translates them to pt-BR or English.
- **Interface:** Vue 3 and Vite. The build is one HTML file.
- **Saves:** browser storage after every order, plus export and import as a file.
- **Simulator:** computer clans play whole games. It compares strategies, troops and buildings.

## Ideas from the old game that we weighed

| Idea | Choice | Why |
|---|---|---|
| Turns that a clock can advance | Kept | One function already advances the world. Stage 2 only calls it on a timer. |
| Allies who attack and defend with you | Added | Players missed the clan the most. |
| Five origins | Added a fifth way | Trade gives a use to spare goods. |
| Trade carts | Added as caravans | A choice between now and later. |
| Limited attacks | Kept as officers | Every march needs an officer, so officers are the limit. |
| A report of what happened | Kept | News opens after each moon. Stage 2 must gather all moons since the last visit. |
| Separate attack and defence troops | Not taken | The main choice here is who stays and who marches. It needs troops that can do both. |
| Levels only from attacks | Not taken | It would punish a player who defends well. |
| Spying as a battle | Not taken | Scouts already test the skill of both sides and can be caught. |
| Eras that start again | Stage 2 | A game alone already has an end and a ranking. |
