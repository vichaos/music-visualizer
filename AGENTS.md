# VIE VISUALIZER — continuity and working instructions

Updated: 2026-12-09 (Asia/Bangkok). Read this file when resuming after context compaction.
The user's latest direct instructions always take precedence over this handoff.

## User intent
- Build a web-based, microphone-reactive 3D visualizer inspired by APEXvj.
- User speaks Thai; communicate in Thai. They want implementation, not repeated permission/design questions.
- Visual ambition matters: immersive worlds, large foreground forms, deep atmosphere, dramatic cameras, detailed reflective materials, and meaningful audio response.
- A small object spinning in the middle of an empty frame is not the target.
- User explicitly requested this AGENTS.md so work can continue when the context window fills.
- Do not claim exact APEXvj fidelity or that a video was watched unless actually inspected.
- Preserve pause, reduced motion, microphone lifecycle, responsive controls and fullscreen fallback.
- Do not commit, publish, deploy, or send messages unless authorized. The user supplied
  https://github.com/vichaos/music-visualizer for this project after discussing GitHub Pages.
- Do not spawn subagents unless the user or a separately applicable instruction explicitly authorizes them.

## References actually inspected
1. https://www.youtube.com/watch?v=c9yhuvUFXA8
   APEXvj 2.0 — Subsquare - Broken (feat. Jane Dawn).
2. https://www.youtube.com/watch?v=L4QcbL59p0U
   Hypocrisy - Roswell 47 Live by apexvj.com, duration 5:46.
   On 2026-12-05, sampled frames across the full timeline and examined selected movements frame by frame through YouTube.
   These are example timestamps, not exact scene boundaries; the video frequently cuts between recurring scenes:
   - 0:40: black reflective sphere cores with dense triangular fragments; strong near/far scale.
   - 1:50 and 4:20: enormous curved mushroom forest, patterned reflective caps/stems, fog layers, shafts of light, camera tilting upward.
   - 1:30 and 3:20: faceted metallic ground with glowing seams and fragments lifting from it. Ground is a complete world.
   - 1:40 and 5:10: bright freely turning particle heads; old paths disperse into dust and fade. No permanent closed looping track.
     At 100, 100.25, 101 and 102 seconds, the head changes direction substantially and old trails persist separately.
   - 2:30: jagged dark structures surround the camera; intense blue/orange light through openings.
   - 2:40: giant curved ribbons/tubes plus many spheres at multiple depths. Strong camera travel and roll.
   - 3:00: elongated petal/blade-like soft forms overlapping in fog.
   - 3:10 and 5:00: many reflective liquid-like bodies above a rippled reflective plane.
   - 4:10 and 5:20: sparse tapered ribbon variations stretching into fog.
   Video camera and lighting change significantly, including close fly-bys and fast cuts.
   Observations above are visual; do not claim a precise BPM or audio synchronization measurement.

## Architecture
- Vite 6.4.1, Three.js 0.180.0, native ES modules; no framework/backend.
- npm start / npm run dev: http://127.0.0.1:8000/ (strict port).
- npm run build builds dist/. npm run preview defaults to port 8000.
- app.mjs: UI, keyboard, timing, signal smoothing, scene changes, fullscreen.
- audio.mjs: Web Audio FFT, bass/mid/treble, microphone error/disconnection lifecycle, demo signal.
- visual.mjs: world registry, renderer, environment, postprocessing, thumbnails and disposal.
- Each world exposes { scene, update(time, signal, camera, calm, pixelRatio) }.
  The optional pixelRatio is actual buffer pixels per CSS pixel; Stellar Drift uses it for point sizes.
- signal = { bass, mid, treble, level, impact }; impact is an onset envelope.
- world-common.mjs: seeded RNG, glow texture/sprites, dust, beat envelope.
- Scene modules: forest.mjs, crystals.mjs, particles.mjs, shattered.mjs, liquid.mjs, ribbons.mjs, fracture.mjs, rift.mjs, petals.mjs.
- particle-motion.mjs: stateful head/trail/dust simulation; npm test runs five particle checks plus six world checks.
- sun-rays.mjs: emitter-masked screen-space light shafts, enabled for worlds with raySource.
- index.html / style.css: controls, responsive layout, fullscreen fallback.
- Key bindings support 1–9, ArrowLeft/ArrowRight (all 21 worlds), F, Space, Escape.
- Fullscreen fallback is required: IAB may reject the native Fullscreen API.
- Keep GPU work bounded, reuse geometry/materials, avoid frame-time allocations.

