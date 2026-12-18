# Responsive Design Implementation Plan
## Aaman Butt — Graphic Design Portfolio (`graphic-portfolio/`)

**Stack:** Vite 8 + React 19 + Three.js (`0.187`) + GSAP ScrollTrigger (`3.15`) + `oxlint`  
**Goal:** Deliver seamless, accessible responsiveness across every viewport (`320px`–`3840px+`), orientation, and input method while preserving the existing visual identity (`#12060a`, `#5c0e16`, `#c81e2c`, `#ff6a3d`, `#f3e2b8`; `Anton` + `Space Grotesk`), 3D hallway, and comparison interactions.

---

## 1. Ground-Truth Codebase Audit

### Current Strengths
- **Viewport & safe-area setup (`index.html`):** Uses `width=device-width, initial-scale=1.0, viewport-fit=cover`.
- **3D vs. 2D capability split (`src/components/HallwayExperience.jsx`):** Lazily loads `HallwayScene.jsx` only when `(min-width: 54rem) and (hover: hover) and (pointer: fine)` and `!prefers-reduced-motion`; all mobile, tablet, touch-only, narrow-window, and reduced-motion users receive the lightweight `.hallway-2d` exhibition.
- **Fluid foundations (`src/styles.css`):** Uses `100svh` fallback, `clamp()` gutters, `overflow-wrap: anywhere` on `body`, and `min-inline-size: 0` grid/flex protection.
- **Full-screen project detail view (`ProjectDetailDrawer.jsx`):** Uses `100svh`, flying poster transition (with reduced-motion skip), and variant switcher.

### Verified Responsive & Architectural Gaps
1. **`--header-height` is stuck at `0px` (`src/styles.css`):**  
   `:root` defines `--header-height: 0px`, and no JS updates it. Because `.site-header` is in-flow on `< 54rem` / short screens and `position: sticky` on desktop, `main { padding-block-start: calc(var(--hero-height) - var(--header-height)); }`, `scroll-padding-block-start`, and `.hero-bg .portrait-stage` offsets rely on magic pixel guesses instead of the real header height (which also changes when the mobile nav opens).
2. **Leftover Vite starter CSS in `src/index.css`:**  
   `src/index.css` imports `./styles.css` and still contains default Vite template rules (including a conflicting `.hero` selector, `.counter`, `#center`, `#next-steps`, `#spacer`, `.ticks`), alongside unused `src/App.css`.
3. **Inconsistent breakpoints across stylesheets:**  
   `project-drawer.css` uses `48rem` (`768px`) to switch the full-screen project modal to 1 column while the rest of the app switches at `54rem` (`864px`) / `53.999rem`. At `768px–863px`, the modal stays 2-column and feels cramped.
4. **Fixed hero internal scroll & portrait crowding (`src/styles.css`):**  
   - At `320px–375px` portrait (`< 23.5rem`), `.hero` (`position: fixed; block-size: 100svh; overflow-y: auto`) combines `padding-block-start: clamp(18rem, 70vw, 28rem)` with a tall `607 / 1331` portrait stage, causing hero copy/bottom-row to overflow `568px–667px` screens and trap touch scrolling inside a fixed layer.
   - At `864px–1080px` (`54rem–67.5rem`), `.hero-sub` (`max-inline-size: min(48ch, 48%)`) and `.hero-bottom-row` sit tight against `.portrait-stage`.
5. **3D hallway viewport adaptation (`src/components/HallwayScene.jsx` & `src/hallway-scene.css`):**  
   *(Note: `HallwayScene.jsx` only mounts at `>= 54rem` with fine pointer, so mobile CSS/JS inside `HallwayScene.jsx` is dead code. Responsive work here must target real desktop/window variations from `864px` split-screen up to `3840px` ultrawide and portrait desktop monitors `1080x1920`.)*
   - Fixed `fov = 58` causes horizontal clipping on narrow/split-screen or portrait desktop monitors (`aspect < 1.35`) and tunnel stretching on ultrawides (`aspect > 2.1`).
   - `focusPoster()` uses fixed camera offset (`insideX = ±1.05`, `z = poster.z + 3.2`), which clips left/right poster edges on narrow desktop windows.
   - `.hallway-preview__heading` lacks `flex-wrap: wrap`, and `.hallway-progress` is hardcoded at `inset: 5.15rem`, causing text collision when the heading wraps on `864px–1100px` windows.
   - On `1366x768` / `1280x720` laptops (`~620px–700px` usable viewport height), `.hallway-back-to-start` (`bottom: clamp(5.8rem, 13vh, 8.5rem)`) crowds `.hallway-preview__controls`.
