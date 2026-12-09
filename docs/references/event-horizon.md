# Event Horizon — original cosmic scene

Requested by the user on 2026-12-09: invent an especially spectacular scene
combining space, a black hole and a supernova. This is an additional world,
retaining the five additions from the APEXvj and iTunes reference requests.

## Composition

- Dominant black-hole silhouette and fine photon ring, a broad luminous
  accretion disk with layered golden/white hot matter and darker red outer bands.
- Bent light and the far side of the disk rise above/below the black hole.
- Depth comes from camera travel, stars, faint colored nebulae and near/far scale.
- A companion star erupts into an expanding supernova shell and shockwave;
  energy and filaments respond to bass, mid and treble without erasing detail.
- A progression between gathering energy, eruption and fading debris, rather
  than constant full-screen white flashes. Reduced motion stays fully frozen.

Use procedural geometry/shaders with bounded GPU work. Lensing and explosion
are artistic approximations, not a scientific relativity or stellar simulation.
Keep the existing 1080p/720p quality budgets and test both modes with actual
rendered frames, not just a successful build. Integrate all 21 worlds into Auto,
presets and arrow navigation; keep hold durations within 20–30 seconds.

Implemented in `eclipse.mjs` and inspected at t8/16/24/40. Uses one analytic
fullscreen shader, not raymarching. Black-hole contrast, gaseous disk clumps,
radial ejecta and irregular shell details were refined from actual screenshots.
Final tests pass (23 total); production shaders, reduced motion, audio response,
mobile layout and both render budgets checked. See AGENTS.md for measured FPS
and its limits, including the distinction between isolated and full-app results.
