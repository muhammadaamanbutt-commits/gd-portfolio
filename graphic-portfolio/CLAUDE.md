# CLAUDE.md - Aaman Butt portfolio (graphic-portfolio/)

Read this first, then `.kilo/plans/mobile-touch-3d-hallway-plan.md` (the active plan; hidden `.kilo/plans/` folder at workspace root `e:\Lahza SH\Graphic design portfolio`). This file lives at `graphic-portfolio/CLAUDE.md`, NOT at the workspace root (a root-level read returns ENOENT).

## Stack
Vite 8, React 19, Three.js r187 (WebGL2 only), GSAP + ScrollTrigger, oxlint. Run `npm run lint && npm run build` with cwd `graphic-portfolio` after every phase. Git branch: `version2`. Nothing from this plan is committed yet.

## Hard rules
- Desktop must stay pixel-for-pixel identical. Every new path is gated on the device profile (`isTouch` / `qTier`).
- Palette: #12060a, #5c0e16, #c81e2c, #ff6a3d, #f3e2b8. Warm ash/parchment walls, muted stone floor. User rejected cold graphite and a dark-red hallway.
- Typography: Anton / Space Grotesk. Text >= 0.7rem, touch targets >= 2.75rem.
- Keep the original root HTML portfolio untouched. Reduced motion always forces 2D. No new dependencies.
- Wrap localStorage/sessionStorage access in try/catch.
- Workspace writes and deletes need user approval; if denied, record what was not applied.

## Key files
- src/components/hallwayProfile.js (Phase 1 + touch-detect patches): getHallwayProfile, canRunHallway, setUserHallwayMode, reportHallwayFallback, subscribeHallwayProfile, HALLWAY_FLAGS {touchTablet:true, touchPhoneLandscape:true, touchPhonePortrait:true}. URL overrides ?hallway=3d|2d, ?hallway-tier=high|medium|low, ?hallway-touch=1|0 (force touch detection), ?hallway-debug (logs profile to console, sets window.__hallwayProfile). detectTouch() order: override, (hover:none)+(pointer:coarse), mobile user agent, iframe narrower than 1100px (device-preview tools), then maxTouchPoints>0 without a fine hover pointer. Device class uses the smallest of screen and viewport short sides (<600 = phone), locked per page load.
- src/components/HallwayExperience.jsx (Phases 1, 3): profile gating, high tier preloads, touch tiers load on approach, ModeToggle, HallwayShell(touch) with class hallway-preview--touch. The 2D section carries data-hallway-reason={profile.reason} (inspect in DevTools to see why 3D is off).
- src/hallway-mode.css (Phase 1): toggle styles.
- src/components/HallwayScene.jsx (Phases 2, 3, 5): per-tier anisotropy 4/2/1, pixel ratio cap 1.5/1.25/1, point light only high, no spots on low, MeshBasicMaterial posters on low; touch: context-loss -> 3 s -> onFallback('context-lost'), no pointer hover listeners, invisible 3.7x5.4 hit meshes, proximity highlight, touch copy; portrait FOV (62 deg horizontal target, vertical 72..82), driftScale up to 2x, pullback up to 3x when aspect < 0.8, scrub 0.85/0.5/0.4; `window.__hallwayDebug()` with ?hallway-debug. Phase 5: low tier loads `/assets/m/N.webp` and falls back to the PNG then to a solid colour; frame governor created for medium/low only (step 1 pixelRatio 1 + resize(), step 2 enhancements.setLite(), step 3 onFallback('slow-device')).
- src/components/hallwayGovernor.js (Phase 5): createFrameGovernor({onStep}); p75 every 2 s, warm-up 10 frames, ignores gaps >= 250 ms, acts only above 45 ms, gives up after 6 s, never steps up.
- src/components/hallwayEnhancements.js (Phases 2, 5): tier/touch options, TOUCH_HINTS, low drops halos/washes/dust, medium 60 motes, setLite() hides halos/washes/motes.
- src/hallway-scene.css (Phases 3, 4 appended): `.hallway-preview--touch` 320svh (landscape phones max(300svh,1500px)); PHASE 4 block for landscape min-height, safe areas, compact landscape HUD, `@media (hover: none)` hover resets.
- ProjectGallery.jsx owns drawer state; ProjectDetailDrawer.jsx is independent of hallway state.

