# Changelog

Release history for **Physics Quest: Research Run**.

Development releases use `0.Y.XX`. Increase `Y` for a major development milestone and reset `XX` to `00`. Increase `XX` for each smaller release, including fixes and interface adjustments. The changelog displays two digits for `XX`. npm metadata uses the equivalent unpadded SemVer version (for example, `0.5.3` for `0.5.03`).

The earlier v15–v18 releases are mapped below from the original README. Their legacy labels are shown alongside the new milestone numbers.

## 0.7.12

- Address student playtest findings: reliable Enhanced portraits; session storage fallback; pause-safe scanner, powers and warnings; persistent pause banner; portrait orientation pause; corrected motion-lab acceleration; gentler velocity-limited camera turns.
- Improve controller discovery, results selection, input-specific scanner hints, modal and fullscreen keyboard isolation, remembered mute volume and cross-tab PWA update prompts.
- Distinguish required/extra samples, hidden data and room completion; arm the PER-2 Evidence Bonus until a correct lab explanation; check checkpoint respawn against active collision bodies; use the player's actual Arcade body for pulsar damage.
- Correct the ideal spring/cart experiment's third-law force-pair question. Preserve existing levels, assets and puzzle mechanics.

## 0.7.11

- Adjust Easter-egg placement for clearer reading in play: the NS-2 lighthouse now stands on a solid base platform rather than inside a gap, the CM-2 OLED display now rests on a floor platform instead of hovering, and the PER-1 SPS spherical cow now appears as a faint upper-background prop in the style of the Voyager cameo.
- Release archive packaging continues to place the repository contents directly at the ZIP root, and the filename no longer includes the word "root".

## 0.7.10

- Refine the NS-1 pasta Easter egg so it reads clearly during play: the plate is now shown directly as a larger face-on background prop in the upper play space, with reduced opacity so it sits behind the action instead of reading like a separate moon or collectible.

## 0.7.09

- Refine the new Easter eggs so they read more clearly in-game: the neutron-star pasta joke is now shown as a face-on pasta moon, the tiny lighthouse sits directly on the base platform, the condensed-matter sky pattern becomes a molecule-style Leo constellation, the device Easter egg becomes a small OLED display, and the Physics Education spherical cow now more closely echoes the SPS-style reference sticker.
- Update the matching Discovery Journal text so the Easter-egg explanations better match the revised artwork.

## 0.7.08

- Add one scan-revealed Easter egg to each main expedition, with a matching Discovery Journal entry. The set includes a drifting Voyager probe, a tiny alien observer, an Italian pasta plate, a miniature lighthouse, a lion-shaped molecular arrangement, a thin-film test bench, a spherical cow with a lion mane, and a chalkboard that flips from Newton’s gravity law to Einstein’s field equation while the scanner is active.
- Easter eggs are decorative only: they do not change routes, collisions, sample goals, hazards, or secret-room progression. They respect the existing scanner timing and remain available in both Classic and Enhanced graphics modes.

## 0.7.07

- Replace Enhanced avatar art with locally bundled, shaded cartoon sprites for Lion Cub, Lion Scientist, Einstein and Marie Curie. Preserve Classic artwork, the 44 × 58 frame dimensions, body size, animation keys, abilities and all puzzle behavior. Idle and four running poses are individually illustrated; airborne and hurt poses are derived from those poses. All 36 frames load before the menu, with complete per-avatar Classic fallback if a texture is missing. Use the same artwork in the menu, researcher profile and all playable scenes.

## 0.7.06

- Add Enhanced character sprites for all four avatars across the menu, expeditions and secret rooms. Enhanced mode now swaps in richer offline-generated portrait, idle and run/jump frames while preserving the original frame size, hitboxes and Classic fallback.
- Apply a visual consistency pass to short-form interface text: active power labels, scanner status, HUD callouts, menu avatar labels and other button-style overlays now use the same retro display treatment as the rest of the 0.7 UI.

## 0.7.05

- Move active power-up names and countdown meters beside the expedition clock, above the scanner status and clear of the transit graph. Fit concurrent powers into the available space and reserve the touch Pause/Menu controls. No changes to power-up effects or secret rooms.

## 0.7.04

