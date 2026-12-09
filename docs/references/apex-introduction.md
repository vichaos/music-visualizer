# Introduction to new APEXvj — visual observations

Inspected on 2026-12-09: https://www.youtube.com/watch?v=iI00HcxDn4k
“Introduction to new APEXvj”, Simo Santavirta, duration 50.36 seconds.
Inspected rendered video frames in YouTube throughout the timeline, with denser
comparisons at 7/7.25/7.5 and 47/47.25/47.5 seconds. These observations concern
visible forms and movement; no BPM or audio synchronization measurements were made.

The introduction includes a party montage, then a visualizer shown inside a TV
frame. The TV bezel, captions and logo are presentation framing, not scene assets.

## Distinct motifs and gaps in the existing 15 worlds

- **5–12 s:** dense hexagonal cells form nested, symmetric portals. Cyan/amber
  becomes violet/gold. The camera moves strongly inward and outward; folds open
  into a diamond then return to a hexagonal opening. At 7/7.25/7.5 s the middle
  opening and foreground tile walls change substantially. Light shafts extend
  outward from bright inner areas. Circuit Tide has hexagonal terrain, but lacks
  this surrounding tunnel and repeated portal symmetry.
- **13–22 s:** silver/blue, then magenta/gold reflective faceted terrain covered
  by many floating irregular jewels. An enlarged pale-blue luminous core has
  thick dark seams across its surface. At 16/17/18 s it approaches the camera;
  at 19/20/22 s the view tilts and skims through large foreground jewels and a
  densely fractured floor. Auric Garden has related terrain, but the luminous
  core, dense flying strata and close skimming composition are missing.
- **24–29 s:** magenta fragments hang in deep fog with broad angular walls,
  near/far layers and thin horizontal light streaks. Related to the jewel world.
- **30–36 s:** strongly bilateral chrome/black forms in a foggy angular chamber.
  Crown/hand/claw-like shapes extend around a central aperture; large smooth
  plates pass close to camera and pointed pieces open and close. White highlights
  change to cold blue. The symmetry creates mask-like forms. Existing Obsidian
  Bloom is an isolated radial sculpture, not this large mirrored chamber.
- **39–44.5 s:** low flight over densely packed blue-black shards with angular
  reflective walls and light catching raised fragments. Related to the terrain
  and fragment motifs above, rather than a separate unrelated preset.
- **45–49 s:** layered cyan and pink metallic tubes form a symmetrical woven
  corridor. Loops open/flatten, sweep past camera and recede into many nested
  layers. Bright pink segments travel along tubes. 47/47.25/47.5 s show the arcs
  moving independently of the bright traveling segments. Last frames shift
  toward ivory/warm pink. Helix Bloom has free curling stems; it does not have
  this layered woven symmetry and tunnel choreography.

## Implementation scope

Add four original procedural worlds: Kaleido Vault, Ion Reef, Mirror Engine,
Neon Weave. Retain the existing 15. Use instancing/shared geometry, time-based
deterministic poses and bounded animation. Add a simple conditional bilateral
mirror postprocess for worlds that request it; keep existing worlds unaffected.
Integrate the additions into presets, arrow navigation and the 20–30 second Auto sequence.
The user's subsequent iTunes reference adds Sonic Orbit too, for 20 worlds total;
see `itunes-paradise-circus.md` for that separate reference.
Keep 720p/1080p budgets, audio lifecycle, Pause and reduced motion. Verify shaders,
screenshots, audio response and representative fullscreen frame pacing.

This is an interpretation of the observed motifs, not original APEXvj assets or
a promise of pixel-identical output. The four worlds are implemented and were
visually inspected at multiple times in the real browser. Shader compilation,
audio-driven pixels, frozen-time restore and reduced motion passed. See AGENTS.md
for dated performance measurements and verification limits.
