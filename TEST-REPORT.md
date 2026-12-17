# Verification · Avicii Memorial Museum 2.2.5

## 2.2.5 default sound and mute preference

The normal and compatibility routes share one volume controller. The default UI displays Sound on, but loading either page does not create a Web Audio context, request a song, or start ambient sound. A click or touch on Enter Museum starts the existing synthesized ambience. Explicitly playing a preview fades the ambience; closing that preview restores ambience when Sound on is selected. The master Sound switch remains in effect while choosing or restarting tracks and is stored locally only. Leaving the museum stops the ambience without forgetting the volume setting.

The Playwright sound checks cover desktop, touch emulation and the compatibility route with actual browser Web Audio state observed and a silent WAV fixture for the remote preview. They verify no media request without a play action, preservation of mute, and restoration of the preference across page loads. The headless browser test does not measure loudspeaker output or native iOS hardware behaviour.

## 2.2.4 dedication quotations, layout and scroll

The modal and the static fallback page use the same seven quotations and displayed attributions, in the supplied reference image's exact order. This is a transcription of the supplied reference, not an independent verification of the attributions. Neither personal paragraph from 2.2.3 remains in the displayed dedication. The song-title dialog retains its former appearance.

From the production mount, the browser test opens the blue room, aims at the real plaque and reads it via mouse or touch. It checks all seven quotations and attributions in order, the near-black and centered treatment, loaded mark, continuing playback, and motion suppression. The last quotation and footer are reached via desktop keyboard scrolling and phone-emulated touch scrolling. Closing restores focus and reopening starts at the top. A short landscape view still scrolls inside the dialog. The test also follows the compatibility page link to the standalone note and back. Physical phone hardware was not used.

## 2.2.2 central approach and bypass

- Levels moved 0.50 m in the scene toward the gallery entrance while keeping its central axis. The inner side stands moved out by 0.42 m each and now turn 18°; the outer stands give the chevron a more open back diagonal, with a 29° turn. Collisions use the widest visible footprint of each plinth. The central gold ripple and corresponding floor wash keep their alignment with the relocated exhibit.
- Using equal full plinth footprints and the same 0.24 m player radius in the two layouts, a guaranteed fixed lateral route on **each side** of Levels is about 0.018 m wide before and 0.417 m after. This is the remaining range of player-center positions after collision padding, not the full physical aisle width, and not a claim that the pedestal can be passed directly on the center line.
- Real keyboard controls and touch-emulated directional controls were used from the main hall approach to approach until collision, strafe to each side, and walk past the plinths. All five revised Collection poses were then checked against the actual 3D play targets. The automated geometry test also verifies that the closed back door still prevents crossing and that there is still room near the outer walls.

## 2.2.1 five featured cues and song-title panels

- Low-quality Chromium desktop and phone emulation at the production mount `/AVICII-MEMORIAL/`, with a controlled WAV playback fixture. All five cue selections are checked against their designated palettes in separate real click/tap starts. All five cues are drawn with eight moving columns on Low; higher presets use at most twelve. The Levels columns use the existing gallery fixture colour and run alongside the original one-shot gold sweep.
- House lighting dims on confirmed playback and recovers on pause and outside the hall; aiming alone does not start a show. Reduced Motion holds the beams still. Playback via Collection outside the hall does not light that room around the visitor.
- After five previews, the actual titles are displayed in first-play order. The in-world board opens the full text list, and the original dedication below the sculpture still opens and closes without stopping playback.
- The effects use locally rendered soft cylinders and floor light pools, not true volumetric scattering or beat analysis. No physical iPhone, Safari, or hardware-GPU benchmark was conducted for this release.

## 2.1 listening and dedication interactions

Added 2026-12-17 UTC. From the production entry point at `/AVICII-MEMORIAL/`, the focused Playwright suite starts controlled WAV previews with real click/tap input. It verifies that a failed or delayed preview leaves no marks, that the room opens with an empty history, and that `Levels` triggers the ordered golden sweep on Low only after playing from its stand. It also checks no duplicate records on pause/resume and collection replay, in-session persistence across reload, data-dependent stars, and the stationary wash under the reduced-motion preference. Unit tests additionally cover storage failures, deduplicating alternate catalog entries with the same audio URL, and malformed storage.

The plaque checks cover aiming, pointer/touch activation, focus on the heading or its labelled dialog on touch, keyboard/tap dismissal, motion suppression, continued track selection, and a static compatibility reading page.

The effects are decorative and do not change collisions, gallery navigation, the sliding wall, or the source of any Apple Music previews. The browser tests use Chromium on Linux and touch emulation, not physical iOS devices. The older performance snapshot below is for the v2.0 renderer; it does not establish v2.1 phone battery use, VRAM usage, or sustained FPS.

