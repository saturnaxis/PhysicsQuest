# Physics Quest: Research Run

**Physics Quest** is a side-scrolling science platformer designed for East Texas A&M University’s planetarium lobby and Physics Day. Choose an avatar, collect research samples, and explore eight levels in astronomy, condensed matter, and physics education. The game runs in a browser and can be installed as a progressive web app (PWA) for landscape play on a phone or tablet.

Built with Phaser 3, TypeScript, and Vite. Phaser draws the original pixel art at runtime.

See the [changelog](CHANGELOG.md) for release history and the development versioning scheme.

## Play

Open the GitHub Pages address shown under **Settings → Pages**. Select a research area and level, then collect the level’s required regular samples shown on the level card and HUD and enter the research station’s exit portal. A clean run targets about three minutes. Allow four to six minutes for a first successful run.

| Action | Keyboard | Gamepad | Mouse or touch |
| --- | --- | --- | --- |
| Browse research areas and levels | Up/down for areas, left/right for levels | Stick or D-pad | Select a tab or level card |
| Start the selected level | Enter or Space | A | Select a level card |
| Move | A/D or left/right arrows | Left stick | Hold an arrow |
| Jump or double jump | Space, W, or up arrow | A | Tap **Jump** for a hop, hold for height, or tap again in midair |
| Toggle the research scanner | E | X | **Scan** |
| Open the Discovery Journal (main menu) | J | — | **Discovery Journal** |
| Pause or resume | P | | **Pause** or **Resume** on touchscreens |
| Return to the menu | Esc or Q | B | **Menu** on touchscreens, **MAIN MENU** on desktop |
| Restart the level | R | | **Play again** on the results card |
| Toggle full screen | F during a level | | **Full screen** on the main menu, where supported |
| Change avatar on the menu | C | LB / RB | Select a portrait |
| Inspect highlighted researcher | E | X | Double-tap a portrait |
| Adjust or mute music on the menu | `[`, `]`, or M | | **−**, **+**, or **Mute** |

Choose Lion Cub, Lion Scientist, Einstein, or Marie Curie. All four have the same movement and collision size.

### Samples, hazards, and scores

- **Jump timing.** Tap for a short hop or hold for a full first jump. Press again in midair for a full double jump. There is a brief grace period after leaving a ledge and a short buffer for a jump pressed just before landing.
- **Camera.** The viewpoint looks ahead in the direction of travel. Gold markers show where the upper route drops to lower platforms in Transit Light Curve.
- **Pulsar sweeps.** The amber outline warns of an upcoming sweep. Only the bright inner cone can deal damage.
- **Scanner.** Look for small glints, then scan to reveal nearby secret ledges and optional samples or to identify nearby hazards. Scanning is free. It runs for up to six seconds, and activations are at least nine seconds apart. Once revealed, a secret ledge stays solid for the rest of the run. Jump beside it from the ground, then steer onto the ledge.
- **Secret samples.** Each is worth 750 points. The research station counts regular samples toward its sample goal.
- **Hazards.** Stomping a roaming enemy from above earns 200 points. Use the warning rings and beam outlines to time crossings around emitters and pulsars. Radiation emitters and pulsar beams hold their timing during pauses and lab popups.
- **Checkpoints and scoring.** A fall costs one heart and 100 points. If you still have hearts, you return to the last checkpoint. At zero hearts, the run ends and you return to the main menu. Samples, powers, evidence, checkpoints, remaining health, and time under six minutes contribute to the score.
- **Replay.** A successful finish advances the saved layout for that level. Eligible ledges, paired samples, power-ups, and hazards can move on the next run. Scanner glints lead to different nearby approaches on replays. Checkpoints, major routes, research stations, and the transit platforms stay in place.
- **Research labs and scoring.** Optional labs in EXO-2, CM-1, and CM-2 award 750 points for interpreting evidence. In a lab dialog, move the highlight with the arrow keys and press E to confirm. The smaller time bonus excludes pauses and lab popups. Mission recaps use the samples collected that run. Browse per-level top fives with the score panel arrows (H on keyboard), and use Show legacy scores (L) to see earlier records.

