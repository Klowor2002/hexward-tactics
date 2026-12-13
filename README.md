# HEXWARD — Hold the Last Bridge

A complete turn-based tactics game for make.fun's **best turn-based tactics
game** bounty. Four Wardens — Ser Brann the bridge knight, Wren the longbow
scout, Odile the ember adept and Pell the field medic — hold a hex bridge
over a teal river for six rounds against raiders whose intent is always
telegraphed above their heads.

## How to play

Open `game/index.html` in a desktop browser — no network, no build step.

- **Click a Warden** (or press **1–4**), then a blue hex to move. Each
  Warden has 2 action points a round.
- **Click a raider in range** to read the attack forecast — base hit chance
  bent by cover, flanking and high ground, each shown as its own percent —
  then click again to strike.
- **Q** fires the selected Warden's ability: shield-shove a foe into the
  river (lethal), a pinning volley, a cinderburst fireball, or a lantern
  mend. Abilities cool down over rounds.
- **E** ends the turn. Raiders then act on their telegraphs; reinforcements
  arrive on rounds 3 and 5. Hold six rounds or rout them all — victory is
  star-rated, and the campaign strip shows the two crossings beyond.

## What's inside

- A golden-hour hex board: stone bridge, banner posts and reeds for cover,
  watch-towers for high ground, a river that kills anything shoved into it.
- Initiative bar, unit cards with HP/AP/abilities, attack forecast panel,
  battle log, minimap and terrain legend — the full tactics HUD.
- Damage numbers, crits, projectiles, intent icons naming their target,
  and a WebAudio synth (bowstring, sword, ember, heal chime) with no files.

Source is split by job under `game/src/`: `board.js` (hex map, terrain,
reachability, flanking), `units.js` (roster and forecast maths),
`render.js` (board, figures, HUD), `audio.js` (synth), `main.js`
(turn loop, enemy AI, abilities).

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Klowor2002/hexward-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Klowor2002/hexward-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