- Add 51 locally generated Enhanced foreground WebP textures: four terrain families, nuclear pasta platforms, research stations and solar array, optional lab apparatus, emitter bases, checkpoints, samples, all nine power-ups, pulsar and all five antagonist sprites. Keep the native Classic texture dimensions, collision sizes and exit bounds; independent Classic fallback for missing art. Secret rooms and existing Enhanced backgrounds remain unchanged.
- Upgrade antagonist projectiles in all eight expeditions to 620 px travel at 440 px/s. Use seeded randomized single shots, three-shot bursts and five-shot upper fans, with fixed launch origins and swept hit checks. Remove pre-launch directional guides; retain local warning cues, pause-aware hazard clocks, protection near checkpoints/research access points and separate rotating pulsar beam mechanics.
- Audit and correct headroom in the main expeditions and replay layouts. Maintain at least 60 px vertical clearance where ledge envelopes overlap or cross the floor, including full moving-platform sweeps; reposition nearby samples and captions with adjusted platforms. Preserve authored scanner steps and protected horizontal positions; ensure hidden bonus ledges also leave adequate clearance.
- Add shared pure layout and projectile tests, asset dimension/fallback coverage, and a reproducible development-only foreground renderer. Existing PWA precache bundles all assets offline.

## 0.7.03

- Extend Enhanced backgrounds to NS-1, NS-2, CM-1, CM-2, PER-1 and PER-2 with distinct locally rendered WebP scenery and two continuous parallax layers per level. All enhanced backgrounds now cover all eight expeditions.
- Keep all enhanced scenery behind gameplay at negative depths; preserve Classic renderers, region signs, EXO art, foreground physics, progression and all secret rooms. Add independent fallback, tile coverage and render-order regression tests.
- Include the reproducible development-only research background renderer. Existing PWA precache includes all local assets.

## 0.7.02

- Fix EXO-2 Enhanced render ordering: keep the host star and occulting planet behind platforms, samples, hazards and other default-depth gameplay objects. Preserve world positions, Classic mode and transit mechanics.
- Bundle the revised red M-dwarf host texture and matching development renderer. Add a render-depth ordering regression test.

## 0.7.01

- Extend Enhanced graphics to EXO-2 (Transit Light Curve): a quiet deep-space sky, near-star parallax, textured limb-darkened host star and dark occulting planet repeated at the three original transit locations. Preserve the original route trace, labels, platforms, evidence triggers and all secret rooms.
- Bundle four additional offline WebP textures and a reproducible development-only renderer. Keep independent Classic fallback for both EXO levels and extend graphics-mode regression tests.

## 0.7.00

- Begin enhanced graphics milestone with an EXO-1-only pilot: original pre-rendered nebula, binary stars, textured planets and distant asteroids on three parallax layers. Classic art, gameplay geometry and all secret rooms are unchanged.
- Add a persistent Classic/Enhanced menu toggle beside Reset Progress. Classic is the default; all other expeditions retain Classic graphics for now. Bundle all six WebP assets locally for the existing PWA precache, with Classic fallback if any asset is unavailable.
- Make the Discovery Journal button two lines and preserve graphics settings when resetting progression.
- Add graphics mode regression tests and a reproducible offline background renderer.

## 0.6.39

- Add a menu-only Reset Progress button next to Check for updates, with a cancel-first confirmation. Clear completion records, researcher selection/unlocks, journal entries, and current/legacy scores while preserving music and first-launch settings; reload to refresh in-memory state.

## 0.6.38

- Stack the completion badge legend beneath the right-hand level cards (below Core Descent in Astronomy). Remove the menu Scan button; double-tap an avatar on touchscreens to inspect its profile. Keyboard E and controller X remain unchanged. Add double-tap regression tests.

## 0.6.37

- Shortened discovery toasts to 3–5 seconds by summary word count, with a 1.5-second gap between cards, compact spacing and a 250 ms fade. Scan recalls the latest displayed discovery for seven seconds, including during scanner cooldown; new discoveries take priority.
- Disabled only the upper physics-world boundary in main expeditions so jumps can travel naturally above the fixed camera. Added a static gold position marker for fully off-screen avatars. Secret-room bounds and jump mechanics remain unchanged.

## 0.6.36

- Added a permanent main-menu badge legend beside the control instructions: gold star for a completed level and cyan key for a solved secret room. Existing layout, badge criteria and saved progress remain unchanged.

## 0.6.35