- **Secret research rooms.** Each expedition hides a hatch in its scenery. Scan nearby for a clue, then approach and press **Enter** (E on keyboard or X on gamepad). In the two Physics Education rooms, climb to the glowing field note and stomp the switch that matches the clue. The other six rooms use longer interactive science puzzles. Planet Archive offers two holographic planets: use **Scan** to compare their radii for six seconds, then take the upper route for the smaller world. The lower route ends at a return pad, and the exit gate opens only after the correct route. Pasta Cavern lets you scan three nuclear matter geometries, then stomp Gnocchi, Spaghetti, or Lasagna to drop a batch into the stacking pit. Clumps and rods settle in irregular piles; four sheets stack into a continuous bridge. Cross it to unlock the sky portal. This is an arcade geometry model, not a simulation of nuclear forces. Lost Signal Relay uses rhythmic transit platforms: land on two distinct periodic signals and reach the signal lock; bounce springs recover missed jumps. Vortex Chamber uses a Spin-Up stomp pedal to toggle two or four modeled vortex currents; ride the four rising lifts to the balcony. Scan for periodicity or current-height clues. These currents are an arcade analogy for quantized vortices, not literal neutron-star updrafts. Molecular Workshop lets you scan an alternating conjugated chain, light at least three distinct connected rings, then land on the final ring or reach the drain from the chain. Broken rings temporarily lose collision; bounce springs help you recover. Solar Cell Service Bay lets you stomp an electric field direction to send holes and electrons in opposite directions, then jump up to release the trapped electron. The trap represents charge trapping, not reversal of actual recombination. Solving earns 750 points and opens a walk-in sky portal roughly one-fifth of the level ahead. Return to the hatch and press **Leave**, E, or X to go back to the same spot. Escape, Q, gamepad B, or the touch **Menu** button also returns to the entrance.

## Research areas

| Area | Level | What you do |
| --- | --- | --- |
| Astronomy | **EXO-1 · Exoplanet Explorer** | Cross terrestrial, super-Earth, Neptune-like, and gas-giant zones with different environments and hazards. |
| Astronomy | **EXO-2 · Transit Light Curve** | Move between upper full-starlight platforms and lower in-transit platforms. Record dips along the route, then compare two telescope signals in an optional lab near the exit. Ground-level false-positive antagonists send long-range bursts up toward the ledges. Dotted paths show the upcoming spread. |
| Astronomy | **NS-1 · Surface & Crust** | Descend through the atmosphere and crust, encountering neutron drip, proposed nuclear pasta shapes, and warned crustquakes. Learn the emitter and pulsar warnings in separate stretches. Scan near the glints to reveal an optional high route to a bonus sample. |
| Astronomy | **NS-2 · Core Descent** | Navigate currents and vortices while exploring models of the superfluid outer core and the uncertain inner core. Time moving-ledge crossings around combined beam and emitter hazards. |
| Condensed Matter | **CM-1 · Molecular Materials** | Compare how far charge travels on ordered and disordered tracks, then cross zones with different mobility. |
| Condensed Matter | **CM-2 · Charge Transport** | Compare how a trap delays charge collection, then navigate fields, hopping, and donor–acceptor interfaces. Trap Release prevents trap slowdowns for nine seconds. |
| Physics Education | **PER-1 · Motion Laboratory** | Compare motion regimes using a live position–time graph. |
| Physics Education | **PER-2 · Learning Through Discovery** | Complete three predict–observe–explain stations. A station opens once you land. Choose an answer by tapping it, pressing 1/2, or selecting with left/right and confirming with Enter or gamepad A. A correct explanation earns 500 points before bonuses. |

Discoveries appear briefly below the upper-left HUD while you play. The Discovery Journal on the main menu saves the full science explanations and arcade simplifications on your device. Hidden scanable Easter eggs now add a few playful entries as well, one in each main expedition. The alpha, beta, gamma, infrared, and X-ray hazards use stylized colors, distances, and timing. The neutron-star cards distinguish established findings from proposed interior models.