## Important time/state constraints
- Latest user timing preference (2026-12-05): Auto scenes hold each world for 20–30 seconds,
  then wait up to 3 more seconds for a bass onset. Strong onsets cut immediately; other transitions
  retain the .55-second fade. app.mjs shotLength is [30,23,25,20,28,25,23,20,30,30,28,30,25,30,28],
  with a 25-second fallback. This supersedes the historical 8–12-second durations recorded below.
- render() also runs during thumbnails, resize and scene selection while paused.
- Reduced motion uses fixed time 8 and a constant signal; simulations must stay visually frozen.
- Never advance a simulation merely because update was called with the same time.
- Use a bounded time delta to avoid exploding after a scene has been inactive.
- Simulation should prewarm for a representative thumbnail and first appearance.
- Share the same simulated head path between bright filaments and emitted dust.
- Geometry attribute changes must set needsUpdate. New GPU resources must be disposed.

## Baseline before the current upgrade
- Six worlds: Amber Forest, Obsidian Bloom, Stellar Drift, Shattered Orbit, Mercury Forms, Ribbon Passage.
- Stellar Drift previously used shader-generated closed paths with smooth vector noise, 28,000 points and 1,620 trail points.
  That implementation was tested at approximately 60 FPS, but still moved entire curves rather than preserving emitted particle history.
- Auto scenes used a 28–32-second sequential cycle and 1.2-second fade through black.
- All six scenes previously rendered; 390px mobile layout was checked.
- Audio had oscillator-fixture tests for 85 Hz bass, 5 kHz treble, denial and disconnection.
- The user's physical microphone has NOT been tested.
- Previous pause draw-call check found zero draws over 40 frames. Screenshot byte inequality is not a reliable pause test.
- Temporary browser fixtures were cleared afterward.
- Earlier builds passed; run a NEW build after current edits.

## Current upgrade — completed implementation pass
The nine-world upgrade was implemented and verified on 2026-12-05.
The next conversation should start from this version and the user's visual feedback, not rebuild it.

- [x] Stellar Drift now uses three independently steered heads, 120 stored samples per head, and 22,000 aging dust particles.
      particle-motion.mjs runs a seeded 90 Hz simulation, prewarms four seconds, keeps old emission positions,
      clamps inactive gaps, and maintains a separate frozen snapshot for reduced motion.
- [x] Amber Forest: larger/taller mushrooms, near-camera layers, patterned metallic stems/caps, moving views,
      directional shadows, greater depth and stronger light.
- [x] Shattered Orbit: five cores, stronger shell expansion, 300 surrounding fragments and close camera views.
- [x] Mercury Forms: 34 deforming bodies spread in depth, approximate mirrored bodies below a rippled floor,
      forward motion, camera roll, changing fog colors.
- [x] Ribbon Passage: eight curved strips, 45 spheres, depth, fly-through motion and camera roll.
- [x] Fracture Field added in fracture.mjs: irregular faceted ground, seams, 420 rising fragments.
- [x] Crystal Rift added in rift.mjs: 260 angular wall chunks, a curved open corridor, opposing cold/warm light.
- [x] Velvet Petals added in petals.mjs: seven large deforming surfaces with recomputed shader normals.
- [x] Nine worlds registered in visual.mjs; UI hints/counts and keys 1–9 match.
- [x] Auto scenes now follows [0,3,2,7,5,4,6,8,1], with 8–12-second minimum shots plus up to three seconds waiting
      for an onset; stronger onsets cut directly, other changes fade for .55 seconds.
      This is onset/energy-aware editing, NOT BPM or phrase detection.
- [x] Light shafts are available per world through optional raySource/rayStrength.
      sun-rays.mjs uses 64 jittered samples masked around the emitter to avoid repeated specular-highlight ghosts.
- [x] Tests, production build, all-world browser review, pause, reduced motion, mobile and production preview checked.
- [x] This handoff updated.