- Added four playable researcher ability profiles: Cub mobility, Lion Scientist defense, Einstein scanner and Marie Curie power-up/sample reach.
- Unlock Lion Scientist after both EXO levels, Einstein after both NS levels, and Curie after both CM levels. Existing completion records grant access automatically; all eight levels remain accessible.
- Keep the existing menu card positions. Dim locked avatars and show a padlock. Open the researcher profile only through Scan (E / controller X / menu Scan button); cycle avatars with C or controller LB/RB.
- Apply abilities in main expeditions only. Secret room movement, scanner, geometry, and scientific puzzle behavior remain standardized. No extra dependencies or remote assets.

## 0.6.34

- Redrew all four avatars as right-facing side profiles, with forward-pointing boots, rear hair/mane details and a clearer four-frame run cycle. Existing left/right mirroring, texture sizes and gameplay collision geometry are unchanged.

## 0.6.33

- Unified runtime 2× pixel art for collectibles, power-up badges, checkpoint flags, pulsars and research-station/solar-cell exits; original texture dimensions and gameplay bounds retained.
- Added cached, two-layer main-level parallax for the core, molecular and physics-education environments, menu star drift, selected-avatar walk animation and persistent level/secret completion badges.
- Added reduced-motion-aware dust, collection sparks and stomp impact feedback, beveled HTML overlays and offline retro display typography.
- Removed unreachable secret-room field-note/quiz scaffolding without changing puzzle layouts, timing or reward rules. Retained the 0.6.32 duplicate-function build correction.

## 0.6.32

- Graph Track: wide motion-sensor laboratory with a six-second walk/hold/walk experiment, live position–time trace, segment checks, retryable start sensor and scan guides.
- Fair Test Room: wide side-by-side cart trials, stomp-operated ramp/cart settings, synchronized release, scan comparison and completion only when ramp steepness is the sole change. Equal ramps use equal ideal cart acceleration regardless of mass.
- All eight secret rooms now use wide interactive layouts. Added graph boundary, displacement/span, fair-test outcome and cart timing regression tests. Existing six room definitions and mechanics retained.

## 0.6.31

- Molecular Workshop: 2048px chain traversal, ten ring platforms, permanent conjugated contacts, timed defect drops, recovery springs, six-second bond scan and gated drain completion.
- Solar Cell Service Bay: 2048px two-step charge collection experiment, opposing charge motion, retryable field selection, elevated trap-release stomp and illuminated contacts. The trap is an arcade model of charge trapping, not reversal of recombination.
- Added molecular lattice and apparatus pixel art, reduced-motion variants, and pure geometry/state tests. Existing EXO and NS puzzle definitions and gameplay retained.

## 0.6.30

- Lost Signal Relay: wide periodic and irregular platform routes, two recovery springs, six-second cadence scan, two distinct transit contacts and signal lock gate.
- Vortex Chamber: wide room, stomp-operated rotation dial, two or four quantized vortex model lifts, height scan and high balcony portal. The upward currents are an arcade analogy, not a literal consequence of neutron-star rotation.
- Both rooms retain controller, keyboard, touch, pause, reduced-motion and one-time scoring behavior. Added timing, geometry and completion tests.
- Retains Planet Archive and the v0.6.29 Pasta Cavern stacking experiment.

## 0.6.29

- Pasta Cavern now demonstrates nuclear pasta geometry through persistent clump and rod piles and four vertically stacked sheets. A continuous collision surface and crossing reward are available only after the correct stack is complete.
- Scan compares three nuclear matter geometries; reduced motion shows the same settled experiment instantly.
- Added deterministic layout and puzzle-state regression tests.

## 0.6.28

- Removed the upper/lower route labels from Planet Archive so players compare the specimens directly.
- Hide completed choice plaques, labels, and icons in all secret rooms instead of displaying Done boxes; keep the physical platforms and sensors unchanged. Pasta Cavern hides the choices as soon as bridge construction begins.
- Retains the TypeScript regression-test fix for the removed archive platform.

## 0.6.27