| Area | Power-ups |
| --- | --- |
| Astronomy | Gravity Backpack, Magnetic Shield, Orbital Assist |
| Condensed Matter | Energy Boost, Exciton Shield, Mobility Enhancer |
| Physics Education | Spring Launcher, Evidence Bonus, Motion Booster |

Jump boosts last 8 seconds and speed boosts last 9 seconds. Shields last up to 10 seconds and absorb one hit. **Evidence Bonus** lasts up to 10 seconds and doubles the next regular sample reward in Motion Laboratory or the next correct explanation reward in Learning Through Discovery.

## Install on a phone or tablet

1. Open the deployed HTTPS site. In **Android Chrome**, use **Install app** or **Add to Home screen**. In **Safari on iPhone or iPad**, use **Share → Add to Home Screen** and enable **Open as Web App** if shown.
2. Launch the game from its home-screen icon and rotate to landscape. Hold a movement arrow with one thumb and tap **Jump** or **Scan** with the other. The Discovery Journal, lab answers, and mission results use touch-friendly buttons.
3. For offline play, launch online first and allow the game and music to finish caching. To check the cache, turn on airplane mode and relaunch.

On the main menu, select **Check for updates**, then **Update now** when one is available. After the game restarts, open **Check for updates** again to confirm the running version in the dialog. If your installed copy predates the update button, open it online so it can download the new build, then close all game tabs and windows and reopen it online.

## Develop locally

With Node.js 24 and npm, install the locked dependencies and start Vite.

```bash
npm ci
npm run dev
```

Open the URL printed by Vite. Test and preview the production build with the following commands.

```bash
npm test
npm run build
npx vite preview
```

The production build writes `dist/` and generates a service worker with the offline asset list. Use the production preview to test installation and offline behavior.

## Deploy to GitHub Pages

Under **Settings → Pages**, select **GitHub Actions** as the source. The workflow runs on pushes to `main` and can also be run manually from the Actions tab. It installs locked dependencies, runs the tests, builds the PWA with relative asset URLs, and publishes `dist/` as the Pages artifact. The generated service worker, icons, and audio are included automatically.

When upgrading from the old workflow, remove the tracked `docs/` export with `git rm -r docs/` and commit its removal with the workflow update. Keep source assets in `public/`. The generated `dist/` folder is gitignored.

## Publish a GitHub release

Update the npm version and add a matching entry to `CHANGELOG.md`, then push to `main`. For example, npm version `0.6.10` publishes as `v0.6.10`, while a new milestone with npm version `0.7.0` publishes as `v0.7.00`. The workflow tests and builds the game once, then publishes it to Pages and creates a GitHub release for that tag with the changelog entry and a ready-to-host PWA ZIP. GitHub also attaches source archives for the tagged commit.

An existing release is skipped on subsequent runs. The first run can publish the current version if it has no release yet. Earlier milestones are preserved once their own versioned commits are released. To publish a previous milestone, use its original release commit and build, since the current workflow only publishes the version in the build it just tested.

## Planetarium lobby and audio

The planetarium lobby QR code opens the deployed game page on the visitor’s phone. Rotate to landscape, then choose a research area and level. The game shows a short tip on the first visit. Installation is optional. Scores, avatar choice, volume, and completed-run counts are saved locally in the browser.

Music defaults to 10% volume and adjusts in five-percentage-point steps. Browsers may require a click, tap, or keypress before music starts. The nine MP3s stream through HTML audio, with loudness compensation matched to −20.3 LUFS before the master volume. Scene changes fade music in over 750 ms and out over 500 ms. Short sound effects reuse a single audio context.

| Scene | Track | Scene | Track |
| --- | --- | --- | --- |
| Main menu | Mapping the Zenith | EXO-1 | Planet X |
| EXO-2 | Kepler’s Horizon | NS-1 | Beneath the Crust |
| NS-2 | Under the Stellar Current | CM-1 | Conjugated Chains |
| CM-2 | Electron Highway | PER-1 | Laws in Motion |
| PER-2 | Eureka Loop | | |

## Code map