### Latest verification evidence
- npm test: 5/5 passing in tests/particle-motion.test.mjs.
  Covers frozen time, preserved emission history, 30/60 FPS determinism, audio-increased travel,
  finite/bounded long-running positions and inactive-gap clamping.
- Separate Node check: reduced-motion world snapshot remains unchanged and is restored after live simulation.
- npm run build: successful; 32 modules transformed.
- All nine worlds rendered and shaders compiled without console warnings/errors.
- Approximately 60 FPS sampled for all nine worlds with a 1280×720 desktop viewport and one active rendering tab.
  An earlier dual-tab measurement briefly returned 50 FPS; do not imply a universal performance guarantee.
- Final Stellar Drift, Fracture Field and Crystal Rift revisions also checked in the built production app, ~60 FPS.
- Pause: zero WebGL draw calls across 60 animation frames, after observing active rendering first.
- Reduced-motion browser emulation: media query true, Auto scenes false, no console errors.
- Mobile 390×844: document width and scroll width both 390; canvas client width 364; nine preset controls present.
- Auto scenes wrap verified from Obsidian Bloom to Amber Forest.
- Fullscreen/exit path exercised. Browser may use native fullscreen or the CSS fallback depending on host.
- Temporary draw hooks, media emulation and viewport overrides were cleared; test tab closed.
- Main dev tab left running Stellar Drift with manual scene selection (Auto scenes off).
- Microphone implementation was preserved. Physical microphone testing is still outstanding;
  previous synthetic audio tests are recorded in the baseline section.

### Fidelity limits / useful next refinements
- This is an original procedural interpretation, not the original APEXvj engine/assets.
- Reflection lighting currently uses Three.js RoomEnvironment; Mercury's floor mirrors are approximations,
  not a full planar reflection render or fluid simulation.
- Light shafts use screen-space samples, not full volumetric lighting.
- Exact reference color grading, surface patterns and shot choreography can still be refined from user feedback.
- Do not silently turn these refinements into a new rewrite or claim pixel-identical fidelity.

## Validation and continuity
- Read current files before assuming the checklist matches disk.
- Browser work uses the CUA browser tools; reuse a valid tab or reacquire if stale.
- Do not preserve tool session/tab IDs here: they expire.
- Test synthetic audio using fixtures only in a temporary local tab; reload to clean up.
- Use focused checks for particle history/aging/bounded positions and frozen-time behavior.
- Verify actual screenshots, shader console errors, and representative frame pacing; build alone cannot validate WebGL shaders.
- Target smooth desktop rendering around 60 FPS, but report only measurements actually taken.
- On read-only filesystem sessions, request the required tool escalation for edits/builds; do not bypass the sandbox.
- End with a concise Thai summary of actual changes, checks and material unfinished work.

## Latest follow-up — Full HD, VIE branding, Docker and GitHub Pages
- User requested clearer graphics for a 1080p TV, the name VIE VISUALIZER, and Docker support.
  They then supplied https://github.com/vichaos/music-visualizer for GitHub Pages hosting.
- index.html title/heading and npm package metadata now use VIE VISUALIZER / vie-visualizer.
- visual.mjs uses a HalfFloat HDR composer target with up to 4 MSAA samples, selecting a count
  supported by both RGBA16F color and DEPTH_COMPONENT24. Canvas-only AA previously did not
  apply to the offscreen scene. Composer owns/disposes both targets.
- Pixel density follows the active display up to DPR 2. app.mjs checks for DPR changes in the
  existing animation loop, including while paused. Browser emulation reproduced changed DPR
  without resize or resolution media-query events, so a query-only listener was insufficient.
- Bloom radius .35, threshold 1.0, per-world strength multiplied by .9; retains glow while
  reducing washout. Existing 20–30-second Auto timing and .55-second transitions preserved.
- Browser verification: all 15 worlds measured ~59.99–60.02 FPS at native 1920×1080/DPR 1
  in this environment, with the other rendering tab paused. Not a physical-TV performance claim.
- GPU instrumentation confirmed 4-sample HDR color/depth targets (previously no multisampled
  offscreen allocation). No shader warnings/errors. DPR 2→1 at unchanged CSS size resizes
  correctly while paused. Mobile width and scroll width both 390; all 15 presets present.
