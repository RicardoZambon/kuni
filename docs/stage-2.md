# Stage 2: play with friends

Status: planned, not built.

## Goal

A small server that a group of friends hosts at home. The world runs in real time. A fief keeps working, defending and marching while its player is away. Everything runs from one Docker image, for example on an Umbrel.

## What is ready

- The engine has no browser code and runs in Node. The simulator already does this.
- The whole world is one JSON value. It is easy to store and to send.
- Every action goes through one function that takes a clan and an order, and refuses what is not allowed.
- Computer clans use the same orders. They can hold every seat that no friend takes.

## What must change in the engine

1. A new game puts one person in seat 0. It must accept a list of seats. Clans already carry a mark that says who plays them, and the computer plays only the unmarked ones.
2. A function must cut the world down to what one clan may see: its own fiefs, its reports, its scout results and the marches it can see. Without this, a player could read the secrets of others in the browser tools. This is the most important piece.
3. The random seed must never leave the server, or a player could predict battles.
4. The screens must take their seat from the server instead of using seat 0.
5. A truce or an oath between two people is refused today. It needs an offer and an answer.
6. A clan whose player is away for some days needs a steward. The computer can play its defence and works, but start no wars.

## Real time

- One moon passes every few hours. The host chooses the length. With 2 hours, 60 moons last 5 days. With 12 hours, they last 30 days.
- Orders take effect at once, as they do now. Marches, building and training advance when the moon passes.
- After a restart, the server plays the moons that it missed, up to a limit that the host sets.
- When a player comes back, the first screen tells what happened since the last visit. This was a daily habit that players of old browser games miss.
- When a game ends, the world shows the winner and a new era starts.

## Server

- Node with its own HTTP module and its own SQLite module, so there are few or no new dependencies.
- Requests: enter a world, read my view, give an order, and a stream that says when something changed.
- One writer: orders and moons run one after the other, so no order is lost.
- Tables: worlds (current state), seats (clan, player name, hashed key), and orders (moon, clan, order). The order list allows a full replay to find bugs.
- The state is saved in the same transaction as the order.

## Entering

- The host creates a world and gets one invite link for each seat.
- The link holds a long random key. The server stores only its hash.
- No e-mail and no password. The host can replace a lost link.
- The server limits the size and the number of requests. For access from outside the home, use a VPN such as Tailscale, or a proxy with HTTPS.

## Docker and Umbrel

- One image built in two steps: build the page, then copy the page and the server into a small Node image.
- It runs as a normal user, uses one port and one data folder, and has a health check.
- The image must exist for both amd64 and arm64.
- An Umbrel app needs a compose file and a small manifest in a community app store. Check the current Umbrel rules before this step.

## Steps

1. Many seats, truces between people, the view of one clan, and tests that no secret leaks.
2. Server with one world, saved state, and orders through HTTP.
3. The same screens over the network. The single-file game must keep working.
4. The clock, missed moons, and the steward for absent players.
5. Invites, seats, and a page for the host.
6. Docker image, backup notes, and the Umbrel files.
7. A test world with short moons, some friends and some computer clans.

## Open choices

- Length of a moon: start with 2 hours and ask the group.
- Attacks at night: a daily truce of some hours keeps the game fair for people who sleep.
- Alliances: an oath joins two clans today. Larger teams of friends need a shared victory rule.
- Balance: the numbers were tuned for one person against the computer. Run the simulator again after each rule change.
