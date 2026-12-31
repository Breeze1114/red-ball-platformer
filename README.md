<div align="center">
  <img src="./assets/art/illustrations/title-logo-emblem.webp" alt="Red Ball Platformer" width="460" />

  # Red Ball Platformer · 蹦球大冒险

  A 12-level rolling physics platformer built with **Phaser 4** & **Matter.js**.

  **English** | [简体中文](./README.zh-CN.md)

  [Play Online (Vercel)](https://redball.26122510.xyz) · [Controls](#controls) · [Local Development](#local-development) · [License & Credits](#license--credits)
</div>

---

<div align="center">
  <img src="./assets/art/illustrations/world-map.webp" alt="World Map Preview" width="760" />
</div>

## Features

- **12 Hand-Crafted Levels across 6 Biomes**: Meadow, Glacier, Deep Sea, Volcano, Moon Station, and Sky Citadel, culminating in **3 distinct Boss encounters**.
- **3 Playable Ball Forms (Switchable On the Fly)**:
  - **Flesh Ball (`1`)**: Balanced all-rounder with snappy rolling momentum and responsive bounces.
  - **Balloon Ball (`2`)**: Ultra-light low-gravity form built for gliding and riding updraft wind zones.
  - **Iron Ball (`3`)**: Heavy armored form — **immune to spikes** and capable of an airborne **Ground Pound** (`S / ↓`) to smash cracked blocks.
- **Tuned Platformer Feel**: Fixed 60 Hz Matter.js physics stepping with render interpolation, coyote time, jump input buffering, variable jump height, and damped spring squash-and-stretch.
- **Rich Physics Contraptions**: Momentum slopes, springs, bumpers, pushable crates & pressure-plate gates, moving platforms, crumbling bridges, seesaws, windmills & spiked pendulums, rolling boulders, bomb crates, portals, buoyancy water zones, and wind tunnels.
- **Complete Presentation & Cross-Device Support**: Storybook intro cutscenes, world map level select, **8 unlockable hand-drawn cosmetics** earned via stars, medal scoring, procedural Web Audio sound effects & biome music, and responsive keyboard + mobile touch controls.

## Levels Overview

| # | Level | Biome | Highlights & Mechanics |
| :-: | :--- | :--- | :--- |
| 1 | Meadow Bounce Slopes | Meadow | Rolling, slopes, springs, stomping enemies, moving platforms |
| 2 | Cloud Balloon Valley | Meadow | Unlocks **Balloon** form, aerial winged enemies & updraft gliding |
| 3 | Twin-Path Glacier | Glacier | Forked routes, icy pendulums & bomb-crate secret chamber |
| 4 | Iron Thorn Cavern | Glacier | Unlocks **Iron** form, spike immunity & Ground Pound block smashing |
| 5 | Deep Sea Ruins | Deep Sea | Two-tier underwater buoyancy swimming, windmills & pendulums |
| 6 | Crimson Spiral Tower | Volcano | Vertical tower climb + mid-game **Tower Boss** battle |
| 7 | Lunar Ring Station | Moon | Low-gravity long arcs, portals & orbital windmills |
| 8 | Sky Tri-Wing Temple | Sky | Central hub with three sealed wings & backtracking puzzles |
| 9 | Starfield Trio Trial | Meadow | Rapid 3-form switching gauntlet + **Charging Mech Cube Boss** |
| 10 | Gale Windmill Canyon | Sky | Linked windmills, dual seesaws & explosive wall breaches |
| 11 | Shadow Boulder Crypt | Volcano | Two-stage giant rolling boulder escapes & spiked pendulums |
| 12 | Starlight Throne Finale | Moon | Ultimate all-mechanics trial + 4-HP **Starlight Cube Emperor Boss** |

## Controls

> On mobile / touch devices, on-screen virtual controls activate automatically.

| Key | Action |
| :--- | :--- |
| `A / D` or `← / →` | Roll left / right |
| `Space` / `W` / `↑` | Jump (hold for higher arc; tap repeatedly underwater to swim) |
| `S` / `↓` | Airborne **Ground Pound** (Iron Ball) |
| `1` / `2` / `3` | Switch to Flesh / Balloon / Iron form (once unlocked) |
| `Q` / `E` | Cycle previous / next unlocked ball form |
| `R` | Quick restart current level |
| `P` / `Esc` | Pause / Resume |
| `L` | Toggle level selector |
| `M` | Mute / Unmute audio |
| `H` | Toggle physics debug HUD |

## Local Development

### Prerequisites

- **Node.js 18+** (20+ recommended)

### Getting Started

```bash
# 1. Clone the repository
git clone https://github.com/Breeze1114/red-ball-platformer.git
cd red-ball-platformer

# 2. Install dependencies
npm install

# 3. Start the local dev server (defaults to http://127.0.0.1:4173)
npm run dev
```

### Scripts

```bash
# Run unit tests for core physics feel, game rules, and level invariants
npm test

# Syntax-check all JS/MJS files and run anti-softlock validation across all 12 levels
npm run check

# Build the static production bundle into dist/ (ready for Vercel or any static host)
npm run build
```

## Project Structure

```text
.
├── index.html          # Entry page, font declarations, and Phaser ESM importmap
├── server.mjs          # Zero-dependency local static dev server
├── vercel.json         # Vercel static build and cache header configuration
├── src/
│   ├── main.js         # Phaser 4 bootstrap and scene registration
│   ├── config/         # Physics feel & global tuning constants (tuning.js)
│   ├── rules/          # Render-agnostic game logic (ball feel, state, boss, medals, skins, 12 levels)
│   ├── scenes/         # Title, Story Intro, World Map, Wardrobe, Play, and HUD scenes
│   ├── gfx/            # Parallax backdrops, merged terrain renderer, and procedural textures
│   ├── audio/          # Procedural Web Audio SFX and theme music synthesizer
│   └── ui/             # Mobile touch controls and iris transitions
├── assets/
│   ├── art/            # Optimized WebP biome layers, sprites, and illustrations
│   └── fonts/          # Subsetted LXGW WenKai woff2 fonts + OFL license
├── scripts/            # Static build, syntax/level validation, and art/font pipeline tools
├── docs/               # Visual design specs, asset manifest, and art prompts
└── tests/              # Automated unit tests using Node's built-in test runner
```

## License & Credits

- **Code License**: Released under the [MIT License](./LICENSE).
- **Engine**: Built with [Phaser 4](https://phaser.io/) (MIT License) and Matter.js.
- **Typography**: UI font uses a subset of [LXGW WenKai](https://github.com/lxgw/LxgwWenKai) under the **SIL Open Font License 1.1** (see [`assets/fonts/OFL.txt`](./assets/fonts/OFL.txt)).
- **Art Assets**: Biome layers, sprites, and illustrations in `assets/art/` were AI-assisted and post-processed via automated cutout, seamless-tiling, and WebP compression scripts in `scripts/` (design specs and prompts are documented in `docs/`).
- **Disclaimer**: This is an independent open-source physics platformer prototype created for learning and tribute purposes, and is not affiliated with any commercial *Red Ball* franchise.
