# Ember Clash — a two-player fighting game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/jinan86/ember-clash/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/jinan86/ember-clash/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Entry for [make.fun bounty `best-two-player-fighting-game-20261129-1200`](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
— "Make the best two-player fighting game". $100 USDC prize pool, 50 places paid.
Deadline 30 Nov 2026 19:00 WIB.

## What it is

Ember Clash is an original 2D fighting game that runs in desktop Chrome from
static files — no install, no network, no libraries. Two original fighters
meet in a dojo at dusk: **Ember**, the bulky fire brawler, against **Gale**,
the slim wind rogue. Best of three rounds, 60 seconds a round, first to two
round wins takes the match.

![Ember Clash — Ember and Gale face off at dusk](screenshots/1-cover.jpg)

## The fighters

- **Ember, the Fire Brawler** — slower, harder hits. His heavy punch and
  Ember Bolt hurt more, and his bulk soaks up a trade.
- **Gale, the Wind Rogue** — quicker on her feet, faster dash and jump, and
  her Gale Blade projectile flies faster across the stage.

Both fighters are drawn as original vector characters — distinct silhouettes,
colours and idle motion — on a dusk-dojo stage with a low sun, mountains and
swaying paper lanterns.

## Moves

Every move has its own reach and recovery, so spacing matters:

- **Jab** — fast, short reach, low damage. The poke that starts pressure.
- **Heavy** — slow startup, longer reach, big damage and knockback.
- **Special** — throws a projectile (Ember Bolt / Gale Blade) across the
  stage. Limited by a short cooldown, so it cannot be spammed.
- **Block** — hold to guard. Blocks stop full damage (1 chip damage only),
  but you cannot move or attack while guarding.
- **Jump** — hop over a projectile or a low poke.
- **Dash** — double-tap toward or away to burst forward or back.

Landing a hit freezes the action for a beat (hit-stop), shakes the screen a
little, bursts sparks, and plays a synthesised thump — all sound is WebAudio,
no audio files. A round ends by KO or when the timer runs out (the healthier
fighter takes it). The match ends with a winner screen and a rematch key.

## Controls

| | Player 1 (Ember) | Player 2 (Gale) |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block (hold) | S | ↓ |
| Jab | F | , |
| Heavy | G | . |
| Special | H | / |
| Dash | double-tap A / D | double-tap ← / → |

Enter or click starts the fight. **R** rematches after a match ends,
**M** mutes the sound.

## How to play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open
http://localhost:8080). No build step, no network request: every script,
image and sound is a file under `game/` or synthesised in code.

Screenshots are deterministic renders of the game's own code:
`?shot=start`, `?shot=play`, `?shot=special` and `?shot=end` (with
`&seed=1`) replay the real rules forward with an autopilot and freeze one
frame — the cover, a mid-fight clash, a special in flight, and the KO.

## Files

- `game/src/config.js` — arena, fighters and the move table
- `game/src/fighter.js` — fighter state machine, hitboxes, damage
- `game/src/match.js` — rounds, timer, projectiles, hit resolution, autopilot
- `game/src/fx.js` — hit sparks, embers, floating text, shake, hit-stop
- `game/src/render.js` — stage, fighters, HUD and every screen
- `game/src/input.js` — keyboard intents for both players
- `game/src/audio.js` — synthesised WebAudio sound effects
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — the fixed-step loop and wiring
- `main.ts` — the entry program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with `vendor/makefun-game.ts`