- Dockerfile: Node 24 Alpine build stage, official Nginx stable-alpine runtime, nonroot nginx
  user, port 8080, health check. nginx.conf uses /tmp for PID and all temp directories.
  compose.yaml binds 127.0.0.1:8080; docker compose up --build -d starts it.
- Lockfile tarballs now use registry.npmjs.org with versions/integrities unchanged, so Docker
  and GitHub Actions do not require the original registry. .npmrc is excluded from build/git.
- Clean Docker build succeeded; running container reported Healthy. Nginx config validated.
  HTTP root 200/no-cache; hashed JS/CSS 200 with gzip and immutable caching; missing assets,
  package.json and .env return 404. Browser loaded production UI, 15 presets and microphone API
  on secure localhost without errors. No physical microphone test was performed.
- npm test: 11/11. Production build: 38 modules. npm ci reports one existing high-severity
  dependency advisory; it has not been triaged or upgraded in this graphics/container work.
- .github/workflows/pages.yml tests/builds with --base=./ and deploys dist on main pushes or
  manual runs. Target Pages URL: https://vichaos.github.io/music-visualizer/.
  Verify the latest Actions run and live URL before reporting a successful deployment.
- README.md documents Docker, local development, Pages, TV fullscreen and microphone HTTPS.
- Local proof images are under artifacts/ (git/docker ignored): helix-1080p-before.jpg,
  helix-1080p-after.jpg and vie-visualizer-docker.jpg.

## Rabbit Hole reference expansion — completed implementation pass
Latest user request: inspect https://www.youtube.com/watch?v=krOU-SFRxS8 in detail and add its scenes.
Reference: “Rabbit Hole (beatless intro & stripped out edit) - Yokoo feat. seabourne. APEXVJ VIZ.”, 5:34.
Inspected sampled frames across 0:00–5:31, with denser 5/10-second comparisons around distinct motifs.
This is an iPhone recording of a screen: framing, blur and clipped highlights limit exact material/color inference.
Observations (example times, not exact boundaries):
- 0:00, 0:03, 0:10, 2:00: dense gold/green faceted terrain, sapphire gems, a large reflective rounded core.
- 0:20, 0:33, 0:43, 0:53, 3:20, 3:30: luminous tiled sheets/arrays and a tiled sphere; large foreground passes.
- 1:40, 1:45, 1:50: curling branching filaments with moving bright segments; dramatic near/far composition.
- 2:13, 2:23, 4:04, 4:14, 4:27: cyan/coral shard field, wire outlines and dense hexagonal columns rising as terrain.
- 2:47, 3:07: broad concentric rings surrounding a dark core; tilted views, cool halo, depth between layers.
- 4:37, 5:01, 5:31: crystal center, polygonal luminous frames, petal/satellite forms over a faceted environment.
- 5:11, 5:16, 5:21: honeycomb surfaces and raised cells in close-up.
Implemented Auric Garden, Luminous Lattice, Helix Bloom, Circuit Tide, Orbital Halo,
Prism Sanctuary as worlds 10–15, preserving the existing nine. Arrow-key cycling and Auto scenes
include all 15. This is a completed implementation pass; continue from user feedback, do not restart it.

### New scene implementation
- auric.mjs: 3,600 instanced gold faceted forms, 160 blue gems, three patterned reflective cores,
  GPU terrain waves and a moving camera.
- lattice.mjs: five deformed tiled sheets and four tiled spheres; traveling emissive sweeps.
- helix.mjs: 18 tapered curling tubes, independent 3D directions/curl planes, changing bends,
  moving bright segments, close foreground passes. Replaced the initial cylindrical basket arrangement.
- circuit.mjs: 2,816 hexagonal columns with glowing top outlines, shared height waves and 240 coral shards.
- halo.mjs: seven broad rings, luminous edges, a dark core and 32 satellites; independent ring motion.
  Reduced point light, bloom and shafts to retain the dark core and surface detail.
- sanctuary.mjs: faceted terrain, crystal core, three hexagonal gates and 12 five-petal forms.
  Includes directional shadows and darker terrain; reduced light intensity to avoid blown-out close-ups.