## Shell quirks / patterns
- Windows shell: inline node -e with quoted code fails. Write a .cjs patch script with create_file (write_file only edits EXISTING files), run it, delete it.
- Patch pattern: every anchor must match exactly once, write only if all match; chain `node patch.cjs && npm run lint && npm run build`. NEVER re-run a patch that is already applied: it fails with 'matched 0 times'. Verify with search_file or `git diff` before assuming anything.
- `findstr` through run_command is unreliable here; use search_file.
- Paths: tools are workspace-relative from `e:\Lahza SH\Graphic design portfolio`, so app files are under `graphic-portfolio/`. run_command cwd `graphic-portfolio`.
- Tool results sometimes arrive out of order or are dropped. Verify, do not assume.
- Browser tools (MCP SuperAssistant): browser_open_tab / browser_interact_tab work on http://localhost:5173/. They can read the DOM (exists/attr/text) but cannot take screenshots or see inside iframes of the user's device-preview tool.

## Baseline
- Posters 1/2/3.png: 3.1/3.5/2.8 MB, 1086x1448, ~8 MB GPU each. `sharp` is NOT installed and network is off, so /assets/m/*.webp must be exported by the user (user said they will do it later). `public/assets/m/` does NOT exist yet, so the low tier currently falls back to the full PNGs.
- public/assets also holds 1.1.png, 2.1.png, 3.1.png (1.8/2.0/2.7 MB). Not referenced by HallwayScene. Possible smaller sources for the WebP export; ask the user before using or deleting them.
- Build (2026-12-18): HallwayScene 29.75 kB (11.47 kB gzip), Three vendor 544.56 kB (134.82 kB gzip), CSS 50.12 kB. Lint 0 warnings/errors. Only build warning is the large Three chunk.
- No screenshot tool: desktop screenshots and renderer.info baseline need the user.

## Rollback
Plan section 9: flags in hallwayProfile.js to false (touchPhonePortrait first), or ?hallway=2d.

## HANDOFF SUMMARY (update after every phase and when tokens run low)
- Status (2026-12-18): Phases 0-5 DONE in code. Touch-detect patch and iframe-touch patch APPLIED, both scripts deleted. touchPhonePortrait is true (user approved early Phase 6 enable); Phase 6 re-tuning still TODO. Lint and build pass. NOT committed, NOT visually tested.
- Browser checks done this session (user's desktop Chrome, localhost:5173): normal tab renders the 3D hallway (.hallway-preview present, no .hallway-2d). Tab opened with ?hallway-touch=1&hallway-tier=low renders the touch path: .hallway-preview--touch, canvas present, data-webgl=ready, hint 'SWIPE UP TO EXPLORE', toggle 'View as list'. So the gating and the touch scene work. NOT verified: that the user's device-preview frames (422x852, 502x1040, 430x932, 796x1180, shown as 2D lists in their screenshot) now render 3D after the iframe patch. That hypothesis (frames are iframes inheriting the host fine pointer, so every touch check failed and they landed on narrow-desktop) is unconfirmed.
- IF A FRAME STILL SHOWS 2D: read `data-hallway-reason` on the `.hallway-2d` section, or use ?hallway-debug and read `window.__hallwayProfile`. Reasons: reduced-motion (OS setting), no-webgl2, save-data (network throttling or Data Saver), user-2d (localStorage 'hallway-mode' = '2d'; click 'View in 3D' or clear it), forced-2d (sessionStorage 'hallway-forced-2d' set by the governor), narrow-desktop (not detected as touch; add ?hallway-touch=1). The iframe rule only applies when the frame is an iframe narrower than 1100px; if the preview tool resizes the top-level window instead, rely on ?hallway-touch=1.
- BLOCKED on the user: (a) reload the preview frames and report what they show (or the data-hallway-reason value); (b) export public/assets/m/1.webp, 2.webp, 3.webp (longest side <= 1024, quality ~80, same aspect); (c) desktop baseline screenshots at 1920x1080 plus renderer.info, and `window.__hallwayDebug()` output at 390x844; (d) commits per phase.
- Unverified: Raycaster hits visible:false hit meshes (fallback: opacity 0.001 + depthWrite:false); low-tier poster brightness (0xf0ece6); tap vs swipe; portrait framing targets; portrait HUD at 320px; governor under 6x CPU throttle; governor resize() after setPixelRatio; desktop unchanged (verify with screenshots).
- Next: confirm 3D appears in the device frames; then Phase 6 tuning (FOV/drift/pullback/section length, low-tier antialias and pixel ratio); Phase 7 QA matrix (plan section 7); Phase 8 = remove or document __hallwayDebug and __hallwayProfile, update the original responsive plan note that says 3D is desktop-only, final lint/build, ask about commits.
- Do not deploy until the QA above is done.