## Original 2.0 validation

**2026-12-17 UTC.** Compared with upstream `bbd2ccdf3e787abda0fedd7b614570dbf4d42f67`. An unmodified download was kept outside the working tree before any edits. No repository write or live deployment was performed.

## What was exercised

- **Build:** Linux, Node 24.24.0. Clean install, seven automated checks and a static production build. A local HTTP server mounted the production directory at `/AVICII-MEMORIAL/`, not just `/`. The existing Pages workflow is retained and rebuilds from `site/` with Node 22. This is a local deployment-path check, not a claim that GitHub Actions ran.
- **Content:** original catalogue hash, 25 exhibits (10 + 10 walls, 5 stands), 50 track entries and 47 distinct preview URLs. Original cover and high-detail sculpture files retained. Both binary mesh index buffers validated.
- **Desktop:** entered from the public home screen; keyboard motion, pointer lock, Collection, ray targeting for all 25 displays, no music just from aiming, centre click, pause, next, stop, settings, wall switch, opening animation and high-resolution mesh. Automated navigation uses the same exhibit poses as Collection, and explicitly sets up the switch and cabinet approaches. Geometry tests separately move through the gap, check the closing interlock and prevent collisions with wall, plinths and cabinet.
- **Touch:** Chromium mobile emulation, 390×844 portrait and 844×390 landscape. Two concurrent touch IDs on the left pad and right side moved the camera forward and changed yaw. Resizing, Collection, tapping to play, pausing, skipping, opening the door by touch and loading the low-detail sculpture were exercised. An additional Auto-mode smoke run also rendered a 768×1024 tablet viewport.
- **Audio:** all 50 player selections were exercised in Chromium with a local silent WAV fixture substituted at the original URLs. Each selection had to fire a playing event and match its track title and URL. Separately, all 47 unique original Apple preview endpoints responded HTTP 200 from this network; FFmpeg decoded approximately the first second of each AAC preview to PCM without an error. No recordings are in the ZIP. This does not establish end-to-end Apple playback on any specific phone, in mainland China, or after URLs expire.
- **Recovery:** WebGL loss and restore were induced through WEBGL_lose_context, then navigation and further rendering exercised. With WebGL creation deliberately disabled, the error notice led to the old lightweight Canvas gallery via the compatibility link. An expected WebGL-creation message is logged during this negative test.
- **Distribution:** the full and incremental packages use repository-relative paths without a wrapper folder. Applying Update over the unchanged original reproduces the full package. Neither archive contains node_modules, .git, development logs or locally cached media.

## Frame time and memory

Cloud Linux, headless Chromium 143 (SwiftShader CPU software rendering), Playwright 1.62.1. Samples below are **not** real mobile or desktop GPU benchmarks. Low was selected manually to keep profiles reproducible; desktop and mobile use separate renderer and viewport settings. Each frame sample spans 20 requestAnimationFrame intervals at x=0, z=27 in the corridor, after entry, movement and player interaction. This is a short diagnostic, not a sustained benchmark. Counts vary with asynchronous loading and system contention.

| Simulated profile | Buffer | Mean fps | Draws / triangles | Renderer textures | JS heap entry → corridor |
| --- | --- | ---: | --- | ---: | --- |
| Desktop 600×384, Low | 491×314 | 8.3 | 100 / 17,294 | 60 | 6.12 → 6.55 MiB |
| Touch 390×844, Low | 319×692 | 20.6 | 92 / 17,258 | 29 | 6.27 → 6.40 MiB |

These corridor measurements were collected during development before the final cabinet-glass and context-disposal adjustments. Desktop ran through all 25 collection stops first, while the phone run visited Levels. Different workloads and CPU sharing make them unsuitable for ranking desktop versus mobile.

Heap readings are snapshots of V8 usedSize (Chrome DevTools Runtime.getHeapUsage), not total browser RAM, peak memory or GPU VRAM. The mobile Auto smoke run started at Medium and dropped to Low when software rendering was slow. The final High cabinet check used the original 57,062-vertex mesh, not the distant approximation.

**Unverified:** hardware-accelerated Windows/macOS, real iPhone/iPad or Android devices, Safari memory pressure, thermal throttling over long sessions, and production deployment. The desired 60 fps desktop and 30–60 fps mobile have not been certified. To repeat on target devices, load the project with `?stats`, leave Graphics on Auto, walk from the foyer to the gallery and through the wall, then repeat with Low. Record frame cadence after loading, portrait/landscape changes, memory under repeated entry/exit and audio accessibility on the actual network.
