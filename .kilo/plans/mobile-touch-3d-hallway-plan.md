# Plan: 3D Hallway on Touch Devices (Tablets, Landscape Phones, Portrait Phones)
## Aaman Butt portfolio (`graphic-portfolio/`)

**Status:** PLAN ONLY. No code has been written for this feature yet.
**Written:** 2026-12-18. **Depends on:** the finished responsive overhaul (`.kilo/plans/1797579630333-responsive-design-plan.md`, all phases done).
**Stack:** Vite 8, React 19, Three.js r187 (WebGL2 only), GSAP ScrollTrigger, `oxlint`.

---

## 0. How to use this document
1. Read `CLAUDE.md` first (rules, shell quirks, patch-script pattern), then this file.
2. Execute the phases in section 5 in order. Do not skip Phase 0.
3. After every phase: run `npm run lint && npm run build` (`run_command`, `cwd: graphic-portfolio`), then update the Handoff summary in `CLAUDE.md` (what is done, what is next).
4. The work ships in **two stages**, each behind its own flag so it can be rolled back alone:
   - **Stage 1 (lower risk):** 3D on tablets (any orientation) and on phones that LOAD in landscape.
   - **Stage 2 (higher risk):** 3D on phones in portrait too, i.e. on all capable touch devices.
5. The desktop experience must stay pixel-for-pixel identical. Every new code path is gated on the new device profile; the desktop profile equals today's behaviour.

---

## 1. Goals and non-goals

**Goals**
- Visitors on capable phones and tablets get the same 3D hallway as desktop: scroll to walk the corridor, tap a framed poster to open its project.
- Phones stay smooth (target 55+ fps on mid-range Android, 60 fps on recent iPhones) and never overheat or crash the tab.
- Anyone who cannot or does not want 3D (weak device, data saver, reduced motion, screen-reader user, personal choice) keeps getting the existing 2D exhibition.

**Non-goals**
- No change to the desktop look, the 3D scene content, or the project drawer.
- No gyroscope or device-orientation camera control.
- No new dependencies (no KTX2 or Draco loaders in this plan; optional later).

---

## 2. Ground truth (what the code does today)

| Area | Fact | File |
|---|---|---|
| Gating | `DESKTOP_QUERY = '(min-width: 54rem) and (hover: hover) and (pointer: fine)'`, plus `!prefers-reduced-motion`. Everything else gets `.hallway-2d`. | `src/components/HallwayExperience.jsx` |
| Preload | On capable desktops the scene chunk is imported at module evaluation (no mount waterfall). Wasteful on mobile data. | same |
| Suspense shell | Same-geometry shell with non-interactive pill spans, so no layout shift while loading. | same |
| Renderer | `antialias: true`, pixel ratio `min(dpr, 1.5)` (1 on `hardwareConcurrency <= 4` or `deviceMemory <= 4`), ACES tone mapping, no shadows, `powerPreference: 'default'`. | `src/components/HallwayScene.jsx` |
| Lighting | Hemisphere + directional + 1 point light + 3 spot lights, all on `MeshStandardMaterial`. Spots and point light are the most expensive fragment cost. | `HallwayScene.jsx` |
| Camera | `PerspectiveCamera(58)` with `updateCameraFOV()` (widens to 72 deg below aspect 1.35, tightens above 2.1); drift/look constants `POSTER_DRIFT 0.7`, `POSTER_LOOK 1.1`; `focusPoster()` pullback clamped 1x to 2x. | `HallwayScene.jsx` |
| Scroll | `ScrollTrigger` timeline, `scrub: 0.85` (true when reduced motion), section `280svh` (`240svh` at <=42rem, `250svh` on short laptops). | `HallwayScene.jsx`, `hallway-scene.css` |
| Pointer | `pointermove`/`pointerleave` listeners drive hover (raycast, scale, ember glow, spot intensity). `click` raycasts posters and calls `onProjectSelect(id, rect, image)` (flying-poster drawer transition), or `focusPoster` if no handler. | `HallwayScene.jsx` |
| Canvas | `touch-action: pan-y` already set, so vertical swipes scroll the page natively. | `hallway-scene.css` |
| Enhancements | `isFinePointer: true` is hard-coded when calling `addHallwayEnhancements`. Dust motes (110 points), ceiling downlight halos and sconce washes (additive, large overdraw), parallax, nav-pill sync, hint text (`HINTS`: 'PRESS ESC TO RETURN', 'SELECT THE FRAMED WORK' ...). | `src/components/hallwayEnhancements.js` |
| Textures | Signature canvas 1200x900, label atlas 1024x512, plaque atlas 768x768, plaster 256x256 (DataTexture), poster PNGs `/assets/1.png`, `2.png`, `3.png` (sizes unknown, check in Phase 0). | `HallwayScene.jsx` |
| Focus exit | Escape key and scrolling exit focus; a 'Return to hallway' button shows while focused. | `HallwayScene.jsx` |
| Stage CSS | `.hallway-preview__stage` is `position: sticky; height: 100svh; min-height: 24rem` (24rem = 384px, TALLER than a 375px landscape phone, so the stage would overflow the viewport). | `src/hallway-scene.css` |
| Context loss | No `webglcontextlost` / `webglcontextrestored` handling (mobile browsers drop contexts when backgrounded). | `HallwayScene.jsx` |
| WebGL version | Three r187 needs WebGL2. `new WebGLRenderer` is already in a try/catch that falls back to static. | `HallwayScene.jsx` |