6. **Touch comparison slider drag interception (`ComparisonSlider.jsx` & `src/styles.css`):**  
   `.comparison-slider` and `.comparison-handle` lack `touch-action: none` (and `.comparison-wrapper` lacks `touch-action: pan-y`), causing horizontal drags on touchscreens to trigger `pointercancel` or vertical scrolling. Touch users also lack a subtle visual tap cue for comparing variants.
7. **Duplicated/dead rules & focus-trap gap (`src/project-drawer.css` & `ProjectDetailDrawer.jsx`):**  
   - `project-drawer.css` contains unused side-drawer `.project-drawer` rules and three stacked `.project-detail-screen__close` definitions overriding each other with `!important`.
   - `.project-detail-screen__close` is portaled to `document.body`, which sits outside `#project-detail-panel` and is skipped by the modal's Tab focus trap.
   - At `320px`, `.project-detail-screen__topline` needs right padding so title metadata cannot slide behind the fixed `×` button.
8. **Typography floors, email wrapping & 44px WCAG touch targets:**  
   - `.hallway-preview__hint` drops to `.65rem` (`10.4px`) and `.58rem` (`9.28px`).
   - `.hallway-2d__contact` has `min-height: 2.4rem` (`38.4px < 44px`) and does not match full-width button alignment below `23rem`.
   - `.footer-email` uses `overflow-wrap: anywhere`, breaking `muhammadaamanbutt@gmail.com` mid-character on `320px–375px` phones.

---

## 2. Unified Breakpoint & Capability System

All stylesheets will standardize on **four width tiers** plus **height and capability queries** (no stray `48rem` or `37.499rem` mismatches):

| Tier | Query | Target Devices / Context |
|---|---|---|
| **Compact Phone** | `@media (max-width: 23rem)` (`<= 368px`) | `320px`–`368px` narrow phones (stacked 2D buttons, compact padding/type) |
| **Mobile** | `@media (max-width: 42rem)` (`<= 672px`) | Portrait phones (`375px`–`672px`), stacked footer/2D spacing |
| **Below Desktop** | `@media (max-width: 53.999rem)` (`< 864px`) | Hamburger nav, centered mobile hero portrait, single-column project detail screen, 1-column 2D exhibition |
| **Desktop** | `@media (min-width: 54rem)` (`>= 864px`) | Sticky header, 2-column project panels, 2-column detail screen, 3D hallway threshold (with `hover: hover` + `pointer: fine`) |
| **Compact Desktop** | `@media (min-width: 54rem) and (max-width: 72rem)` (`864px–1152px`) | Split-screen desktop & small laptops |
| **Wide Desktop** | `@media (min-width: 90rem)` (`>= 1440px`) | QHD / 4K pacing and max-width comfort |

