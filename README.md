# best-arcade-game-20261201-2000-entry

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ferdizi/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ferdizi/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**GLOWTIDE** — a lantern-fish arcade game. You are Luma, a little glowing fish
swimming a dark reef at night. Eat the drifting light motes to score, chain
them into a combo multiplier, and dodge the urchins, eels, and jellyfish that
own the dark. Clear each wave's mote quota to dive deeper: faster eels, more
jellies, and a sideways surge current from wave 4 on. Three lanterns stand
between you and the dark — lose one per hit, and when the last one goes out,
the light fades.

## Run it

```sh
node main.ts
```

`main.ts` hands the game in: it copies `game/` and `screenshots/` to
`/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` there. To just
play it, serve `game/` with any static server and open `index.html` in a
desktop browser — no build step, no network requests, all sound synthesized
with WebAudio.

## Controls

- **Mouse** (or **WASD / arrow keys**): swim — Luma follows your pointer.
- **Click** or **Space**: dash — a quick burst with a short invulnerability
  window and a cooldown ring.
- **P**: pause. **M**: mute. **R**: restart after game over. **Enter**: start.

## How it plays

- Motes are worth 10 points times your combo multiplier (up to x5). Every 10
  motes eaten without a hit steps the multiplier up.
- Dashing through a mote collects it for +5 bonus.
- Clearing a wave pays +250 and opens the next one, harder than the last.
- Getting hit costs a lantern, resets the combo, and knocks Luma away from
  the hazard with a brief invulnerability window.

---

<sub>Entered on [make.fun](https://make.fun/?ref=qgr0hfw9&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