**Key consequence:** a tap on a poster already opens the project drawer (via `onProjectSelect`). Touch does not need a new interaction; it needs (a) a reliable hit target, (b) a visual cue that posters are tappable (there is no hover), and (c) removal of desktop-only assumptions (Escape key, parallax, hover listeners).

---

## 3. Product decisions (recommended defaults; change before coding if you disagree)

| # | Decision | Default |
|---|---|---|
| D1 | How to classify a device | By the SHORT side of `screen` (`Math.min(screen.width, screen.height)` in CSS px): `< 600` = phone, `>= 600` = tablet. Not by viewport width, so rotating or split-screen never flips the class. |
| D2 | What counts as touch | Primary pointer is coarse and cannot hover: `(hover: none) and (pointer: coarse)`. Laptops with a touchscreen report a fine primary pointer and keep the desktop path. |
| D3 | Mode lock | For touch devices the 2D/3D decision is made ONCE per page load and does NOT change on rotation (switching changes page height from about 300px to 280svh and would jolt the scroll position). Desktop windows keep today's live resize behaviour. |
| D4 | Stage 1 phone rule | Phones qualify only if they LOAD in landscape. Loaded in portrait they stay 2D until Stage 2. |
| D5 | Reduced motion | Still forces 2D everywhere (unchanged). |
| D6 | User override | A small 'View as list' / 'View in 3D' toggle, persisted in `localStorage` (wrapped in try/catch). Also helps screen-reader users and anyone on a slow device. |
| D7 | Dev/QA override | URL params: `?hallway=3d` forces 3D, `?hallway=2d` forces 2D, `?hallway-tier=low|medium|high` forces a quality tier. Documented in code, harmless in production. |
| D8 | Safety net | A runtime frame-time governor steps quality down, then falls back to 2D, because `deviceMemory`/`hardwareConcurrency` are unreliable (iOS reports no memory; many cheap Androids report 8 cores with weak GPUs). |

---

## 4. Target architecture

### 4.1 New module: `src/components/hallwayProfile.js`
Single source of truth, no React in it. Exports:
- `HALLWAY_FLAGS = { touchTablet: true, touchPhoneLandscape: true, touchPhonePortrait: false }` (Stage 2 flips the last one to `true`).
- `getHallwayProfile()` returns `{ enabled, deviceClass: 'desktop'|'tablet'|'phone', tier: 'high'|'medium'|'low', touch: boolean, reason: string }`. `reason` is for debugging ('reduced-motion', 'save-data', 'no-webgl2', 'user-2d', 'override', 'phone-portrait-flag-off', ...).
- `subscribeHallwayProfile(callback)` for live desktop media-query changes (touch profile is locked per D3).
- `setUserHallwayMode('3d'|'2d'|null)` persists the choice.
- `reportHallwayFallback(reason)` stores 'forced-2d' in `sessionStorage` so a device that failed the governor is not retried this session.