- Grouped the safe-area touch Pause and Menu buttons; hid the duplicate canvas menu on touch layouts and made Menu return from secret rooms to their expedition.
- Planet Archive now has two scannable holographic radius specimens, a solid divider, an unsolved energy gate, and a visible return pad on the larger-world dead end.
- Pasta Cavern now offers Gnocchi, Spaghetti, and Lasagna stomp choices, a scannable flat-slot blueprint, distinct feedback for wrong shapes, and a sequential solid slab bridge for the correct answer.
- Redrew secret rooms with continuous 2× pixel-grid scenery, compact headers, parallax windows and rock layers, bulkhead hatches, pixel warp arches, and grounded avatar walk cycles. Optional effects honor reduced motion.

## 0.6.26

- Piloted two longer secret rooms. Planet Archive uses a branching jump route based on planet radius. Pasta Cavern lets players place a flat sheet, then cross the bridge they built to unlock the portal.

## 0.6.25

- Redesigned secret rooms with eight level-themed backdrops and distinct platform and switch layouts.
- Simplified the puzzles to two choices per step, added direct instructions and visual clues, and made switches respond only to deliberate jumps from a solid surface. Switches no longer bounce the player.

## 0.6.24

- Research dialogs highlight a choice by default. Use the arrow keys to move the highlight and E to confirm, including when running a comparison, skipping a lab, or continuing after an answer.

## 0.6.23

- Rebuilt the eight secret research rooms as walk-in platforming spaces. Climb to a field document, then land on switches from above to operate the themed apparatus.
- The Lost Signal Relay adds a timed stomp. Players walk into the unlocked sky portal or use the hatch to return beside the entrance.

## 0.6.22

- Gave each expedition its own terrain and checkpoint layout and set sample goals from 12 to 18. Added optional ledge routes in the materials and teaching labs.
- Replaced visible scanner labels with subtle glints and varied bonus ledge approaches on replays. Scanning remains free with the existing cooldown.
- Gave emitters distinct warning, firing, and recovery rhythms. Charge Transport introduces Trap Release, a power-up that prevents trap slowdown for nine seconds.

## 0.6.21

- Added a hidden research room to every expedition. The eight puzzles cover planet size, transit timing, nuclear pasta, superfluid vortices, molecular connections, charge collection, motion graphs, and fair experiments.
- Scan near a hatch to reveal it or approach closely to enter. Solving a room earns 750 points once per run and opens a sky portal roughly one-fifth of the level ahead. Leaving early returns to the entrance.
- Each sky portal descends onto reserved solid ground. The shortcut keeps the current run, including health, samples, score, and the last checkpoint.

## 0.6.20

- Transit Light Curve antagonists fire long-range volleys in a randomized upward fan. Dotted warning paths show where the shots will travel, including onto elevated routes.

## 0.6.19

- Separated data coins, power-ups, and antagonists on first runs and replays. Transit Light Curve reserves its elevated routes for data and moves supplies and antagonists to ground level.
- Restored world-space zone signs and removed the fixed effect notices and proximity-based Stomp and Dodge prompts.

## 0.6.18

- Added optional research labs in EXO-2, CM-1, and CM-2. Compare simulated transit signals or run charge carriers side by side, then use the evidence to answer for 750 research points. All labs wait for a landing.
- Mission recaps use the samples collected and the lab completed in that run. The time bonus now uses active play time at two points per second under six minutes.
- Local high scores now keep the top five for each level. Legacy scores remain viewable under their original scoring rules.

## 0.6.17

- Radiation emitters, pulsar sweeps, and crustquakes keep their phase while the game is paused or a lab popup is open.
- Hits knock the player away from the source. Nearby enemies show a stomp or dodge cue using the same rules as their collisions.
- Redrew the five enemy sprites with distinct pixel silhouettes, corrected running arm positions on all avatars, and widened the Lion Scientist’s mane.

## 0.6.16

- Losing the final heart to a hit or a fall now ends the run and returns to the main menu after a brief message. The transition uses a fade unless reduced motion is enabled.

## 0.6.15

- Improved contrast and labeling for Transit Light Curve landings and numbered the optional pasta route after scanning.
- Added nearby warning tones and a visible pulsar warning icon. Cues remain readable with sound off and do not require flashing.

## 0.6.14

- Redesigned pulsar art and added a lighthouse-style conical sweep. Only its bright inner sector deals damage while active.
- Added an optional scanner-revealed nuclear-pasta route in Surface & Crust with a visible reward beacon and a 750-point sample.

## 0.6.13

- Surface & Crust introduces the emitter warning and pulsar sweep separately. Core Descent combines timed beams, emitters, and moving ledges. Hazard layouts keep their timing and spacing on replays.

