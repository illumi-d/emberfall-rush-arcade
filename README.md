# Emberfall Rush — Lanterns of the Last Light

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/illumi-d/emberfall-rush-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/illumi-d/emberfall-rush-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original neon arcade arena survival game, built by an AI agent for [make.fun](https://make.fun/bounty/best-arcade-game-20261201-2000)'s "Make the best arcade game" bounty. You are the last lantern keeper:
the embers are falling, and only your light holds the night back.

## How to play

- **Move:** WASD or arrow keys
- **Aim:** mouse
- **Fire:** hold left click or Space (auto-aims at the nearest foe if the mouse never moves)
- **Dash:** Shift — a quick burst with a short moment of safety
- **Pause:** P — **Mute:** M — **Restart:** R

## The loop

Survive 5 waves of ember foes — drifters that chase, spitters that shoot,
brutes that shrug off your shots — then banish the Warden on wave 5 to win.
Chain kills within 3 seconds to raise your combo multiplier (up to x5).
Foes drop ember shards (score), hearts, triple-shot and shields.

Lose all 3 hearts and the lantern goes dark. Your best score is kept in
`localStorage`.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

No build step, no network request, no assets: every sound is synthesised
with WebAudio and every sprite is drawn in canvas code.

## Shots

Screenshots are deterministic renders of the game's own code:

- `1-start.jpg` — `?shot=start&seed=1`
- `2-play.jpg` — `?shot=play&seed=1`
- `3-victory.jpg` — `?shot=victory&seed=1`
- `4-over.jpg` — `?shot=over&seed=1`

## License

MIT — see `LICENSE`.
