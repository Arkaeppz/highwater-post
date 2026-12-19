# HIGHWATER POST

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Arkaeppz/highwater-post/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Arkaeppz/highwater-post/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**No engine. Dive +40 kt, climb −40 kt. Altitude is fuel — spend it or fall.**

You fly the mail glider over the Vayra chain at dusk. There is no throttle:
speed is bought with height, height is bought back with speed, and the only
free altitude in the world rises in golden thermal spirals over sunlit rock.
Twelve named letters wait on twelve islands — every low ring is a priced
decision, because diving to it spends the height you need for the next leg,
and the recipient who waits is named on the card. VESK, the rival post-rider
in black and violet, flies the same route polyline — her letters are counted
as she crosses each ring, and storms slow her too. A height
ledger accounts every foot spent and earned back; wind layers price the sky
by altitude band; storm cells charge interest in sink and buffet. Land slow
and level on the Gullrest strip — come in hot and the hull pays.

## How to play

- Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
  the printed address). No network, no build step.
- ↑/↓ or W/S pitch, ←/→ or A/D bank, mouse or touch-drag steers, C toggles
  cockpit camera, P/Esc pauses, M mutes, R restarts the route.
- Letters are ordered: only the next gold ring pays. Threading a later ring
  warns you and pays nothing; centre hits earn a bonus.
- The dilemma card prices both choices and forecasts your energy margin to
  the next objective, with bearing, turn and distance guidance.
- Cinderhold and Lowtide emergency strips are real landings: roll out, repair
  hull at −6 points per percent while VESK keeps flying, then pay −250 points
  for the winch relaunch. Arriving at Gullrest early is a strip stop, not a
  finish, until all 12 letters are aboard.
- Stall below 54 kt: the nose drops until you dive and buy speed back.
- Thermals lift at about +900 ft/min; storm cells sink and buffet you.
- Wind: +14 kt above 2,600 ft, −9 kt below 900 ft — height buys tailwind too.
- Score: contract payoffs per letter, low-ring bonuses, landing bonus by hull.

## The world

13 islands · 12 letters · 24 thermals · 8 storm cells · 6 lighthouses ·
3 strips · 0 engines. Terraced letter islands with harbour towns, piers,
sailboats, windmills and foam collars; painted headlands on the horizon;
one dusk palette drives sky, sea, fog and islands.

## Structure

- `game/js/world.js` — archipelago, sea, sky dome, thermals, rings, storms
- `game/js/aircraft.js` — the mail glider and VESK, pilot and letter satchels
- `game/js/flight.js` — energy flight model: altitude ⇄ speed, ledger, contracts
- `game/js/hud.js` — instruments, priced dilemma card, route map
- `game/js/sound.js` — seeded wind, variometer, delivery/strip/rival cues, mute
- `game/js/shots.js` — staged deterministic screenshot scenes
- `game/js/main.js` — fixed-step loop, cameras, input, rival flight
- `main.ts` — hands `game/`, `screenshots/` and the dossier to `/output`

Built for the Make.fun best flight game bounty
(`best-flight-game-20261219-1200`). MIT licensed; three.js vendored under
`game/vendor/`.