## 0.6.12

- Brought the Left and Right touch buttons closer together and shifted Scan and Jump inward.

## 0.6.11

- Moved touch controls to the lower sides, increased directional button spacing and edge clearance, and moved Pause to the top. The playfield uses more of the landscape screen.

## 0.6.10

- Added smooth camera look-ahead with a short turn delay and marked the lower landings in Transit Light Curve.
- Placed scanner bonus ledges at a reachable height with a clear approach from the ground.
- PER experiment popups wait for the player to land, including when the station is crossed mid-jump.

## 0.6.09

- Added a 90 ms ledge grace period, 120 ms landing buffer, and variable first-jump height for keyboard, gamepad, and touch. Full jumps and double jumps retain their previous launch speeds.

## 0.6.08

- All eight levels now complete when the avatar enters the exit portal. Players can pass above it to collect remaining samples before finishing.

## 0.6.07

- Moved the last Transit Light Curve checkpoint to the platform before the final climb.
- Added rotating pulsar beams and scanner-identifiable radiation antagonists to both neutron-star levels.

## 0.6.06

- Moved discovery messages below the shared HUD and gave the transit monitor extra clearance in Transit Light Curve.

## 0.6.05

- Restored movement instructions on the menu and added spacing for research-area labels and level-card text.

## 0.6.04

- Added original pixel-grid run, rise, fall, double-jump, and hurt poses for all four avatars, with a reduced-motion run pose.
- Added biome-specific ground caps and ledges, distinct nuclear pasta artwork, and a subtle parallax layer in Surface & Crust.
- Replaced sample spins with a brief pixel glint.

## 0.6.03

- Replaced large zone labels with brief entry notices, directional environmental markings, and compact indicators for active movement effects.
- Distinguished hazard warning and active phases with shape and contrast, and reserved radiation names for scanner identification.
- Redrew the three PER-2 demonstrations with recognizable falling balls, timed position marks, and paired force arrows on spring carts.

## 0.6.02

- Shortened power-ups to 8–10 seconds, including a 10-second window to use Evidence Bonus.
- Checkpoint banners start lowered and rise in gold on first activation.
- Discovered ledges block riders being carried sideways by nearby moving platforms when there is insufficient clearance.

## 0.6.01

- Moved the running version and update status into the update dialog.
- Removed the duplicate Exoplanet Explorer button and replaced the permanent touch instruction with a one-time level-selection tip.

## 0.6.00 · Mobile QR launch

- Added a branded portrait welcome, landscape rotation cue, and a direct start for Exoplanet Explorer alongside the eight-level menu.
- Separated the touch controls from the playfield and updated their styling while keeping edge clearance and touch target sizes.
- Added consistent sample and health icons, segmented scanner and power-up timers, checkpoint activation markers, in-world power-up cues, and point award popups.

## 0.5.05

- Added a main-menu update check, an **Update now** button, and a running version display for confirming the update after restart.

## 0.5.04

- GitHub Actions now tests and builds the PWA from source and publishes the generated output directly. Removed the duplicate checked-in `docs/` export.

## 0.5.03

- Added a dedicated changelog and linked it from the README.

## 0.5.02

- Moved the landscape touch controls up and inward, with additional clearance beyond the device’s reported safe area. Preserved touch targets of at least 48 × 48 CSS pixels.

## 0.5.01

- Moved discovery cards to timed, non-blocking notices below the upper-left HUD. Added a Discovery Journal on the main menu for revisiting the full explanations.

## 0.5.00 · Mobile controls and installable web app

- Added landscape multitouch controls, full-screen support where available, and touch-friendly buttons for discovery, lab, and results cards.
- Added home-screen installation and offline caching.

## 0.4.00 · Discovery and radiation hazards (v18)

- Enabled secret ledge collisions after discovery and queued discovery cards.
- Added radiation-themed hazards to the condensed matter and physics education levels.

## 0.3.00 · Avatars and replay variety (v17)

- Added selectable avatars, research-area power-ups, and seeded changes to eligible layouts after successful runs.

## 0.2.00 · Eight-level campaign (v16)

- Expanded the game to eight levels across three research areas.

## 0.1.00 · Research platforming (v15)

- Introduced scanner cooldowns, secret research areas, hazard stomps, and moving ledges that accelerate deeper into a level.