Signals, evaluated in this order (first match wins):
1. `prefers-reduced-motion` -> 2D.
2. URL override (`?hallway=`) -> as requested.
3. User choice in `localStorage` -> as stored.
4. `sessionStorage` forced-2d flag -> 2D.
5. WebGL2 probe (cached: create a canvas, `getContext('webgl2')`) fails -> 2D.
6. Touch only: `navigator.connection?.saveData === true`, or `effectiveType` in `slow-2g|2g|3g` -> 2D. Also `prefers-reduced-data: reduce` when supported.
7. Desktop rule (unchanged): `(min-width: 54rem) and (hover: hover) and (pointer: fine)` -> `high`.
8. Touch rule: device class per D1; tablet -> `medium` if `HALLWAY_FLAGS.touchTablet`; phone -> `low` if (landscape at load and `touchPhoneLandscape`) or (portrait at load and `touchPhonePortrait`).
9. Otherwise 2D.

### 4.2 Quality tiers

| Setting | high (desktop, = today) | medium (tablet) | low (phone) |
|---|---|---|---|
| Pixel ratio cap | 1.5 (1 if low-power, as today) | 1.25 | 1.0 (test 1.25 on dpr >= 3 devices) |
| `antialias` | true | true | true (A/B test false in Phase 7) |
| Dynamic lights | hemisphere + directional + point + 3 spots | hemisphere + directional + 3 spots (drop point light) | hemisphere + directional only (no spots, no point) |
| Poster image material | Standard | Standard | Basic with colour multiplier tuned to match spot-lit brightness |
| Wall / floor / ceiling material | Standard | Standard | Lambert or Standard with 2 lights (decide by measurement) |
| Dust motes | 110 | 60 | 0 (or 30 if budget allows) |
| Additive halos and sconce washes | on | on | off (keep lamp geometry and dots) |
| Parallax | fine pointer only | off | off |
| Hover glow / scale | pointer hover | proximity highlight (see 5, Phase 2) | proximity highlight |
| Texture anisotropy | 4 | 2 | 1 |
| Generated canvas textures | as today | as today | signature 1024x768; others unchanged |
| Poster textures | original PNG | original PNG | mobile WebP, longest side <= 1024 px (Phase 5) |
| `scrub` | 0.85 | 0.5 | 0.4 (tune; momentum scrolling already smooths) |
| Chunk loading | preload at module eval | load on approach | load on approach |
| Frame governor | off | on | on |

**Rule:** the number and type of lights, and material classes, are fixed at scene build time. Changing them at runtime recompiles shaders (visible hitch). The tier is therefore an input to scene construction (`key={tier}` remounts the scene if the tier ever changes); only cheap switches (`visible`, pixel ratio, `scrub`) are changed at runtime by the governor.

### 4.3 Data flow
`HallwayExperience.jsx` -> `getHallwayProfile()` -> renders 2D, or `<HallwayScene profile={profile} .../>` (lazy). `HallwayScene` passes `touch`/`tier` into `addHallwayEnhancements` (replacing the hard-coded `isFinePointer: true`) and into its own input, lighting and camera code. The governor calls an `onFallback(reason)` prop; `HallwayExperience` then sets forced-2d and re-renders `.hallway-2d`.

---

## 5. Phases