**Height & Capability Queries (kept purposeful):**
- **Short Laptops:** `@media (max-height: 48rem)` (`<= 768px`, e.g., `1366x768`, `1280x720`)
- **Landscape Phones / Ultra-short:** `@media (max-height: 35.999rem)` (`< 576px` height — transitions `.hero` out of `position: fixed`)
- **Touch / Coarse Pointer:** `@media (hover: none), (pointer: coarse), (pointer: none)`
- **Fine Pointer Desktop:** `@media (hover: hover) and (pointer: fine)`
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)`

> **Why `53.999rem` vs `54rem`:** Keeping `53.999rem` exclusively as the non-overlapping `max-width` complement to `min-width: 54rem` prevents double-matching at exact `864px` (where `max-width: 54rem` and `min-width: 54rem` would both apply). Eliminate all `48rem` breakpoints.

---

## 3. Implementation Plan

### Phase 1: CSS Hygiene, Header-Height Sync & Breakpoint Standardization
**Files:** `graphic-portfolio/src/index.css`, `graphic-portfolio/src/App.css`, `graphic-portfolio/src/components/Header.jsx`, `graphic-portfolio/src/styles.css`, `graphic-portfolio/src/project-drawer.css`, `graphic-portfolio/src/hallway-scene.css`

1. **Remove Vite starter CSS pollution (`src/index.css`, `src/App.css`):**
   - Strip all template rules (`.counter`, `.hero`, `#center`, `#next-steps`, `#docs`, `#spacer`, `.ticks`) from `src/index.css` so only `@import './styles.css';`, font smoothing, `body { margin: 0; }`, and `#root { min-height: 100svh; }` remain. Delete unused `src/App.css`.
2. **Measure real `--header-height` dynamically (`Header.jsx`):**
   - Attach a `ResizeObserver` to `.site-header` in `Header.jsx` that writes `--header-height: ${Math.round(height)}px` to `document.documentElement.style`.
   - Update `styles.css` `html { scroll-padding-block-start: calc(var(--header-height) + 1rem + env(safe-area-inset-top, 0px)); }`.
3. **Standardize `48rem` -> `53.999rem` / `54rem`:**
   - Update all `@media (max-width: 48rem)` rules in `src/project-drawer.css` to `@media (max-width: 53.999rem)` so tablets (`768px–863px`) match the rest of the site's single-column mobile/tablet layout.
4. **Prevent accidental horizontal overflow globally (`src/styles.css`):**
   - Add `overflow-x: clip;` on `.gallery` and `.poster-panel` so tilted `.poster-frame` corner brackets (`inset: -.25rem`) never induce horizontal scrollbars at `320px`.

---

### Phase 2: Hero & Navigation Responsiveness
**Files:** `graphic-portfolio/src/styles.css`

1. **Eliminate internal scrolling inside fixed `.hero` on compact phones (`< 42rem` / `< 23rem`):**
   - Under `@media (max-width: 53.999rem)`, when viewport height is tight (`max-height: 46rem`) or width `<= 23rem`, switch `.hero` to `position: relative; block-size: auto; min-block-size: calc(var(--hero-height) - var(--header-height)); overflow: hidden;` and set `main { padding-block-start: 0; }`—matching the existing `@media (max-height: 35.999rem)` pattern so mobile users never get stuck scrolling inside a fixed viewport layer.
   - Tune `< 23rem` (`320px–368px`) hero scale:
     ```css
     @media (max-width: 23rem) {
       .hero-bg .portrait-stage {
         inline-size: clamp(13rem, 62vw, 15.5rem);
       }
       .hero-content {
         padding-block-start: clamp(13.5rem, 62vw, 17rem);
       }
       .hero-headline {
         font-size: clamp(2.75rem, 15vw, 3.75rem);
       }
       .hero-sub {
         font-size: 0.9375rem;
       }
       .hero-cta {
         inline-size: 100%;
       }
     }
     ```
2. **Improve mid-desktop hero balance (`54rem`–`68rem`):**
   - Adjust `.hero-sub` (`max-inline-size: min(46ch, 50%)`) and `.hero-bg .portrait-stage` (`max-inline-size: 42%`) between `54rem` and `68rem` so copy, centered badge, and portrait maintain clean breathing room.
3. **Landscape & split-screen mobile (`max-height: 35.999rem`):**
   - Ensure `.hero-bottom-row` and `.signature` scale cleanly without clipping, and `.nav.is-open .nav-links` gets `max-block-size: calc(100svh - var(--header-height)); overflow-y: auto;` so an open mobile menu in landscape remains scrollable.

---

### Phase 3: 3D Hallway Scene Desktop Responsiveness (`>= 54rem`)
**Files:** `graphic-portfolio/src/components/HallwayScene.jsx`, `graphic-portfolio/src/hallway-scene.css`, `graphic-portfolio/src/components/HallwayExperience.jsx`