- visual.mjs registers all scenes and cleans up instance buffers and light shadow targets in dispose().
- app.mjs Auto order is [0,9,10,3,11,2,7,12,5,13,4,6,14,8,1]. Rapid arrow presses advance from
  transition.next when a transition is pending. UI count and keyboard hint updated in index.html.
- tests/reference-worlds.test.mjs checks actual Three scene objects, finite camera/object/instance
  transforms through time 3600, frozen-time determinism, finite geometry and stable resources.

### Verification of this expansion (2026-12-05)
- Fresh npm test after the final cleanup change: 11/11 pass.
- Fresh npm run build after the final cleanup change: pass, 38 modules transformed.
- All six new worlds visually inspected paused and moving, and shaders compiled without warnings/errors.
- Six worlds measured at approximately 59.97–60.03 FPS in one active rendering tab, 1280×900 viewport.
  Final Sanctuary lighting/shadows separately rechecked at ~60 FPS. These are local measurements,
  not a guarantee for every GPU, display resolution or fullscreen mode.
- Production preview rendered all six new worlds without warnings/errors before the final two-line
  resource cleanup change; final cleanup was browser-tested in dev and the final build passed.
- GPU fixture: rendering each new world at time 8 with quiet vs loud synthetic signals changed pixels.
  With calm=true, quiet/loud produced identical pixel hashes in all six worlds.
- Reduced-motion browser test: media query true, Auto scenes false; Helix's rendered central 64×64
  sample had one identical nonblack pixel hash across 60 frames.
- Pause: 15,000 observed drawElements calls across 120 active Sanctuary frames; zero across 60 paused frames.
- Keyboard wrap 15→1→15 verified. Five immediate ArrowRight events from world 1 reached world 6,
  confirming pending transitions do not lose presses.
- Auto scenes verified under a temporary accelerated browser clock: all 15 reached in configured order,
  then wrapped from Obsidian Bloom back to Amber Forest.
- Mobile 390×844: document width/scroll width both 390, canvas width 364, all 15 presets present.
- Read-only independent code review found no critical/important issue. Minor GPU cleanup gap fixed
  after checking Three r180 source. A temporary create/render-all/dispose fixture reduced tracked live
  buffers from 387 to 1 and tolerated repeated dispose(); the remaining buffer was not attributed.
  Do not claim a complete zero-allocation/leak audit; normal app creates one renderer per page.
- Temporary clock, draw hooks, media and viewport emulation were cleared; fixture renderer disposed.
  Main dev tab left running Helix Bloom, Auto scenes off. Temporary production browser tab closed.
- Physical microphone remains untested. Existing microphone input code was unchanged; new scene
  audio response was checked with synthetic band signals, not a real microphone.

### Remaining fidelity limits
- These six scenes are original procedural interpretations of the observed motifs, not copied APEXvj assets.
- Reference screen recording limits exact color/material assessment. No exact BPM/audio analysis was done.
- Future visual refinement can focus on material patterns, more varied shot choreography and Sanctuary
  terrain detail based on user feedback. Existing reflection and screen-space light-shaft limits still apply.

## Fullscreen performance follow-up — 2026-12-05
- User reported fullscreen stutter and asked whether to reduce to 720p.
- Reproduced the resolution bottleneck in Amber Forest: 1920×1080 CSS at DPR 2 previously
  allocated a 3840×2160 buffer and measured ~25.2 FPS. At the same CSS size with a 1920×1080
  buffer, ~60 FPS. Native 1280×720 CSS at DPR 2 previously used 2560×1440 and measured ~54 FPS.
  These are local browser samples, not measurements on the user's TV.
- `render-size.mjs` now caps total rendering pixels at 1920×1080 by default, with an optional
  1280×720 budget. Both preserve aspect ratio and use up to DPR 2 for smaller views. Non-16:9
  views use the same pixel area, not fixed dimensions. This supersedes unbounded DPR-2 rendering.
- `visual.mjs` sizes canvas and composer explicitly in pixels, with both pixel ratios fixed at 1.
  CSS still fills the stage; the camera uses CSS aspect. Unchanged buffer dimensions avoid reallocation.
  HDR, up to 4× MSAA, bloom, shafts, shadows and all scene geometry are retained.