| File | Responsibility |
| --- | --- |
| `src/main.ts` | Runtime art in `BootScene`, level selection in `MenuScene`, shared platforming in `LevelScene`, and specialized research scenes |
| `src/gameData.ts`, `src/researchData.ts` | Level catalog, gameplay constants, discovery text, and lab experiments |
| `src/variety.ts`, `src/radiation.ts` | Avatars, power-ups, seeded layouts, radiation patterns, and secret ledge collision rules |
| `src/card.ts`, `src/touchControls.ts`, `src/fullscreen.ts` | Card actions, multitouch controls, and browser full screen |
| `public/manifest.webmanifest`, `scripts/` | PWA metadata and generation of the versioned offline cache |

### Physics Education secret rooms (v0.6.32)

- **Graph Track:** Step onto START, then follow the timed walk–stop–walk pattern for six seconds. Scan displays the graph and floor guides. Retry by returning to START.
- **Fair Test Room:** Trial A is fixed. Stomp RAMP or CART to configure Trial B, then LAUNCH. Make only the ramp steeper; keep the cart light. Scan compares variables. The carts use an ideal ramp model in which equal ramps give equal acceleration independent of mass.

Both rooms use the same 2048px layout, keyboard/controller/touch inputs, reduced-motion support and one-time research reward as the other redesigned rooms.

### Unified visual polish (v0.6.33)

Runtime-generated pixel art now extends to collectibles, power-ups, checkpoint markers and exit landmarks. The core, molecular and education stages have layered parallax. The menu shows gold stars for completed expeditions and cyan keys for secret rooms solved from this release onward (older secret completions were not stored separately). Secret-room awards remain once per run; badges persist across runs. Dust, sparks and stomp impacts are visual only and disabled under reduced-motion preferences. No remote fonts or assets are required.

### Avatar facing correction (v0.6.34)

All four avatars now use a clear right-facing profile and a four-frame side-view running stride. The existing sprite mirroring handles leftward movement. Texture dimensions, input handling and physics remain unchanged.


### Researcher progression (v0.6.35)

The existing main menu keeps all four avatar cards visible. Choose a card or cycle with C / controller LB or RB. Press Scan (E / controller X) or double-tap a portrait on a touchscreen to open its profile; close with E, Esc, X, B, or Close. Locked researchers may be inspected, but choose an unlocked researcher before starting an expedition. Previous level completion records automatically qualify for unlocks.

| Researcher | Unlock | Main-expedition bonuses |
|---|---|---|
| Lion Cub | Available immediately | +15% run speed and midair acceleration; +10% second-jump height |
| Lion Scientist | EXO-1 and EXO-2 | Four hearts; +30% damage immunity interval; easier valid stomps |
| Einstein | NS-1 and NS-2 | +30% scan range; 8s active scan; 7s reactivation timer measured from activation |
| Marie Curie | CM-1 and CM-2 | +30% timed power-up duration; +25% sample pickup reach |

All expeditions remain open. Abilities are passive and do not alter secret-room challenge physics or scanner timing. No score records are reset; the existing shared leaderboard and health/time bonuses remain in place.

### Main-menu badge legend (v0.6.36)

The two-row legend beneath the right-hand level cards uses the same gold star (level completed) and cyan key (secret room solved) icons as the level cards. It is visible on desktop and touch layouts.

### Discovery recall and open ceiling (v0.6.37)

Discovery summaries appear for 3–5 seconds with a 1.5-second gap between automatic cards. Press Scan (E / controller X / touch Scan) to reread the most recently displayed card for seven seconds, even during scanner cooldown. Turning an active scanner off does not recall a card. Newly earned discoveries take precedence; the journal retains the full text. Main-level jumps can travel above the screen without a ceiling collision; the camera stays vertically fixed and a gold marker indicates the avatar while fully off-screen. Secret rooms retain their existing boundaries.

### Main-menu cleanup (v0.6.38)

The completion badge legend is stacked below the right-hand level cards. The menu Scan button is replaced by a small profile hint; double-tap the same avatar within 450 ms on touchscreens, or use E / controller X. A single tap still selects the avatar. Gameplay Scan is unchanged.

