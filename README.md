# PVZ

A low-poly lane-defense browser game built with Three.js and native ES modules.

## Run

Serve this directory with any static HTTP server (e.g. `python3 -m http.server 8000`).
No bundler or frontend framework; Three.js is loaded from a version-pinned CDN.

## Add to Home Screen

Open the game in Safari on iPhone, choose Share → Add to Home Screen, and open the PVZ icon. The web app manifest requests a standalone window, with no orientation lock. The original full-bleed icon is in `icons/icon.svg`, with 180px Apple touch icon and 192px/512px manifest PNGs. The app still needs network access to load its CDN dependency; no offline service worker is installed. Actual standalone chrome and installation behavior depend on the browser.

The victory overlay waits 1.8 seconds after the last zombie dies, while the scene finishes its death animations and particles. Progress is saved immediately; defeat remains immediate.

## Cache busting

Local CSS, the browser entry point and every internal ES module import share a `?v=` version. Before publishing changed frontend assets, run:

```sh
npm run version:assets
# or choose an explicit version
npm run version:assets -- 20261204.2
```

Commit the updated references along with the frontend changes. This is a maintenance command, not a build step; the site still runs directly from static files. The Three.js CDN URL already pins its package version and is left unchanged.

## Architecture

- `src/game.js`: pure simulation and rules; no DOM or Three.js.
- `src/plants.js`, `src/zombies.js`: unit definitions.
- `src/scene.js`: perspective camera, lawn, picking and rendering.
- `src/models.js`: procedural low-poly models and pose animation.
- `src/effects.js`: bounded, batched transient particles.
- `src/ui.js`: HTML controls.
- `src/levels.js`: data-driven campaign and wave schedules.
- `src/progress.js`: versioned local campaign saves and unlock rules.
- `src/audio.js`: original procedural soundtrack and effects using Web Audio API.
- `src/main.js`: connects the pieces and runs the simulation.

First milestone: one 5×9 lawn, three plants, three zombies, sun economy, waves, combat and win/loss.

## Gameplay

Collect falling and sunflower-generated sun by clicking or tapping it before it disappears. Plant cards recharge individually after planting; the initial preparation phase is frozen until Start wave. Shovel removes a plant without refund. Each lane has one automatic mower; a later breach in that lane ends the game. Chapter one has eight levels with progressively harder waves and seven progressively unlocked plants. The level picker shows available, completed and locked stages. Victory unlocks the next level; retry restarts only the current level. The selected level and completed count persist in localStorage (not mid-battle state). Replays do not remove unlocks, and earlier levels retain their original seed sets. Initial balance and timings are provisional. Across the chapter, seven plants become available: sunflower, peashooter, wall-nut, snow pea (4-second slow), repeater (two sequential shots), cherry bomb (3×3 blast) and potato mine (8-second arming delay). The runner zombie is faster than a basic zombie and appears in later waves.

## Visuals

Plants have growth, idle and attack/production poses. Zombies have separate walk, bite and hit poses, and removed units collapse and shrink. Wall-nut cracks reveal damage stages. A single bounded point cloud handles planting, projectiles, impacts, deaths, collected sun and mower particles. The garden border is procedural, too. Simulation events carry world coordinates but do not depend on rendering.

## Layout

The game fills the dynamic viewport, with safe-area padding. The sun balance and horizontally scrollable seed tray occupy the top toolbar. A player-style bottom bar has a play/pause button on the left, a framed wave timeline in the center and tools/audio on the right, with a fixed-height status area. Pause freezes simulation, visuals, cooldowns and sun collection; resume continues the same game. Seed cooldowns reveal from left to right. The seed tray contains the current level's unlocked plant types and retains horizontal scrolling for future expansion. In portrait the sun and tray occupy separate rows and the status has a dedicated line. A fixed 45-degree perspective camera with adaptive field of view and projection-center offset tightly fits the lawn, rear fence and animated character silhouettes. The fit reserves space for the tallest rear-lane zombie, but not an oversized symmetrical volume of empty sky. Front lanes are moderately larger than rear lanes; a continuous garden surface replaces the raised slab. Viewing angle is independent of viewport aspect. Falling sun tokens are clamped to the visible area rather than reserving extra sky space. Vertical padding is reduced to two pixels or the device safe area, whichever is greater. Wide screens prioritize lawn height without stretching or clipping the board. Portrait keeps the full lawn visible in a compact landscape-shaped board with controls adjacent; remaining space lies outside the canvas. Screen orientation is never locked.

## Audio

Music and sound effects begin after the first user gesture, following mobile browser autoplay restrictions. Separate controls remember preferences locally. Music pauses at victory/defeat and audio is muted when the page is hidden. The simulation emits simple event names without depending on browser audio. The soundtrack and sound effects are synthesized at runtime; no audio downloads or external assets are needed.

## Tests

```sh
npm install
npx playwright install chromium
npm test
```

GitHub Actions runs pure rule tests and headless Chromium on every push and PR.
Browser tests check layout, WebGL screenshot pixels and planting interactions on desktop, mobile portrait and mobile landscape, and retain screenshots as artifacts. The CDN module is served from the identical pinned npm version during tests for reproducibility. Pixel checks are smoke tests, not approved golden-image comparisons; establish golden baselines after reviewing the first screenshots.