- A 1080p/720p select beside Pause is available in fullscreen. It persists via the guarded
  `vie-visualizer-quality` localStorage key and redraws immediately even when paused.
  The existing animation-loop DPR check still handles display changes without resize events.
- New regression checks cover Retina/4K budgets, 720p, small views, portrait/ultrawide aspect and
  collapsed dimensions. A particle check also verifies buffer-scale uniforms and frozen emission history.
- Browser checks: 1920×1080 CSS/DPR 2 now uses exactly 1920×1080 at 1080p, 1280×720 at 720p.
  Amber Forest, Helix Bloom, Circuit Tide, Prism Sanctuary and Stellar Drift sampled ~60 FPS at
  1080p, no >25ms frames in the 120-frame samples. Amber Forest also sampled ~60 FPS at 720p.
  GPU hooks confirmed 4-sample HDR/depth targets at the chosen sizes; no GL or console errors.
- Pause produced zero drawElements calls across 60 RAF frames; changing quality kept Pause active.
  Reduced motion produced one identical nonblack center-pixel hash across 60 frames with Auto off.
  720p persisted after reload. Mobile 390×844 had width/scrollWidth 390 and 15 presets; controls fit.
  DPR 2→1 at unchanged CSS size resized the buffer while paused. Dev fullscreen entry/exit used
  the CSS fallback in IAB; native fullscreen was not independently verified.
- Production preview also rendered 1080p and 720p fullscreen buffers at DPR 2, ~60 FPS in
  Amber Forest, with no console warnings/errors. Temporary dev/production test tabs were closed.
- Temporary GPU hooks were removed by reload, and viewport/reduced-motion emulation was cleared.
  Proof screenshot: `artifacts/fullscreen-1080p-bounded.jpg` (ignored by Git).
- Physical microphone and TV remain untested. Do not claim universal 60 FPS.
- Code review identified particle sizes still tied to display DPR. Stellar Drift now receives the
  actual buffer/CSS ratio from the renderer, scaling point sizes after clamping so 720p does not
  inflate the apparent trail thickness. Other worlds ignore the optional fifth update argument.
- Final verification after that follow-up: 17/17 tests pass, production build passes (39 modules),
  final production Stellar Drift rendered in both quality modes without shader/console errors and
  sampled ~60 FPS at 1080p fullscreen. Follow-up review found no outstanding issue.

## Introduction / iTunes expansion — 2026-12-09
- User asked to inspect https://www.youtube.com/watch?v=iI00HcxDn4k and add missing motifs.
  Inspected “Introduction to new APEXvj”, Simo Santavirta, 50.36 s: approximately 45 frames
  throughout the timeline, including 7/7.25/7.5 and 47/47.25/47.5 s motion comparisons.
  Observations and scope are in `docs/references/apex-introduction.md`.
- While work continued, user also requested iTunes visuals from
  https://www.youtube.com/watch?v=AFTCr9CIZ0o (linked playlist not otherwise inspected).
  Inspected “Massive Attack - Paradise Circus (Gui Boratto Remix ) with iTunes visualizer HD”,
  MrTVed, 487.34 s: 36 timeline frames across 6–482 s and extra 200.25/200.5/201 s comparisons.
  See `docs/references/itunes-paradise-circus.md`. No BPM/audio synchronization measurement.
- Added five worlds, preserving all existing 15:
  - `vault.mjs` / Kaleido Vault: 84 instanced honeycomb rows, enclosing twisting/folding tunnel,
    inward camera travel, traveling amber/cyan light and radial breathing.
  - `reef.mjs` / Ion Reef: 4,640 silver facets, 540 flying jewels, angular enclosing walls,
    large pale core with thick dark seams, blue→magenta/gold palette and low skimming views.
  - `mirror.mjs` / Mirror Engine: four deep chrome/black mechanical gates with opening claw-like
    blades, broad near-camera plates, angular chamber and white/blue highlights.
  - `weave.mjs` / Neon Weave: 64 instanced woven tubes across 16 layers, independent traveling
    pink bands, cyan→ivory palette and movement along a symmetric corridor.
  - `sonic.mjs` / Sonic Orbit: 200 comet trails ×48 samples, matching tips, two dark flecked
    spheres, three independently orbiting white orbs with noisy halos, 900 background stars.
    Tails evaluate the shared analytic head path at older times; no stateful emission buffer.
    Both custom point shaders use the actual buffer/CSS scale. Space alternates dense/sparse.
