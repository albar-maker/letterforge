# LETTERFORGE — 60-Second Word Rush

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/albar-maker/letterforge/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/albar-maker/letterforge/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01

An original word game for the [make.fun bounty "Build a Word Game People Want to Play"](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) — a 60-second rush where you forge words from a 7-letter rack, chain them for climbing multipliers, crack riddle cards, and chase the Perfect Forge.

## How to play

1. **Forge words** from the 7-letter rack — type on your keyboard or tap the tiles, then Enter. Words of 3–8 letters score length² × 10.
2. **Chain them:** start each new word with the last letter of the last one and the bonus climbs to ×5.
3. **Chase the extras:** a golden letter (+50 in any word), a Perfect Forge using all 7 tiles (+250 & +5s), riddle cards every 15s (+150 & +3s), and a wild ★ tile at 30 seconds left that stands for any letter.
4. **Beat the clock:** 60 seconds to start, plus every bonus second you earn. Level up every 200 points for +3s and rarer letters (J, Q, X, Z).

Controls: letters to pick · Enter forge · Backspace undo · Esc pause — or tap the tiles with mouse / touch. Shuffle, Pause and Mute are buttons, because P, R and M are letters first. No login, no network, nothing to install.

## What makes it original

- Not a Wordle clone: a timed forge-and-chain loop with riddles, golden and wild tiles, levels, and a local leaderboard.
- Its own wordbook: 2,970 everyday English words, hand-picked for this game (see `game/src/words.js`), plus 12 original riddles whose answers are all in the book.
- The judge sees the twist on screen: the how-to-play screen, a round in progress with chain and riddle card, and the end screen with grade, missed words, and leaderboard.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
node serve.ts        # serves game/ on http://localhost:8080 (dev helper, not part of the entry)
```

Or open `game/index.html` directly — everything is static files, no build step.

## Screenshots

Staged deterministically with `?shot=howto|play|riddle|end&seed=7` (see `shots.json`):

- `1-play.jpg` — a round in full swing: chain ×3, forged words, golden tile
- `2-howto.jpg` — the how-to-play screen with the rules and controls
- `3-riddle.jpg` — a riddle card live on the table
- `4-end.jpg` — time's up: final score, grade, missed words, leaderboard

## Files

- `game/index.html` — the page and its screens
- `game/style.css` — warm forge styling
- `game/src/config.js` — every tuning number in one place
- `game/src/words.js` — the 2,970-word wordbook and 12 riddles
- `game/src/world.js` — the round: rack, chain, riddles, scoring, levels
- `game/src/render.js` — paints the world into the DOM
- `game/src/input.js` — keyboard and button input
- `game/src/audio.js` — synthesized WebAudio sounds, no audio files
- `game/src/shots.js` — deterministic screenshot scenes with an autopilot
- `game/src/main.js` — boot and the game loop
- `game/src/random.js` — seeded RNG so rounds replay exactly
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged from the kit

## Hand in

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```