*(Applies exclusively to capable desktop/pointer viewports `>= 54rem` where `HallwayScene` mounts.)*

1. **Aspect-aware Camera FOV & Framing (`HallwayScene.jsx`):**
   - Replace fixed `PerspectiveCamera(58, 1, ...)` with `updateCameraFOV()` invoked on mount and inside `ResizeObserver`:
     - Standard `16:9` / `16:10` (`1.35 <= aspect <= 2.1`): `58°` (preserve exact baseline framing).
     - Narrow / split-screen / portrait desktop (`aspect < 1.35`): smoothly widen vertical FOV up to `72°` (`clamp(58 + (1.35 - aspect) * 20, 58, 72)`) so horizontal FOV doesn't collapse and clip walls/posters.
     - Ultrawide (`aspect > 2.1`): gently tighten vertical FOV to `52°–54°` to prevent tunnel stretching.
2. **Aspect-aware `focusPoster()` distance (`HallwayScene.jsx`):**
   - Compute horizontal camera pullback inside `focusPoster()` from `camera.aspect` and `camera.fov` so when a visitor clicks a poster pill or 3D artwork on a `900px` split-screen or `1080x1920` vertical monitor, the `3.2 x 4.5` framed poster stays 100% inside the viewport bounds.
3. **ScrollTrigger & Low-Power Desktop Tuning (`HallwayScene.jsx`):**
   - Keep `renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))`; drop to `1` when `hardwareConcurrency <= 4` or `deviceMemory <= 4`.
   - Call `ScrollTrigger.refresh()` cleanly inside a debounced `ResizeObserver` callback if section height changes across height breakpoints.
4. **Prevent HUD & End-Wall Control Overlaps (`hallway-scene.css`):**
   - Allow `.hallway-preview__heading` to wrap (`flex-wrap: wrap`) and move `.hallway-progress` out of overlap (`inset-block-start: clamp(4.75rem, 8.5vh, 5.5rem)` or `top: 6rem` when compact desktop `54rem–72rem` wraps).
   - For short laptops (`@media (min-width: 54rem) and (max-height: 48rem)`): reduce `.hallway-preview` to `250svh`, compact `.hallway-preview__controls` padding/gap, and raise `.hallway-back-to-start` above the bottom pill bar (`bottom: clamp(5.6rem, 14vh, 7.2rem)`) so it never collides with `.hallway-project-button` or `.hallway-reset-button`.
   - Ensure `.hallway-preview__hint` never drops below `0.75rem` (`12px`).
   - Remove dead `.hallway-contact-link` styles from `hallway-scene.css` (and unused placeholder span in `HallwayExperience.jsx` `HALLWAY_SUSPENSE_SHELL`) or keep them strictly aligned if a contact pill is intentionally shown.

---

### Phase 4: 2D Exhibition Fallback, Project Cards & Comparison Slider
**Files:** `graphic-portfolio/src/hallway-scene.css`, `graphic-portfolio/src/styles.css`, `graphic-portfolio/src/components/ComparisonSlider.jsx`, `graphic-portfolio/src/components/ProjectCard.jsx`

1. **2D Exhibition Fallback (`hallway-scene.css`):**
   - Set `.hallway-2d__contact` `min-height: 2.75rem` (`44px`) and `font-size: 0.75rem` (`12px`).
   - Under `@media (max-width: 23rem)`, include `.hallway-2d__contact` in the full-width 1-column grid with `justify-content: space-between` so it aligns cleanly with the three project buttons.
   - Under `@media (max-width: 42rem)`, tighten `.hallway-2d` vertical padding to `clamp(1.75rem, 5vw, 2.5rem)`.