- `bilateral.mjs`: inexpensive horizontal folding ShaderPass after rays and before bloom,
  enabled only for Mirror Engine via world.mirror. Covered by existing composer pass disposal.
- Root refined vault/reef/weave lighting after screenshot review to preserve color/detail,
  and reduced Sonic orb bloom while making orb geometry larger/rounder with subtle halo rings.
- All are original procedural interpretations, not the original APEXvj/Apple engines/assets.

### Verified before the subsequent Event Horizon request
- Fresh `npm test`: 22/22. `npm run build -- --base=./`: 45 modules, success. Diff check clean.
- All five scenes visually inspected at multiple times; built production app rendered all five
  and all 20 previews without shader or console warnings/errors.
- GPU pixel checks: quiet vs loud differ in all five; returning to time 8 restores identical
  pixels; calm=true ignores changing time and signal. Nonblack pixels and GL error 0 verified.
- In the isolated renderer fixture, all five sampled ~59.99–60.02 FPS at 1920×1080 CSS/DPR 2,
  actual buffer 1920×1080; all five ~60 FPS with actual 1280×720 buffer. 120-frame samples,
  after warmup, no >25 ms frames. This is local evidence, not a universal guarantee.
- Actual production Sonic Orbit fullscreen measured ~57–58 FPS at 1080p (4–6 >25 ms frames
  per 120-frame sample), and ~60 FPS at 720p (zero >25 ms). Keep this distinction in reports.
- App pause: zero draws across 60 RAF frames; active Sonic produced 1,620 draws across 60.
  Quality changes preserved Pause. Reduced motion disabled Auto and produced one identical,
  nonblack central 64×64 pixel hash across 60 frames.
- Arrow wrap 20→1→20 verified. Auto advanced Sonic Orbit→Crystal Rift under a temporary
  accelerated clock. Independent review confirms every index 0–19 once and holds 20–30 s;
  the existing +3 s onset wait and .55 s fade remain unchanged.
- Mobile 390×844: width/scrollWidth 390, canvas CSS width 364, 20 presets, quality controls fit.
- Temporary clocks/draw hooks cleared by reload, media/viewport overrides cleared, temporary
  fixture renderer disposed and test tabs closed. Physical mic and TV remain untested.
- Independent read-only review found no actionable issue. No new commit/push/deployment yet.

## Event Horizon — completed 2026-12-09
- User additionally requested an original, especially spectacular space/black hole/supernova
  world. This is a continuation, not a replacement for the five completed additions above.
- Design: `docs/references/event-horizon.md`. `eclipse.mjs` / createEclipse is world 21,
  integrated into presets, arrows, Auto, count and README; 30-second hold before onset wait.
- One HDR fullscreen shader/quad computes analytic disk-ray intersections, black-hole shadow,
  a photon ring, a secondary image of the far disk, procedural nebula/starfield, and a separate
  companion-star eruption with an expanding filament shell, irregular shockwave and ejecta.
  No raymarch or new texture/render-target resources. Geometry/material use existing disposal.
- Camera approaches/orbits at a low angle. Bass affects disk turbulence, mids gas brightness,
  treble star shimmer, impact local eruption brightness. Same-time/calm behavior is deterministic.
- Root refined contrast after screenshots: enlarged horizon, lower camera, reduced disk emission
  and bloom (.2), irregular gas clumps and radial ejecta. Angular noise is periodic; final review
  caught a noninteger multiplier in the lensed arc, fixed from 1.7 to 2 to remove the seam.
- Lensing and stellar evolution are artistic approximations, not scientific simulations.
- Final `npm test`: 23/23; `npm run build -- --base=./`: success, 46 modules; diff check clean.
- Inspected t8/16/24/40; actual shaders compile without errors. GPU quiet/loud pixels differ,
  time-8 restoration and calm ignoring time/audio both match exactly, GL errors zero.