### Phase 0: Preparation and baseline (no code changes to the product)
**Read first:** `src/components/ProjectGallery.jsx` (or wherever `HallwayExperience` is used) and how it uses `onSceneReady` (`focusProject`, `resetFocus`), `ProjectDetailDrawer.jsx` (does the flying-poster transition depend on hallway state, and does the drawer lock body scroll?), `App.jsx`, `Header.jsx` (any `matchMedia` assumptions about the hallway), `ProjectCard.jsx` (2D touch hint pattern to reuse).
**Tasks**
1. Record sizes of `public/assets/1.png`, `2.png`, `3.png` and other assets the 3D scene loads. Note decoded GPU size (width x height x 4 x 1.33 mipmaps).
2. Capture desktop baseline: screenshots of the hallway at scroll progress 0, 0.25, 0.45, 0.75, 1.0 at 1920x1080, and `renderer.info` (draw calls, triangles, textures) via a temporary console log. Save findings in this plan under 'Baseline'.
3. Confirm Three.js version in `package.json` and that nothing relies on WebGL1.
4. Confirm whether the project is under git; if yes, plan one commit per phase.
**Acceptance:** baseline numbers and screenshots recorded; the 'read first' list reviewed and any surprises noted.

### Phase 1: Device profile and gating (Stage 1 flags on)
**Files:** new `src/components/hallwayProfile.js`; edit `src/components/HallwayExperience.jsx`.
**Tasks**
1. Implement `hallwayProfile.js` exactly as in 4.1 (all `localStorage`/`sessionStorage` access in try/catch; `matchMedia` guarded for SSR-style safety like the current `getSupportsImmersive`).
2. Refactor `HallwayExperience.jsx`: replace `DESKTOP_QUERY`/`getSupportsImmersive` with the profile; keep the desktop module-eval preload only for the `high` tier.
3. Touch tiers: do NOT preload. Mount a reserved-height shell and import the scene when the section is within about 1.5 viewports of the screen (`IntersectionObserver` with `rootMargin: '150% 0px'`). The shell must reserve the same height the 3D section will have (see Phase 4) to avoid layout shift. Make shell pills visibly non-interactive or `aria-hidden` (they already are).
4. Add the 'View as list' / 'View in 3D' toggle (D6): a button at least `2.75rem` high, visible in both modes, labelled for screen readers. In 2D mode it offers 'View in 3D' only when the device could run 3D.
5. Keep the 2D markup exactly as is.
**Acceptance**
- Desktop (fine pointer, >= 54rem): identical behaviour and preload as today.
- Chrome device mode: iPad Air (touch) loads the 3D scene; iPhone loaded in landscape loads 3D; iPhone loaded in portrait shows 2D; `?hallway=2d` and `?hallway=3d` work; reduced motion forces 2D; the toggle persists across reloads.
- Rotating a touch device does not swap modes (D3).
- `npm run lint && npm run build` pass.