### Reset progress (v0.6.39)

Use **Reset Progress** next to **Check for updates** on the main menu. Confirm to clear local level and secret room completions, researcher unlocks and selection, Discovery Journal, and current and legacy high scores. Music volume and the first-launch tip setting are preserved. The game reloads with the Lion Cub available and all expeditions still accessible. Cancel leaves progress unchanged.

### Enhanced exoplanet graphics (v0.7.02)

Use **Graphics: Classic / Enhanced** beside Reset Progress. Classic is the default, and the preference persists across sessions and progress resets. Enhanced changes both exoplanet backgrounds: EXO-1 uses a pre-rendered nebula and binary stars, a distant asteroid layer, and four textured planetary specimens. EXO-2 uses a quiet deep-space sky, near-star parallax and three identical textured red M-dwarf/occulting-planet markers anchored to the original transit locations and rendered behind the foreground platforms and pickups. All foreground sprites, platforms, hazards, scoring, and secret rooms retain their existing behavior and art. Missing background textures automatically fall back to Classic. All ten WebP files are bundled and precached for offline play; `python scripts/render-exo-background.py` and `python scripts/render-transit-background.py` regenerate the respective backgrounds (development-only NumPy and Pillow). No new runtime dependencies.

### Enhanced research backgrounds (v0.7.03)

Enhanced now supports all eight main expeditions. NS-1 uses layered crust and crystal formations; NS-2 uses a glowing core horizon and illustrative superfluid vortex filaments; CM-1 features molecular lattice and conjugated chain models, CM-2 adds illustrative charge and trap motifs; PER-1 uses instrument benches and motion graphs, and PER-2 uses comparative ramp diagrams. All six new levels use locally bundled far and mid WebP tiles at scroll factors 0.15 and 0.35, depths -12 and -11. Zone tints are kept behind gameplay at depth -10. No foreground physics or secret-room art changes; each level falls back independently to Classic. The new textures are loaded on first entry to each enhanced expedition (not during boot); local assets are included in the offline precache. These stylized environments are illustrative arcade models, not literal views of microscopic matter. Regenerate with `python scripts/render-research-backgrounds.py` (NumPy and Pillow, development only).


### Enhanced foreground and main-level gameplay refinements (v0.7.04)

Enhanced mode now includes biome-specific rendered terrain and ledges, layered nuclear pasta, research station/solar-cell exits, optional research apparatus, checkpoint markers, collectibles and power-ups, and the five antagonist sprites plus pulsar. The 51 WebP textures retain the original native sprite sizes; existing pixel-art avatars and all secret-room art remain Classic in both modes. Missing art falls back per texture, with pickup/glint pairs selected together. The textures load on entry to the first enhanced expedition and are bundled in the offline PWA. Regenerate with `python scripts/render-foreground.py` (development-only Pillow and NumPy).

Both modes use the revised antagonist projectile system: 620 px maximum range, 440 px/s speed, randomized single shots, three-shot bursts or five-shot upper fans according to the enemy. The warning cue identifies the source without displaying a trajectory. The rotating pulsar beams remain a separate scientific hazard. Main-level ledges use conservative 60 px vertical clearance (54 px avatar body plus 6 px margin) across overlapping moving sweeps and above the floor. Small layout adjustments also move associated samples and labels. Secret-room puzzle geometry and behavior are unchanged.

### Power-up HUD placement (v0.7.05)

Active power-up names and countdown bars appear immediately to the right of the clock in every main expedition, in both graphics modes. The transit light curve stays unobstructed. Multiple active powers share the row without covering the Pause/Menu controls.

### Cartoon researchers (v0.7.07)

Enhanced mode now features rounded, shaded cartoon versions of all four researchers in the menu, researcher profile, main expeditions and secret rooms. Classic keeps the original pixel art. The game still uses the same character abilities, animation timing and collision geometry. All 36 local WebP frames are included in the offline cache. If a character's Enhanced animation set is incomplete, the game uses that character's Classic artwork instead.