- Initial ~30 FPS was traced to another dev tab reloading after source edits and rendering
  Luminous Lattice concurrently (`document.hidden=false`, Pause=false). Closing it restored
  ~60 FPS at 1080p without a performance code change. Beware HMR restarting paused test tabs.
- Final isolated fixture: ~60.01 FPS at 1920×1080 and ~60.02 at 1280×720, both under a
  1920×1080 CSS / DPR 2 viewport, 120 measured frames after warmup, zero >25 ms frames.
- Actual production app fullscreen Event Horizon sampled ~56.27 FPS at 1080p (8 >25 ms
  frames/120), ~60 FPS at 720p (zero >25 ms). Preserve the distinction from fixture timings;
  do not promise universal 60 FPS or physical-TV performance.
- Final built app: 21→1→21 arrow wrap, mobile 390px width without overflow and all 21 presets,
  reduced-motion Auto=false and one identical nonblack central pixel hash across 60 frames,
  no console/shader warnings/errors. Existing pause verification above still applies.
- Independent review found no outstanding issue after the angular seam fix. Temporary test tabs,
  GPU fixture, clocks and media/viewport emulation cleaned up. Physical microphone/TV untested.
- Final Auto order: [0,9,15,10,3,16,11,2,19,20,7,12,17,5,18,13,4,6,14,8,1].
  All 21 hold lengths remain 20–30 seconds; existing +3-second wait / .55-second fades retained.
- Implementation was completed against base d7733c6. On 2026-12-09 the user explicitly
  authorized committing and pushing this full 21-world expansion to GitHub, targeting main.
  Verify the matching Pages Actions run and live site before claiming deployment success.

## Automatic audio color themes — completed 2026-12-09
- User requested changing colors within every scene according to the sound, instead of a
  fixed palette. Implemented in `audio-theme.mjs`, `color-theme.mjs` and `visual.mjs`.
- Controller averages bass/mid/treble/level over 1.8 seconds, selects warm/cool/melodic/quiet/
  balanced palette families, and cycles three variants per family. First selection starts
  after .8 seconds of audible input. Subsequent selections hold 12 seconds, then wait for
  impact > .18, with a 16-second timeout. Color easing has a 2.8-second time constant.
  This follows spectral balance and level; it does not classify genre, mood or BPM.
- One HDR color-grading ShaderPass after bloom and before OutputPass rotates the existing
  color relationships relative to each scene accent. Preserves neutral black/gray/white and
  HDR peak values; existing geometry, lighting and reflective detail remain intact.
- Silent input holds the added theme. Same-time redraws do not advance it. Reduced motion
  and preset thumbnails bypass grading without touching the live palette history. Inactive
  deltas are clamped. New pass uses existing composer disposal, no additional render targets.
- Fresh verification: 29/29 tests pass (six theme tests); production build with relative
  base succeeds, 48 modules. Diff whitespace check passes. Independent read-only review
  found no actionable issue.
- GPU fixture: all 21 worlds produce different nonblack pixels under two audio-driven
  palettes at the same scene time; repeat-time pixels match; calm ignores time/audio in all
  21; GL errors zero. Actual shader check preserves black, 64-gray and white exactly while
  rotating red to cyan. Visually compared Neon Weave palettes and inspected Event Horizon.
- Isolated Full HD fixture sampled ~60 FPS for Amber Forest, Stellar Drift, Neon Weave and
  Event Horizon (120 measured frames each, none >25 ms). Actual built Neon Weave fullscreen
  sampled ~59.97 FPS at a 1920x1080 buffer, none >25 ms. Local measurements only.
- Built app Pause produced zero drawElements calls across 60 RAF frames after active draws
  were observed; 720p resize preserved Pause. Reduced motion gave one identical nonblack
  center-pixel hash across 60 frames with Auto off. No shader/console warnings or errors.
- Temporary fixture renderer disposed and test tabs closed; temporary GPU hooks, media and
  viewport overrides cleared. Main localhost:8000 tab left running Neon Weave, Auto off,
  1080p. Physical microphone and TV remain untested.
- On 2026-12-09 the user authorized committing and pushing this color-theme change to main.
  Verify the matching Pages Actions run and live assets before reporting deployment success.