2. **Fix Touch Comparison Slider Dragging (`styles.css` & `ProjectCard.jsx`):**
   - Add `touch-action: pan-y;` to `.comparison-wrapper` and `touch-action: none;` to `.comparison-slider` and `.comparison-handle` so horizontal touch dragging never triggers `pointercancel` or accidental page scrolling.
   - Replace one-time `isTouch` evaluation in `ProjectCard.jsx` with a reactive `useEffect` `matchMedia('(hover: none), (pointer: coarse), (pointer: none)')` listener so hybrid/convertible laptops update smoothly.
   - Keep `.comparison-handle` at `4rem` on touch (`3.25rem` below `23rem` so small posters stay visible), and adjust `.comparison-label` inset to `0.625rem` below `23rem`.
   - Add a subtle mobile/touch hint inside `.poster-caption` or accessible micro-label (`Tap artwork to compare`) when `isTouch` is true.
3. **Project Cards Pacing (`styles.css`):**
   - On `@media (min-width: 54rem) and (max-width: 68rem)`, scale `.poster-stage` (`max-inline-size: 24rem`) and `.poster-layout` gap (`clamp(2rem, 4vw, 4rem)`) so small desktop/landscape tablets don't squeeze text.
   - On `@media (min-width: 90rem)`, gently cap `.poster-info` (`max-inline-size: 40rem`) and `.poster-stage` (`max-inline-size: 31rem`) for balanced 4K composition.

---

### Phase 5: Full-Screen Project Detail Overlay Cleanup
**Files:** `graphic-portfolio/src/project-drawer.css`, `graphic-portfolio/src/components/ProjectDetailDrawer.jsx`