### Phase 2: Scene plumbing, tiers and touch input
**Files:** `src/components/HallwayScene.jsx`, `src/components/hallwayEnhancements.js`.
**Tasks**
1. Accept a `profile` prop. Read `touch` and `tier` once at the top of the effect (effect deps stay `[]`; remount through `key` on the parent if the tier changes).
2. Renderer: apply the per-tier pixel-ratio cap; keep today's low-power rule for `high`. Add `webglcontextlost` (call `preventDefault()`, show the static fallback state) and `webglcontextrestored` (rebuild or reload the scene, or fall back to 2D via `onFallback`). Remove both listeners on cleanup.
3. Lighting by tier (table in 4.2): skip creating spots and the point light on `low`, drop the point light on `medium`. For `low`, switch poster image material to `MeshBasicMaterial` with a colour multiplier, and walls/floor/ceiling to the chosen cheaper material; tune brightness against the desktop screenshots from Phase 0 (accept small differences, list them).
4. Enhancements: add a `tier` option. On `low`/`medium` reduce or skip dust motes, skip additive halos and washes per 4.2. Replace the hard-coded `isFinePointer: true` with `!profile.touch`. Parallax must be off on touch. Update `HINTS` with a touch variant: 'SWIPE UP TO EXPLORE', 'KEEP GOING', 'TAP THE FRAMED WORK', 'TAP RETURN TO LEAVE', 'END OF THE HALL · BACK TO START'.
5. Input: on touch, do not register `pointermove`/`pointerleave` and do not run the per-frame hover raycast. Keep `click` (taps fire it; a scroll gesture does not). Consider a `pointerup` tap detector (movement < 8 px, duration < 350 ms) only if click proves unreliable on some device.
6. Proximity highlight (replaces hover on touch): when the camera is 'near' a poster (reuse the existing near-detection logic from `syncNav`: distance to `poster.z + 5` below 4.5) and no poster is focused, call the hover routine for that poster (scale 1.025, ember emissive); clear it when no poster is near. Refactor `setHover` to also accept a poster index.
7. Bigger tap targets: add an invisible hit mesh per poster covering the frame plus label with margin (about 3.7 x 5.4 world units) and add it to `posterMeshes`. Spike first: confirm Three's raycaster still hits a mesh whose material is invisible (use `visible: false` on the material or `colorWrite: false`/`depthWrite: false` and verify). Map hits to the same `projectId`/`posterIndex` userData.
8. Heading text on touch: 'Swipe to move through the gallery. Tap a framed work to take a closer look.' (desktop text unchanged). Update the canvas `aria-label` the same way.
9. Escape key stays registered (harmless); the visible 'Return to hallway' button is the touch exit (check size and placement in Phase 4). Scrolling already exits focus.
**Acceptance**
- Desktop unchanged (compare screenshots against Phase 0 baseline; `renderer.info` counts equal).
- Touch emulation: no hover listeners attached; tapping a poster, its label, or just outside the frame edge opens the project; a swipe over a poster scrolls and never opens it; the nearest poster shows the highlight; hints use touch wording.
- Lint and build pass.

### Phase 3: Camera framing and scroll feel for narrow and touch screens
**Files:** `src/components/HallwayScene.jsx`.
**Problem:** the current FOV clamp tops out at 72 deg vertical. At phone-portrait aspect (about 0.46) that is only about 37 deg horizontal, so the corridor feels like a keyhole and posters on the side walls are barely visible.
**Tasks**
1. New FOV rule for aspect < 1.0 on touch tiers: pick a target horizontal FOV of about 62 deg, derive vertical FOV as `2 * atan(tan(hFov / 2) / aspect)`, and clamp vertical FOV to about 80 deg (test up to 90 deg; stretching grows at the edges). At 390x844 this gives about 44 deg horizontal at an 82 deg cap, which is the trade-off to tune visually. Keep the existing rule for desktop and for aspect >= 1.0.
2. Portrait drift: scale `POSTER_DRIFT` (0.7) and `POSTER_LOOK` (1.1) up for narrow aspects, roughly 2x at aspect <= 0.6, so the camera moves toward and yaws at the poster being approached. Interpolate by aspect; keep desktop values exactly.
3. `focusPoster()` pullback: the 2x clamp may not fit the poster at aspect 0.46. Allow up to about 3x when aspect < 0.8, still clamping camera x inside the hall walls; verify no wall clipping.
4. Acceptance measurement: add a temporary dev log (behind `?hallway-debug`) that prints `getPosterScreenRect()` at five scroll progress values. Targets: when 'near', the poster projects to at least 55 percent of canvas width in portrait and never exceeds the canvas edges; in focus mode the whole poster is inside the canvas with margin.
5. ScrollTrigger on touch: scrub 0.5 (medium) / 0.4 (low); evaluate `ScrollTrigger.normalizeScroll(true)` ONLY if iOS shows jitter (it changes scroll behaviour globally, so keep it off by default). Keep the debounced `ScrollTrigger.refresh()` from the overhaul. Never resize the renderer on address-bar collapse (the stage uses `svh`, so the canvas size is stable; confirm `ResizeObserver` does not fire during a scroll).
6. Section scroll length on touch: define it so the whole hallway takes a comfortable number of swipes. Start at `320svh` for portrait phones and tablets, and use a minimum pixel length for landscape phones (for example `max(300svh, 1500px)`), because `280svh` of a 375px viewport is only about 1050px of scrolling for 65 world units. Tune in QA.
**Acceptance:** at 390x844, 360x800, 430x932, 820x1180, 1180x820 and 844x390 the poster targets above are met; no wall or floor clipping; flick-scrolling feels controlled (no teleporting past all three posters in one flick).

