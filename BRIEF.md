# Red Ball Prototype Brief

```text
QUESTION:   Does a rolling, bouncy red-ball platformer with slopes, springs, pushable crates, pressure plates, moving platforms, and stomp enemies feel punchy and responsive in the browser?
CORE VERB:  Roll with momentum, jump/bounce over hazards, push physics props, and stomp enemies to reach the goal flag.
THROWAWAY:  yes (isolated inside prototypes/red-ball/; game rules decoupled for unit tests so validated ideas can be rewritten cleanly)
TIMEBOX:    60 min
KEEP IF:    Controls feel immediately intuitive within 30 seconds; slopes, springs, and crate puzzles feel tactile and fun; player voluntarily replays or tries faster runs.
KILL IF:    Ball movement feels floaty or muddy, physics objects snag/jitter on seams, or crate/switch puzzles break or feel tedious.
RESULT:     pending (awaiting build & playtest)
```

## Scope & Metrics (Derived via `platformer/scripts/jump_tuner.py`)

- **Tile unit**: `32 px`
- **Ball radius**: `20 px` (diameter `40 px`, ~1.25 tiles)
- **Target jump**: height `3.8 tiles` (~122 px), apex time `0.36 s`, fall gravity multiplier `1.6x`, run speed `9.5 tiles/s` (~304 px/s)
- **Forgiveness**: Coyote time `0.10 s` (6 ticks @ 60 Hz), Jump buffer `0.12 s` (7 ticks @ 60 Hz), variable jump release cut `0.5x`
- **Core features in this single-level prototype**:
  1. Physics rolling & bouncy ball (angular velocity coupled with horizontal motion, squash & stretch visual pivot, trail/dust particles)
  2. Slopes & bounce pads (springs)
  3. Pushable wooden crates + pressure plate + linked gate/bridge
  4. Moving platform (horizontal & vertical)
  5. Stompable square minions + lethal spikes + water/pit hazard
  6. Collectible stars + mid-level checkpoint flags + goal portal/flag
  7. Debug HUD (speed, air state, coyote/buffer hits, deaths, stars, timer) + top-level tunable constants + `R` instant restart