1. **Consolidate & remove dead CSS (`project-drawer.css`):**
   - Remove unused `.project-drawer` slide-over drawer styles and `.project-card-entry__action` leftovers (retaining only the shared `.project-drawer__*` typography/variant/navigation classes actually rendered inside `ProjectDetailDrawer.jsx`).
   - Collapse the 3 stacked `.project-detail-screen__close` blocks into **one clean rule** for `body > .project-detail-screen__close` (or inside `#project-detail-panel`—see #2) with `min-width: 3rem; min-height: 3rem;` (`48px` tap target) and safe-area top/right insets.
2. **Fix keyboard/screen-reader focus trap (`ProjectDetailDrawer.jsx`):**
   - Include the close button in the modal focus trap (either move `.project-detail-screen__close` inside `#project-detail-panel` with `z-index` above `.site-header`, or include `closeButtonRef.current` in the `Tab` / `Shift+Tab` focus cycle) so keyboard and mobile Switch/VoiceOver users can reach `Close` inside the trap.
3. **Responsive breakpoints for `.project-detail-screen` (`project-drawer.css`):**
   - Change `@media (max-width: 48rem)` -> `@media (max-width: 53.999rem)` so `768px–863px` tablets render the clean 1-column layout.
   - Add `padding-inline-end: 4rem;` to `.project-detail-screen__topline` below `54rem` so `01 / SELECTED PROJECT` never collides with the top-right `×` close button.
   - Add short-viewport rules (`@media (min-width: 54rem) and (max-height: 45rem)`) reducing `.project-detail-screen__poster-target` `max-height` to `56vh` and tightening `.project-detail-screen__body` vertical padding so the whole project detail fits without awkward scroll.
   - Under `@media (max-width: 23rem)`, tighten `.project-detail-screen__details h2` to `clamp(2.1rem, 11vw, 3.25rem)` and `.project-detail-screen__details .project-drawer__variant` to `repeat(2, minmax(0, 1fr))`.

---

### Phase 6: Footer, Typography Floors & WCAG Touch Compliance
**Files:** `graphic-portfolio/src/styles.css`, `graphic-portfolio/src/hallway-scene.css`

1. **Prevent mid-character email breaks (`styles.css`):**
   - Change `.footer-email` from `overflow-wrap: anywhere` to `overflow-wrap: break-word` and adjust font size to `clamp(0.875rem, 0.72rem + 1vw, 1.5rem)` so `muhammadaamanbutt@gmail.com` fits on one clean line down to `320px`.
   - Stack `.footer-meta` vertically below `42rem` with comfortable `0.5rem` gap.
2. **WCAG 2.1 AA 44×44px (`2.75rem`) Target & 12px (`0.75rem`) Text Audit:**
   - Audit every interactive element (`nav-toggle`, `nav-links a`, `hero-cta`, `badge-play`, `hallway-project-button`, `hallway-reset-button`, `hallway-back-to-start`, `hallway-2d__projects button`, `hallway-2d__contact`, `comparison-handle`, `project-detail-screen__close`, `project-drawer__variant-choice`, `project-drawer__navigation button`, `footer-email`) to guarantee `>= 2.75rem` (`44px`) hit areas on touch devices.
   - Raise `.hallway-preview__hint`, `.hallway-2d__eyebrow`, `.project-detail-screen__topline`, `.project-drawer__navigation small`, and `.project-drawer__variant-choice span` to a minimum of `0.7rem–0.75rem` (`11.2px–12px`) for readable contrast on mobile.

---

## 4. Verification & Testing Plan

### Automated Project Checks (Real `package.json` Scripts in `graphic-portfolio/`)
```bash
cd graphic-portfolio
npm run lint
npm run build
npm run preview
```
*(Verify `0` `oxlint` warnings/errors, clean Vite production chunks, and HTTP 200 across all built assets.)*

### Viewport & Device QA Matrix
| Scenario | Size | Expected Experience | Key Checks |
|---|---|---|---|
| **Compact Phone** | `320 × 568` | 2D Hallway Fallback | No horizontal scroll; hero fits cleanly without fixed scroll lock; 2D buttons & contact link stack 1-column `>= 44px`; email stays on 1 line |
| **Standard Phone** | `390 × 844` | 2D Hallway Fallback | Mobile menu opens/closes & scrolls; comparison slider drags smoothly (`touch-action: none`) without scrolling page; detail modal closes cleanly |
| **Landscape Phone** | `667 × 375` | 2D Hallway Fallback | Hero switches out of `position: fixed` to side-by-side; open nav menu stays scrollable |
| **Tablet Portrait** | `768 × 1024` | 2D Hallway Fallback | Single-column detail screen (`< 54rem`); centered hero portrait; clean card spacing |
| **Split-Screen / Small Desktop** | `900 × 700` | 3D Hallway (Narrow) | Dynamic FOV prevents wall/poster clipping; heading wraps without hitting progress bar; `focusPoster()` keeps poster inside frame |
| **Standard Laptop** | `1366 × 768` | 3D Hallway | `Back to Start` button clears bottom pill controls; hero copy, badge, and portrait never overlap |
| **Desktop Baseline** | `1920 × 1080` | 3D Hallway | `58°` FOV baseline preserved; 60fps smooth scroll & hover/click transitions |
| **Ultrawide / 4K** | `3440 × 1440` / `3840 × 2160` | 3D Hallway | Narrowed FOV (`52°–54°`) avoids tunnel distortion; `.container` respects `90rem` max width |
| **Portrait Monitor** | `1080 × 1920` | 3D Hallway | Widened vertical FOV keeps left/right framed posters and plaques in view |
| **Reduced Motion** | Any | 2D / Instant | `prefers-reduced-motion` skips 3D, scramble animation, and flying poster transitions |

---

## 5. Risks & Rollback

| Risk | Likelihood | Impact | Mitigation & Rollback |
|---|---|---|---|
| Switching mobile hero out of `position: fixed` changes scroll-over reveal feel on phones | Medium | Medium | Keep `position: fixed` on `>= 54rem` desktop and tall phones where content fits `100svh`; only unfix when `max-height: 46rem` or `< 23rem` overflows. Easily reverted per media query. |
| Dynamic `updateCameraFOV()` alters `getPosterScreenRect()` flying-poster coordinates | Low | Low | `getPosterScreenRect()` projects directly using `camera.updateMatrixWorld()` and live `camera.projectionMatrix`, so it adapts automatically. Fallback: revert FOV clamp to `58`. |
| Removing unused `.project-drawer` rules breaks an edge reference | Low | Low | Verified `ProjectDetailDrawer.jsx` only mounts `.project-detail-screen` and `.project-drawer__{category,tags,description,variant,variant-choice,navigation}`; git history preserves removed rules. |