### Phase 4: CSS and HUD for touch and landscape
**Files:** `src/hallway-scene.css` (and the shell markup in `HallwayExperience.jsx`).
**Tasks**
1. Landscape-phone fix: `.hallway-preview__stage { min-height: 24rem }` exceeds a 375px viewport. Override for `(max-height: 35.999rem)`: `min-height: 0` (or `18rem`) so the stage never overflows.
2. Safe areas: HUD insets currently use only `var(--gutter)`. Add `env(safe-area-inset-left/right)` (and keep top/bottom) so notches and the iOS home indicator never cover pills or the reset button.
3. Compact landscape HUD (`(max-height: 35.999rem)` and touch): hide the heading paragraph and keep the eyebrow, shrink the progress bar offset, put the project pills in a single row, hide the hint text. Pills stay at least `2.75rem` tall (touch target rule).
4. Portrait phone HUD: reuse and verify the existing `max-width: 42rem` rules (heading as column, progress at `6.2rem`, back-to-start at `7.5rem`); make sure the pills plus the reset button (two rows at 320px) do not cover more than about 25 percent of the stage; the reset button must be at least `2.75rem` and visible whenever a poster is focused.
5. Touch-specific `:hover` hygiene: wrap hover-only pill styles in `@media (hover: hover)` where a stuck hover state after a tap would look wrong.
6. Shell and section heights: the Suspense/approach shell and the real section must use the same height rule (Phase 3, step 6) to avoid layout shift. Verify with a CLS check in DevTools.
7. Keep text at or above `0.7rem` and targets at or above `2.75rem` (project rules).
**Acceptance:** 320x568, 390x844, 430x932, 667x375, 844x390, 768x1024, 1024x768: no overflow, no overlapping HUD, nothing hidden behind notches, pills tappable.

### Phase 5: Runtime governor and lighter assets
**Files:** `src/components/HallwayScene.jsx`, assets in `public/assets/`, small helper if useful (`src/components/hallwayGovernor.js`).
**Tasks**
1. Frame governor for `medium` and `low`: sample `requestAnimationFrame` deltas while the section is in view (ignore hidden-tab gaps and the first 10 frames). Every 2 seconds compute the 75th-percentile frame time.
   - Treat about 33 ms as normal on devices that throttle to 30 fps (iOS Low Power Mode); only react when p75 exceeds about 45 ms (below roughly 22 fps).
   - Step 1: drop pixel ratio to 1 (`setPixelRatio` + `setSize`, no rebuild). Step 2: hide dust and halo groups (`visible = false`) and set `scrub` lower. Step 3 (still bad after 6 s): call `onFallback('slow-device')` so the page shows 2D, and record it in `sessionStorage`.
   - Never step quality back up in the same session (prevents flapping).
2. Mobile poster textures: produce downscaled WebP versions (longest side <= 1024 px, quality about 80) next to the originals, for example `/assets/m/1.webp`. Choose the path by tier in the `TextureLoader` call; keep the existing error fallback (solid colour) working for both. Confirm the poster aspect ratio is unchanged (3.2 x 4.5 frame).
3. Texture memory: anisotropy cap per tier; on `low` use the 1024x768 signature canvas; dispose everything in cleanup (already tracked via `trackTex`/`trackMat`/`trackGeo`; add any new objects to those lists).
4. Optional (skip unless measurements demand it): `precision: 'mediump'` on `low` (test for banding on the fog gradient), 30 fps render cap.
**Acceptance:** on a CPU-throttled emulation (6x) the governor steps down and finally falls back to 2D without errors; the 2D fallback keeps all project buttons working; no memory growth across 10 mount/unmount cycles.

### Phase 6 (Stage 2): Enable portrait phones
**Tasks**
1. Set `HALLWAY_FLAGS.touchPhonePortrait = true` in `hallwayProfile.js`.
2. Re-tune portrait values from Phase 3 (FOV cap, drift, pullback, section length) on real phones; re-check the HUD from Phase 4.
3. Decide between antialias on/off for `low` using real-device fps and visual quality, and between pixel ratio 1.0 and 1.25.
**Acceptance:** all acceptance criteria of Phases 2 to 5 hold in portrait on at least one low-end Android, one mid-range Android and one iPhone.

### Phase 7: QA, profiling and accessibility pass
See section 7. Record findings in a 'QA findings' list at the end of this file and fix before release.

### Phase 8: Wrap-up
1. Re-run `npm run lint && npm run build`; confirm the only warning is the existing large Three.js chunk.
2. Update `CLAUDE.md` (status, new gating rule, new files, flags and how to roll back).
3. Update the original responsive plan notes: the statement that the 3D scene is desktop-only is no longer true.
4. Remove temporary debug logs (`?hallway-debug`) or keep them clearly documented.

---

## 6. Performance budget

| Metric | Target |
|---|---|
| Sustained frame rate while scrolling | 55+ fps mid-range Android, 60 fps iPhone 12 and newer, iPad |
| Frame time p75 | < 20 ms (governor acts above 45 ms) |
| First 3D frame after the section nears the viewport | < 2.5 s on fast 4G |
| Extra data on touch devices | Three vendor chunk (about 134 kB gzip) + scene chunk (about 10 kB gzip) + three posters, all loaded only on approach |
| GPU/JS memory | Stay well below tab-kill thresholds: textures under about 40 MB decoded on `low`, no growth after repeated mount/unmount |
| Layout shift from the shell | CLS contribution about 0 |
| Draw calls | No higher than desktop (use `renderer.info`); `low` should be clearly lower in lights and overdraw |

---

## 7. QA plan

**Tools:** Chrome DevTools device mode with CPU throttling (4x and 6x) and Fast 3G; real devices via Chrome remote debugging (Android) and Safari Web Inspector (iOS); `renderer.info`; the Performance panel (FPS, long tasks); Lighthouse mobile run (the hallway must not hurt LCP/TBT because it loads on approach).

**Device and viewport matrix**

| Device or viewport | Orientation | Expected |
|---|---|---|
| 320x568 small phone | portrait | Stage 1: 2D. Stage 2: 3D `low`, HUD fits, pills at least 2.75rem |
| 390x844 / 430x932 phone | portrait | Stage 2: 3D, poster fills at least 55 percent of width when near |
| 667x375 / 844x390 phone | landscape | 3D, compact HUD, stage does not overflow, safe areas respected |
| 768x1024 / 820x1180 tablet | portrait | 3D `medium`, portrait framing correct |
| 1024x768 / 1180x820 tablet | landscape | 3D `medium` |
| iPad split view (narrow) | either | No crash, no mode swap (D3) |
| Desktop 1366x768, 1920x1080, 3440x1440, 1080x1920 | n/a | Unchanged from the completed overhaul |
| Touch laptop (fine primary pointer) | n/a | Desktop path, unchanged |

**Scenarios to run on each relevant device**
1. Load, scroll the whole hallway slowly and with fast flicks; watch fps and for any jump.
2. Tap each poster, its label and just outside its frame: opens the right project; flying-poster transition lands correctly; close returns to the same scroll position.
3. Swipe starting on a poster: scrolls, does not open.
4. Rotate mid-scroll: no mode swap, no crash, canvas resizes, camera framing stays valid.
5. Background the tab for 60 s and return (context loss and restore handled).
6. Address-bar collapse/expand while scrolling: no resize flicker, no ScrollTrigger drift.
7. Pull-to-refresh and overscroll at both ends of the section.
8. Data saver on, `prefers-reduced-motion` on, 3G throttle, offline texture failure (colour fallback): all behave.
9. 6x CPU throttle: governor steps down and finally shows 2D; toggle 'View in 3D' can retry (and respects the session fallback flag).
10. Open and close the project drawer 10 times: memory stable.
11. Screen reader (VoiceOver/TalkBack): pills and the 'View as list' toggle are reachable and labelled; the 3D canvas is not a focus trap; the list view is fully usable.
12. Visual parity: compare `low`/`medium` screenshots with desktop at the Phase 0 scroll positions; list accepted differences.

---

## 8. Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Weak phones stutter or overheat | Medium | High | Tiered quality, lights removed on `low`, governor with 2D fallback, user toggle, Save-Data check |
| Page height jumps when mode swaps | Medium | Medium | Mode lock per page load (D3), matching shell height |
| Portrait framing feels distorted (high vertical FOV) | Medium | Medium | Tune FOV cap and drift with measured poster-width targets; fall back to a lower cap |
| Taps miss small label or frame | Medium | Medium | Larger invisible hit meshes, proximity highlight, HTML pills as an alternative |
| Invisible hit meshes are not raycast | Low | Medium | Spike in Phase 2; alternative: slightly transparent (opacity 0.001) mesh with `depthWrite: false` |
| WebGL context lost on mobile | Medium | High | `webglcontextlost`/`restored` handlers, fallback to 2D |
| Shader recompile hitch when changing lights at runtime | Low | Medium | Lights fixed at build time; governor only changes cheap switches |
| `deviceMemory`/`hardwareConcurrency` mislead | High | Low | Treated only as hints; governor is the real guard |
| iOS scroll quirks with sticky + ScrollTrigger | Medium | Medium | `svh` stage, stable canvas size, only add `normalizeScroll` if proven necessary |
| Extra data on mobile | Medium | Medium | Load on approach, mobile WebP posters, Save-Data check |
| Regression of the desktop look | Low | High | Desktop profile is the old path; compare screenshots and `renderer.info` after every phase |

---

## 9. Rollback
- Stage 2 only: set `HALLWAY_FLAGS.touchPhonePortrait = false`.
- Stage 1 and 2: set `touchTablet` and `touchPhoneLandscape` to `false`; every touch device returns to the 2D exhibition. Desktop is untouched because it never depended on these flags.
- If a phase misbehaves, revert that phase's commit (one commit per phase if the project uses git) or restore the previous file versions noted in `CLAUDE.md`.
- Emergency per-user escape hatch: the 'View as list' toggle and `?hallway=2d`.

---

## 10. Open questions (answer before or during Phase 0)
1. Are phone and tablet visitors a large share of traffic (analytics)? It decides how much Stage 2 effort is worth.
2. Is a real low-end Android (3 to 4 GB RAM) available for testing? Without it the governor thresholds stay unverified.
3. Are the poster PNG sources available at higher quality for WebP re-export, or should the current PNGs be downscaled?
4. Do you want the 'View as list' toggle visible to everyone, or only on touch devices?
5. Is losing the desktop-style hover glow on touch acceptable, given the proximity highlight replaces it?

---

## 11. Handoff checklist for the implementing model
- [ ] Read `CLAUDE.md` and this plan fully.
- [ ] Phase 0 baseline recorded in this file.
- [ ] Phase 1: profile module and gating done, lint and build pass, `CLAUDE.md` updated.
- [ ] Phase 2: tiers, touch input, hit meshes, context-loss handling done.
- [ ] Phase 3: camera framing and scroll feel tuned, targets met.
- [ ] Phase 4: CSS and HUD verified at all listed sizes.
- [ ] Phase 5: governor and lighter assets done.
- [ ] Phase 6: portrait phones enabled and tuned.
- [ ] Phase 7: QA matrix run on real devices, findings fixed.
- [ ] Phase 8: docs and `CLAUDE.md` updated, debug code cleaned up.

### Baseline (fill in during Phase 0)
(not recorded yet)

### QA findings (fill in during Phase 7)
(not recorded yet)
