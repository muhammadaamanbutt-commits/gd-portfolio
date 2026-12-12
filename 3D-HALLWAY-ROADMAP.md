# 3D Hallway Gallery — Implementation Roadmap for Aaman Butt's Portfolio

> **Status:** Planning document. Nothing in `index.html` has been changed yet.
> **Sources:** (1) *Architectural & Technical Implementation Guide: 3D Hallway Gallery Scroll Overlay* (.docx, in this folder), (2) the current `index.html` on git branch `v2`.
> **Goal:** Replace flat scrolling with a WebGL corridor where scrolling walks the camera past framed project posters, clicking a poster zooms in and opens a case-study drawer, and a 2D "Index" view remains as fallback.
> **Rule of this document:** every phase has *tasks*, *code*, and *acceptance criteria*. Do the phases in order. Commit after each phase.

---

## Table of contents

1. [TL;DR](#1-tldr)
2. [Current-state audit](#2-current-state-audit-what-exists-today)
3. [Target state](#3-target-state-what-the-guide-specifies)
4. [Gap analysis & conflicts](#4-gap-analysis--conflicts)
5. [Decisions to confirm before coding](#5-decisions-to-confirm-before-coding)
6. [Errata: problems in the guide's code](#6-errata-problems-in-the-guides-code-fix-these-do-not-copy-them)
7. [Architecture](#7-architecture)
8. [Phase 0: Prep & safety net](#phase-0--prep--safety-net)
9. [Phase 1: Asset pipeline](#phase-1--asset-pipeline)
10. [Phase 2: Design tokens (cold palette)](#phase-2--design-tokens-cold-palette)
11. [Phase 3: Markup & overlay layer](#phase-3--markup--overlay-layer)
12. [Phase 4: Three.js scene & hallway](#phase-4--threejs-scene--hallway)
13. [Phase 5: Posters, frames & spotlights](#phase-5--posters-frames--spotlights)
14. [Phase 6: Scroll → camera rig](#phase-6--scroll--camera-rig)
15. [Phase 7: Interaction (hover, click-to-zoom, drawer)](#phase-7--interaction-hover-click-to-zoom-drawer)
16. [Phase 8: HUD & overlay sync](#phase-8--hud--overlay-sync)
17. [Phase 9: 2D Index fallback & view toggle](#phase-9--2d-index-fallback--view-toggle)
18. [Phase 10: Accessibility](#phase-10--accessibility)
19. [Phase 11: Performance](#phase-11--performance)
20. [Phase 12: Polish (optional)](#phase-12--polish-optional-upgrades)
21. [Phase 13: QA, SEO, deploy](#phase-13--qa-seo-deploy)
22. [Master checklist & time estimate](#master-checklist--time-estimate)
23. [Risk register](#risk-register)
24. [Prompt kit for AI coding assistants](#prompt-kit-for-ai-coding-assistants)
25. [What I need from you](#what-i-need-from-you)

---

## 1. TL;DR

- Your site today is a **single 158 KB `index.html`** with inline CSS/JS: a hero with a scrambling name animation, three poster panels (NightPulse, Ember & Ash, Ferro Coffee) with hover/drag **before-after comparison sliders**, and a contact footer. It is already well built for accessibility and responsiveness.
- The guide wants a **Three.js corridor** driven by scroll, with click-to-zoom into posters, a project drawer, and a 2D fallback.
- **Strategy: progressive enhancement.** Keep your current page as the 2D "Index" view (it becomes the fallback, the SEO content, and the no-JS experience). Load the 3D hallway *on top* only when the device and user preferences allow it, via a dynamic `import()` so 2D visitors never download Three.js.
- **Biggest conflict:** the guide mandates a **cold, non-reddish palette**; your current site is **maroon / crimson / ember / parchment**. See [Decision D1](#5-decisions-to-confirm-before-coding).
- **The guide's code has real bugs** (wrong raycast result handling, camera tween conflicts, stale touch coordinates, outdated light units, missing colour-space setting, CDN imports that will not resolve). They are catalogued in [section 6](#6-errata-problems-in-the-guides-code-fix-these-do-not-copy-them) and fixed in the code below.
- Estimated effort: **≈ 45–60 hours** for the full plan; a usable 3D MVP (Phases 0–7) is ≈ 25–30 hours.

---

## 2. Current-state audit (what exists today)

Observed from `index.html` (2,016 lines):

### Structure
| Area | Details |
|---|---|
| `<head>` | Title "Aaman Butt — Graphic Designer", `theme-color #12060a`, Google Fonts **Anton** (headings) + **Space Grotesk** (body), ~1,360 lines of inline CSS |
| Header | Sticky `.site-header`, logo "AAMAN BUTT", hamburger toggle on mobile, links: Work, Contact |
| Hero | `.hero` with `.hero-bg` (tint, halo, **portrait as a ~98 KB base64 WebP inlined in the HTML**, vignette, grain), `h1` split into per-letter slots, subcopy, "Explore the Work" CTA, "Selected Work" swatch, rotating "VIEW REEL" ring badge, signature SVG |
| Gallery `#work` | Three `<article class="poster-panel p1|p2|p3">` with ghost numerals, index "01 / 03", tag, title, description, `<figure class="poster-frame">` with caption and a **comparison slider** |
| Footer `#contact` | "Got a brand that needs a voice?", `mailto:muhammadaamanbutt@gmail.com`, © 2026 |

### Projects and assets
| # | Project | Category | Base image | Variant image | Slider labels (variant / base) |
|---|---|---|---|---|---|
| 01 | NightPulse | Event Branding | `assets/1.png` | `assets/1.1.png` | Lunar / Grid |
| 02 | Ember & Ash | Editorial Design | `assets/2.png` | `assets/2.1.png` | Cold / Glow |
| 03 | Ferro Coffee | Packaging Design | `assets/3.png` | `assets/3.1.png` | Dark / Light |

Captions: *NightPulse — festival identity, 2024*; *Ember & Ash — issue no. 06, 2025*; *Ferro Coffee — packaging system, 2025*.

### JavaScript (one IIFE, ~400 lines)
- Nav toggle with `aria-expanded`, Escape to close, focus return, breakpoint handling (`54rem`).
- Sticky-header measurement → `--header-height` CSS variable, `scroll-padding`.
- Scroll progress bar (`.scroll-progress`, `scaleX`) and `hero.inert` once the gallery passes under the header.
- Touch "tilt" behaviour on posters (`is-fully-visible`) using `visualViewport`.
- Name scramble intro (respects `prefers-reduced-motion` and `visibilitychange`).
- Comparison sliders: mouse/touch drag, hover reveal on desktop, tap-to-toggle on touch, full keyboard support (`role="slider"`, arrows/Home/End).

### Strengths to preserve
Skip link, semantic landmarks, `aria-labelledby` on every section, reduced-motion handling, `100svh` fallback, `visualViewport` awareness, keyboard-operable sliders, `loading="lazy"`.

### Weaknesses to fix along the way
1. **Everything is in one file**, including a 98 KB base64 image → bloats first paint and makes diffs unreadable.
2. `html { scroll-behavior: smooth }` will **fight Lenis** (smooth-scroll library).
3. Palette is **warm/red** (`--void:#12060a`, `--maroon`, `--crimson`, `--ember`) vs the guide's cold direction.
4. Slider code re-registers `document`-level listeners per slider (3×) and uses `mousedown`/`touchstart` instead of Pointer Events.
5. No `<meta name="description">`, no Open Graph tags, no structured data.
6. Images in `assets/*.png` are unoptimised PNGs (sizes unknown, almost certainly large). No `srcset`, no WebP/AVIF.
7. `style` content is one giant block; no design tokens separated from component rules.

---

## 3. Target state (what the guide specifies)

**Vision:** scroll → a camera walks down a 3D hallway; posters hang on alternating walls (NightPulse left @ z −15, Ember & Ash right @ z −35, Ferro Coffee left @ z −55); each poster has its own spotlight; click a poster → camera glides to face it → a right-hand drawer shows number, title, tags, description; close → camera returns to the hallway. A button toggles to a 2D list/grid view. Mobile or non-WebGL devices default to the 2D view.

**Palette (from guide §3.1):**

| Role | Hex |
|---|---|
| Walls & ceiling | `#0C0D0E` Deep Graphite Slate |
| Floor & metal fixtures | `#14171A` Matte Charcoal Steel |
| Ambient (cool shadow) | `#1B2228` Cold Slate Blue |
| Spotlight | `#F5F7FA` Crisp White |
| Accent glow | `#6C8EA4` Lunar Cyan / Ice Glow |

**Stack (guide §4.1):** Three.js (WebGL, PBR materials, SpotLights, Raycaster) + GSAP/ScrollTrigger (or Lenis) for scroll → camera binding. Optional: React Three Fiber (not recommended here, since your site is plain HTML), KTX2 textures, glTF tooling.

**Optimisation (guide §6):** compressed WebP/KTX2 textures; 2D grid fallback on mobile / no-WebGL.

---

## 4. Gap analysis & conflicts

| # | Topic | Today | Guide | Resolution |
|---|---|---|---|---|
| 1 | Palette | Warm maroon/crimson/ember/parchment | Cold slate/cyan, explicitly *non-reddish* | Re-map tokens (Phase 2). Decision D1 |
| 2 | Typography | Anton + Space Grotesk | Inter | **Keep yours.** It is your identity; the guide's font is a placeholder |
| 3 | Navigation model | Anchor links, sticky header | Fixed minimal header, view toggle, HUD | Keep your header; add a *View* toggle to it |
| 4 | Hero | Rich hero with portrait and scramble | Not addressed (camera starts at z=0/5) | Keep hero in normal flow on top of canvas (Decision D3) |
| 5 | Posters | 2D panels with comparison slider | 3D framed planes | Slider becomes a **variant switch** in the drawer, swapping textures |
| 6 | Fallback | None needed | 2D grid on mobile/no-WebGL | **Your existing gallery = the fallback.** Free win |
| 7 | Scroll engine | Native + `scroll-behavior:smooth` | GSAP ScrollTrigger / Lenis | Add Lenis; remove CSS smooth scroll in 3D mode |
| 8 | Build | None, single file | CDN ES modules | Recommend Vite (Decision D2) |
| 9 | Modal | None | Right drawer | New component; bottom sheet on small screens |
| 10 | A11y | Strong | Not addressed | Extend: SR project list, focus trap, `inert`, reduced-motion → 2D |
| 11 | Assets | PNG, unknown size | WebP/KTX2 | Phase 1 |

---

## 5. Decisions to confirm before coding

Each has a **recommended default**. If you do not object, the roadmap assumes the default.

| ID | Question | Options | Recommended |
|---|---|---|---|
| **D1** | Palette: reskin whole site to cold palette, or only the 3D scene? | (a) Whole site cold (consistent, matches guide); (b) 3D cold, 2D warm (two identities) | **(a).** Do it via CSS variables so it is a one-file change and fully reversible |
| **D2** | Tooling | (a) **Vite + npm** (`three`, `gsap`, `lenis`); (b) no-build import map from CDN | **(a).** The guide's CDN imports are fragile (see Errata E3); Vite also handles Draco/KTX2/basis files and gives a production build |
| **D3** | Hero in 3D mode | (a) Keep current hero in flow, transparent, over the canvas; it scrolls away to reveal the corridor; (b) Canvas-only intro | **(a).** Lowest effort, keeps your scramble animation and portrait |
| **D4** | Mobile policy | (a) 2D only below 768 px (guide); (b) lighter 3D on capable phones with toggle | **(a) for launch**, then (b) in Phase 12 once performance is measured |
| **D5** | Number of projects | Exactly 3 now; will it grow? | Data-driven design (`projects` array) so adding a 4th is one object + one asset set |
| **D6** | Comparison slider in 3D | (a) Segmented control in drawer swapping poster texture; (b) drag slider in 3D | **(a).** Simpler, accessible, and keeps your Lunar/Grid concept |
| **D7** | Branching | Work on `v2` directly or a feature branch | **Feature branch** `feat/3d-hallway` off `v2`; merge when Phase 9 passes |

---

## 6. Errata: problems in the guide's code (fix these, do not copy them)

| ID | Location | Problem | Fix |
|---|---|---|---|
| **E1** | §5, click handler | `intersects.object` is used, but `intersectObjects()` returns an **array**. Throws / never works | Use `intersects[0].object`. Better: store `userData.poster` on the pickable mesh and skip the parent-walk loop |
| **E2** | §5, data & arrows | The docx export turned `&` into `&amp;` and `=>` into `=&gt;` in code and strings (e.g. title `'Ember &amp; Ash'`). With `innerText` you would display "&amp;" literally | Type real `&` and `=>`. Use `textContent` |
| **E3** | §5, imports | `import { gsap } from 'https://unpkg.com/gsap@3.12.5/index.js'` and the ScrollTrigger path are **CommonJS-style files, not browser-ready ESM**; they typically fail in the browser | Install via npm (Vite) or use classic `<script>` UMD builds |
| **E4** | §5, scroll + zoom | A scrubbed ScrollTrigger tween owns `camera.position.z`, and the zoom tween also writes `z`. After closing, the next scroll event **teleports** the camera back to the scroll-derived `z` | Single **pose object** owned by a rig; scroll writes the pose only in `scroll` mode (see Phase 6) |
| **E5** | §5, `zoomToPoster` | `camera.lookAt()` inside `onUpdate` makes the camera **snap** to face the poster on the first frame instead of turning smoothly | Tween the **look-at target point** as data and call `lookAt` every frame |
| **E6** | §5, mouse | NDC `mouse` is updated only on `mousemove`. On touch devices it is stale, so taps raycast the wrong place | Compute NDC from the `pointerup` event's own coordinates |
| **E7** | §5, click vs scroll | `click` fires after a scroll-drag on some devices | Track pointerdown→up distance (< 8 px) and time (< 450 ms) |
| **E8** | §5, lights | Since three r155 lights use **physical units**. `SpotLight(…, intensity 3.5, distance 12)` will be nearly black | Start around intensity **60–120** and tune; `decay` default is 2 |
| **E9** | §5, textures | Poster textures are loaded without `texture.colorSpace = THREE.SRGBColorSpace` → washed-out/dark colours. No anisotropy → blurry at the oblique viewing angles a hallway creates | Set both. `renderer.outputColorSpace = THREE.SRGBColorSpace` |
| **E10** | §3.1/§5 | "Low roughness floor generates reflections of posters." A `MeshStandardMaterial` does **not** mirror scene objects without an environment map or `Reflector` | Options in Phase 12 (fake mirrored posters, or `Reflector`) |
| **E11** | §5, geometry | Hallway runs z +5 → −75 with **no end wall and no back wall**, and the camera starts exactly at the open end (z = 5). The camera finishes at −65, 10 units past the last poster, staring into fog | Add end + back walls; compute path from poster z's |
| **E12** | §5, posters | Fixed 3.2 × 4.5 plane **distorts** any image with another aspect ratio (Ferro's packaging shot likely is) | Fit plane to texture aspect after load |
| **E13** | §5, shadows | Three shadow-casting SpotLights with `PCFSoftShadowMap`, but walls never `receiveShadow`, so cost with no visible result | Use fake contact-shadow quads on `low`; real shadows on `high` with `receiveShadow` set |
| **E14** | §4.3, CSS | `html, body { height:100%; overflow-x:hidden }` can break window scroll sync for ScrollTrigger/Lenis | Use Lenis's recommended CSS (Phase 3) and `overflow-x: clip` |
| **E15** | §5, smoothing | `scrub: 1.2` **plus** Lenis smoothing = double smoothing → floaty, laggy camera | One smoothing layer: Lenis for input, our own critically-damped lerp for the camera |
| **E16** | §5, loop | `requestAnimationFrame` runs forever, even when the tab is hidden; resize doesn't update pixel ratio; nothing is disposed | Drive from `gsap.ticker`, pause on `visibilitychange`, add `dispose()` |
| **E17** | §4.3, modal | Fixed 450 px drawer breaks on phones; no focus management; no `role="dialog"`; Escape does nothing | Phase 7 + 10 |
| **E18** | §4.2/§4.3 | `.portfolio-header { pointer-events:none }` and only `.logo, .nav-links` re-enabled; `#toggle-view-btn` is not, so it can be unclickable | Enable pointer events on all interactive header children |
| **E19** | §5, data | `category` and `wallSide`-driven layout exist but `category` is never shown; `desc` only | Add `role`, `year`, `deliverables`, `credits`, `variantLabels` to data model |
| **E20** | §3.1 | "Neon/accent glows" are listed but nothing in the scene emits light | Add emissive ceiling strips + baseboard glow in `#6C8EA4` |

---

## 7. Architecture

### 7.1 Principle: progressive enhancement, three tiers

```
Tier 0  No JS / old browser ........ static HTML: hero + gallery + footer (your current page)
Tier 1  JS, no WebGL / reduced ..... same page + enhancements (sliders, nav, scramble)  = "2D Index view"
Tier 2  JS + WebGL + capable ....... 3D hallway view, dynamically imported
```

`<html data-view="2d|3d">` is the single switch. CSS shows/hides sections from it. The 3D bundle is loaded with `import('./hallway/app.js')` **only** when `data-view="3d"`.

### 7.2 Recommended file structure (Vite)

```
Graphic design portfolio/
├─ index.html
├─ package.json
├─ vite.config.js
├─ public/
│  └─ assets/
│     ├─ portrait.webp                (moved out of the HTML, replaces base64)
│     ├─ posters/                     (2D view images, responsive)
│     └─ tex/                         (3D textures)
│        ├─ nightpulse-1024.webp
│        ├─ nightpulse-2048.webp
│        ├─ nightpulse-alt-1024.webp
│        └─ … (ember-ash-*, ferro-coffee-*)
├─ src/
│  ├─ main.js                         (boot: capability → choose view → init 2D shell)
│  ├─ data/projects.js                (single source of truth)
│  ├─ styles/
│  │  ├─ tokens.css                   (palette, type, spacing)
│  │  ├─ base.css                     (reset, a11y utilities)
│  │  ├─ site.css                     (your existing hero/gallery/footer CSS, moved)
│  │  ├─ hallway.css                  (canvas, HUD, drawer)
│  │  └─ lenis.css
│  ├─ site/                           (your existing JS, split)
│  │  ├─ nav.js
│  │  ├─ hero-intro.js
│  │  ├─ comparison.js
│  │  └─ index-view.js
│  └─ hallway/                        (3D, dynamically imported)
│     ├─ app.js                       (start()/stop())
│     ├─ capability.js
│     ├─ stage.js                     (renderer, scene, camera, resize, DPR)
│     ├─ hallway.js                   (geometry, materials, light strips)
│     ├─ posters.js                   (frames, textures, spotlights)
│     ├─ rig.js                       (camera pose, path, zoom tweens)
│     ├─ scroll.js                    (Lenis + ScrollTrigger)
│     ├─ interaction.js               (hover, click, keyboard)
│     ├─ drawer.js                    (project drawer)
│     ├─ hud.js                       (counter, title, progress)
│     └─ dispose.js
└─ 3D-HALLWAY-ROADMAP.md
```

### 7.3 Library versions

| Package | Version | Why |
|---|---|---|
| `three` | `0.160.0` (as in the guide) | Matches guide; r155+ light units apply |
| `gsap` | `3.12.5` | Matches guide; free ScrollTrigger included |
| `lenis` | latest **1.x**, pinned in `package-lock.json` | Smooth wheel/touch input |
| `vite` | latest stable | Dev server, build, asset handling |

### 7.4 View state machine

```
            ┌────────────── scroll ──────────────┐
            ▼                                    │
        [ SCROLL ] ──click poster──► [ TWEEN-IN ] ──► [ INSPECT ] ──close/Esc──► [ TWEEN-OUT ] ──► [ SCROLL ]
            │                                              │ prev/next
            │                                              └──► [ TWEEN-ACROSS ] ──► [ INSPECT ]
            └── toggle view ──► [ 2D ]  (3D disposed)
```

Only `SCROLL` mode lets scroll write the camera pose. Only `SCROLL` accepts poster clicks.

---

## Phase 0 — Prep & safety net

**Goal:** make the refactor reversible and measurable. **Time:** 2–3 h.

### Tasks
1. `git checkout -b feat/3d-hallway` (from `v2`). Commit the roadmap and the guide.
2. Tag the current state: `git tag pre-3d-baseline`.
3. Record **baselines** with Lighthouse (mobile + desktop): Performance, Accessibility, SEO, LCP, CLS, total transfer. Save numbers in `docs/baseline.md`.
4. Screenshot the current site at 360, 768, 1280, 1920 px widths into `docs/baseline/`.
5. Inventory assets: for each of `assets/1.png … 3.1.png` record **pixel dimensions, byte size, aspect ratio** (`identify -format "%f %wx%h %b\n" assets/*.png` with ImageMagick, or the file explorer's Details view).
6. Initialise tooling:
   ```bash
   npm init -y
   npm i three@0.160.0 gsap@3.12.5 lenis
   npm i -D vite
   ```
   Add to `package.json`:
   ```json
   { "scripts": { "dev": "vite", "build": "vite build", "preview": "vite preview" }, "type": "module" }
   ```
   `vite.config.js`:
   ```js
   import { defineConfig } from 'vite';
   export default defineConfig({ base: './', build: { target: 'es2020', sourcemap: true } });
   ```
7. Add `.gitignore` with `node_modules/` and `dist/`.

### Refactor the single file (no visual change yet)
1. Move the `<style>` block to `src/styles/site.css`; import it from `src/main.js`.
2. Move the `<script>` IIFE to `src/site/*.js` (split by concern: nav, hero-intro, comparison, index-view). Keep behaviour identical.
3. **Extract the base64 portrait** (the 98 KB `src="data:image/webp;base64,…"`) into `public/assets/portrait.webp`:
   ```bash
   # run in Node or use any base64 → file tool; example with Node:
   node -e "const fs=require('fs');const h=fs.readFileSync('index.html','utf8');const m=h.match(/data:image\/webp;base64,([A-Za-z0-9+\/=]+)/);fs.writeFileSync('public/assets/portrait.webp',Buffer.from(m[1],'base64'))"
   ```
   Then replace the `src` with `assets/portrait.webp` and keep `width`/`height`/`fetchpriority="high"`.
4. Move existing images into `public/assets/`.

### Acceptance criteria
- `npm run dev` shows a page **pixel-identical** to the baseline screenshots.
- All existing behaviours work: nav toggle, Escape, scramble, sliders (mouse, touch, keyboard).
- `index.html` is < 30 KB.
- Lighthouse numbers are not worse than baseline.

---

## Phase 1 — Asset pipeline

**Goal:** textures that look sharp in 3D without wrecking load time or GPU memory. **Time:** 2–3 h.

### Why it matters (numbers)
GPU memory per texture ≈ width × height × 4 bytes × 1.33 (mipmaps):

| Size | VRAM each | ×3 posters ×2 variants |
|---|---|---|
| 1024 × 1440 | ≈ 7.9 MB | ≈ 47 MB |
| 2048 × 2880 | ≈ 31.5 MB | ≈ 189 MB (too much for phones) |

So: **load 1024-high textures for the hallway, and swap to 2048 only when a poster is inspected.**

### Tasks
1. Get **source files** at ≥ 2048 px on the long edge (the PNGs in `assets/` may already be big enough; if they are web-sized, re-export from your design files).
2. Convert (install `cwebp` from libwebp, or use `sharp`):
   ```bash
   # per image: 1024 wide for the hallway, 2048 wide for inspect view
   cwebp -q 82 -m 6 -resize 1024 0 assets/1.png   -o public/assets/tex/nightpulse-1024.webp
   cwebp -q 85 -m 6 -resize 2048 0 assets/1.png   -o public/assets/tex/nightpulse-2048.webp
   cwebp -q 82 -m 6 -resize 1024 0 assets/1.1.png -o public/assets/tex/nightpulse-alt-1024.webp
   cwebp -q 85 -m 6 -resize 2048 0 assets/1.1.png -o public/assets/tex/nightpulse-alt-2048.webp
   ```
   Repeat for `2 / 2.1` (ember-ash) and `3 / 3.1` (ferro-coffee).
3. For the **2D view**, produce `srcset` sizes (480, 800, 1200 w) in WebP and update `<img>` tags with `srcset`/`sizes`, keeping `alt`, `width`, `height` (prevents CLS).
4. Create `src/data/projects.js`, the single source of truth (used by 2D markup generation, 3D scene, drawer, HUD):

```js
// src/data/projects.js
const base = import.meta.env.BASE_URL;

export const PROJECTS = [
  {
    id: 'nightpulse',
    num: '01 / 03',
    title: 'NightPulse',
    category: 'Event Branding',
    tags: ['Identity Design', 'Digital Design', 'Lunar / Grid'],
    desc: 'A full identity system for an underground electronic festival — poster series, wayfinding, and wristband graphics built around a single recurring sun motif.',
    year: 2024,
    caption: 'NightPulse — festival identity, 2024',
    role: 'TODO',            // fill in: e.g. "Lead designer"
    deliverables: ['TODO'],  // fill in
    variantLabels: { base: 'Grid', alt: 'Lunar' },
    tex: {
      base: `${base}assets/tex/nightpulse-1024.webp`,
      baseHi: `${base}assets/tex/nightpulse-2048.webp`,
      alt: `${base}assets/tex/nightpulse-alt-1024.webp`,
      altHi: `${base}assets/tex/nightpulse-alt-2048.webp`,
    },
    alt: 'NightPulse festival poster with a rising sun graphic and bold typography',
    wallSide: 'left',
    z: -15,
  },
  {
    id: 'ember-ash',
    num: '02 / 03',
    title: 'Ember & Ash',
    category: 'Editorial Design',
    tags: ['Print Journal', 'Cover System', 'Cold / Glow'],
    desc: 'Cover system and grid for a quarterly print journal on craft and material culture — one typographic idea, six issues, zero repeats.',
    year: 2025,
    caption: 'Ember & Ash — issue no. 06, 2025',
    role: 'TODO',
    deliverables: ['TODO'],
    variantLabels: { base: 'Glow', alt: 'Cold' },
    tex: { /* same pattern: ember-ash-1024 / -2048 / -alt-1024 / -alt-2048 */ },
    alt: 'Ember and Ash magazine cover with a large cropped headline reading HEAT',
    wallSide: 'right',
    z: -35,
  },
  {
    id: 'ferro-coffee',
    num: '03 / 03',
    title: 'Ferro Coffee',
    category: 'Packaging Design',
    tags: ['Packaging & Wordmark', 'Dark / Light'],
    desc: 'Packaging and wordmark for a small-batch roaster — a single bold die-cut label built to survive a shelf full of louder neighbors.',
    year: 2025,
    caption: 'Ferro Coffee — packaging system, 2025',
    role: 'TODO',
    deliverables: ['TODO'],
    variantLabels: { base: 'Light', alt: 'Dark' },
    tex: { /* ferro-coffee-1024 / -2048 / -alt-1024 / -alt-2048 */ },
    alt: 'Ferro Coffee packaging bag with a cream label reading FERRO, single origin roast',
    wallSide: 'left',
    z: -55,
  },
];
```
> Note: titles use a real `&` (Errata E2). Strings fill `textContent`, never `innerHTML`.

5. *(Optional, later)* KTX2/Basis. For only 3–6 textures it mostly saves VRAM, not download (WebP is already small). Defer to Phase 12.

### Acceptance criteria
- Each 1024 texture ≤ ~250 KB; each 2048 texture ≤ ~700 KB.
- 2D view loads smaller images than before; no CLS.
- `projects.js` is the only place where project copy lives.

---

## Phase 2 — Design tokens (cold palette)

**Goal:** make the palette switchable from one place and apply the guide's cold scheme. **Time:** 2 h.

### Tokens
Create `src/styles/tokens.css`. Existing variable names are kept (so none of your 1,300 CSS lines need renaming), but their **values** change:

```css
:root {
  color-scheme: dark;

  /* Guide §3.1 values */
  --void:      #0C0D0E;  /* walls, ceiling, page background */
  --void-2:    #14171A;  /* floor, panels */
  --slate:     #1B2228;  /* ambient / cool shadow */
  --spot:      #F5F7FA;  /* crisp white */
  --glow:      #6C8EA4;  /* lunar cyan accent */

  /* Existing names remapped (proposed derived values flagged) */
  --maroon:    var(--slate);
  --crimson:   var(--glow);
  --crimson-2: #8FB0C4;  /* derived: lighter glow for hovers */
  --ember:     #A9C6D8;  /* derived: highlight accent */
  --parchment: var(--spot);
  --ash:       #E6EAEE;  /* derived: body text */
  --ash-dim:   #9AA6B0;  /* derived: secondary text */
  --line:      rgba(245, 247, 250, .18);
}
```

### Tasks
1. Replace the `:root` block in your CSS with the above; remove duplicates.
2. Search `site.css` for **hard-coded warm colours** and replace with tokens:
   - `rgba(243, 226, 184, …)` → parchment-based → `rgba(245, 247, 250, …)`
   - `rgba(255, 106, 61, …)`, `rgba(200, 30, 44, …)`, `rgba(205, 66, 43, …)`, `rgba(198, 63, 44, …)`, `rgba(117, 24, 34, …)` → cyan/slate (`rgba(108, 142, 164, …)` / `rgba(27, 34, 40, …)`)
   - `rgba(18, 6, 10, …)`, `rgba(10, 3, 6, …)` → `rgba(12, 13, 14, …)`
   - Inline SVG fills: `#f3e2b8` (ring text, signature stroke) → `#F5F7FA`; `#12060a` (play icon) → `#0C0D0E`
   - `<meta name="theme-color" content="#12060a">` → `#0C0D0E`
3. Contrast check (approximate, verify with a tool): `#6C8EA4` on `#0C0D0E` ≈ **5.6:1** (passes AA for normal text); `#F5F7FA` on `#0C0D0E` ≈ **18:1**. Verify `--ash-dim` on `--void` ≥ 4.5:1 with the WebAIM checker before shipping.
4. The *poster artwork itself* stays untouched (it is your work); only the environment is cold.

### Acceptance criteria
- `grep -iE "#(12060a|5c0e16|c81e2c|e8352f|ff6a3d|f3e2b8)|rgba\((243|255|200|205|198|117)," src/styles` returns **nothing**.
- Side-by-side with baseline: layout identical, colour only.
- Lighthouse a11y colour-contrast audits pass.

---

## Phase 3 — Markup & overlay layer

**Goal:** add the 3D layer's DOM without disturbing the 2D page. **Time:** 3 h.

### 3.1 DOM (additions marked `NEW`)

```html
<body>
  <a class="skip-link" href="#main">Skip to content</a>

  <!-- NEW: fixed WebGL canvas, decorative, behind everything -->
  <div id="canvas-container" aria-hidden="true">
    <canvas id="hallway-canvas"></canvas>
  </div>

  <div class="scroll-progress" aria-hidden="true"></div>

  <header class="site-header" id="top">
    <nav class="nav container" aria-label="Primary navigation">
      <a class="nav-logo" href="#top" aria-label="Aaman Butt home">AAMAN BUTT</a>
      <button class="nav-toggle" id="navToggle" …>…</button>
      <ul class="nav-links" id="primaryMenu">
        <li><a href="#work">Work</a></li>
        <!-- NEW -->
        <li>
          <button id="toggle-view-btn" type="button" aria-pressed="false">
            <span class="view-label">Index view</span>
          </button>
        </li>
        <li><a href="#contact">Contact</a></li>
      </ul>
    </nav>
  </header>

  <main id="main" tabindex="-1">
    <section class="hero">…unchanged…</section>

    <!-- NEW: 3D scroll runway. Height drives the walk. Replaces .gallery visually in 3D mode -->
    <div id="hallway-track" aria-hidden="true"></div>

    <!-- EXISTING: becomes the 2D Index view and the no-JS content -->
    <section class="gallery" id="work">…unchanged…</section>
  </main>

  <!-- NEW: HUD (3D mode only) -->
  <div id="hud" aria-hidden="true">
    <div class="hud-count"><span id="hud-num">01</span> / <span id="hud-total">03</span></div>
    <div class="hud-title" id="hud-title">NightPulse</div>
    <div class="hud-hint">Scroll to walk · Click a poster to inspect</div>
  </div>

  <!-- NEW: screen-reader project list (3D mode only; the canvas is invisible to AT) -->
  <nav id="sr-projects" class="visually-hidden" aria-label="Projects">
    <ul><!-- generated: <li><button data-project="nightpulse">Open NightPulse</button></li> --></ul>
  </nav>

  <!-- NEW: project drawer -->
  <aside id="project-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" hidden inert>
    <button id="modal-close-btn" type="button">← Back to hallway</button>
    <p class="modal-num" id="modal-num"></p>
    <h2 id="modal-title"></h2>
    <p class="modal-cat" id="modal-cat"></p>
    <ul class="modal-tags" id="modal-tags"></ul>
    <p id="modal-desc"></p>
    <dl class="modal-meta">
      <div><dt>Year</dt><dd id="modal-year"></dd></div>
      <div><dt>Role</dt><dd id="modal-role"></dd></div>
      <div><dt>Deliverables</dt><dd id="modal-deliverables"></dd></div>
    </dl>
    <div class="modal-variants" role="group" aria-label="Poster variant">
      <button type="button" data-variant="base" aria-pressed="true"></button>
      <button type="button" data-variant="alt" aria-pressed="false"></button>
    </div>
    <nav class="modal-nav" aria-label="Project navigation">
      <button type="button" id="modal-prev">← Previous</button>
      <button type="button" id="modal-next">Next →</button>
    </nav>
  </aside>

  <footer class="site-footer" id="contact">…unchanged…</footer>
  <script type="module" src="/src/main.js"></script>
</body>
```

### 3.2 CSS: view switching (`src/styles/hallway.css`)

```css
/* --- Lenis recommended base (fixes Errata E14) --- */
html.lenis, html.lenis body { height: auto; }
.lenis.lenis-smooth { scroll-behavior: auto !important; }
.lenis.lenis-stopped { overflow: hidden; }
html { overflow-x: clip; }

/* --- Default (2D / no-JS): hide all 3D chrome --- */
#canvas-container, #hallway-track, #hud, #sr-projects, #project-modal { display: none; }

/* --- 3D mode --- */
html[data-view="3d"] { scroll-behavior: auto; }        /* Lenis handles smoothing */
html[data-view="3d"] #canvas-container {
  display: block; position: fixed; inset: 0; z-index: 1;
}
html[data-view="3d"] #hallway-canvas {
  width: 100%; height: 100%; display: block;
  touch-action: pan-y;                                  /* vertical scroll still works on touch */
}
html[data-view="3d"] #hallway-track { display: block; height: 500vh; position: relative; z-index: 0; }
html[data-view="3d"] .gallery { display: none; }       /* 2D gallery hidden, still in source for SEO/no-JS */
html[data-view="3d"] .hero { position: relative; z-index: 2; background: transparent; }
html[data-view="3d"] .hero-bg .tint,
html[data-view="3d"] .hero-bg .halo { display: none; } /* let the corridor show through */
html[data-view="3d"] .site-footer { position: relative; z-index: 3; background: var(--void); }
html[data-view="3d"] .site-header { z-index: 10; }
html[data-view="3d"] #hud { display: block; position: fixed; inset: auto 0 0 0; z-index: 5; pointer-events: none; padding: 1.5rem var(--gutter); }
html[data-view="3d"] #sr-projects { display: block; }

/* --- HUD --- */
.hud-count { font-family: 'Anton', Impact, sans-serif; font-size: clamp(1.5rem, 3vw, 2.5rem); letter-spacing: .02em; color: var(--spot); }
.hud-title { font-size: .85rem; letter-spacing: .18em; text-transform: uppercase; color: var(--glow); }
.hud-hint  { font-size: .75rem; color: var(--ash-dim); margin-top: .5rem; }

/* --- Drawer (desktop: right panel; <54rem: bottom sheet) --- */
#project-modal {
  position: fixed; z-index: 20; display: block;
  top: 0; right: 0; width: min(28rem, 100vw); height: 100dvh; overflow-y: auto;
  padding: 3rem 2rem; background: rgba(12, 13, 14, .94);
  border-left: 1px solid var(--line); backdrop-filter: blur(20px);
  transform: translateX(100%); visibility: hidden;
  transition: transform .6s cubic-bezier(.16, 1, .3, 1), visibility 0s .6s;
}
#project-modal.is-open { transform: none; visibility: visible; transition: transform .6s cubic-bezier(.16, 1, .3, 1); }
#project-modal[hidden] { display: none; }
@media (max-width: 53.999rem) {
  #project-modal {
    top: auto; bottom: 0; width: 100%; height: min(70dvh, 34rem);
    border-left: 0; border-top: 1px solid var(--line);
    border-radius: 1rem 1rem 0 0; transform: translateY(100%);
    padding-bottom: calc(2rem + env(safe-area-inset-bottom));
  }
  #project-modal.is-open { transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  #project-modal, #project-modal.is-open { transition: none; }
}
```

> Because `.gallery` is `display:none` in 3D mode, `#work` anchor must map to the hallway: in 3D mode the **Work** link scrolls to `#hallway-track`. Handle in `nav.js` (swap target when `data-view="3d"`).

### Acceptance criteria
- With `data-view` unset: page looks and behaves exactly like Phase 2.
- With `document.documentElement.dataset.view = '3d'` set manually in DevTools: gallery hides, a tall empty runway appears, HUD and canvas container exist (canvas is blank until Phase 4).

---

## Phase 4 — Three.js scene & hallway

**Goal:** a lit, fogged corridor that renders at 60 fps. **Time:** 6–8 h (including tuning).

### 4.1 Capability detection (`src/hallway/capability.js`)

```js
export function detect() {
  const mq = (q) => window.matchMedia(q).matches;
  const reducedMotion = mq('(prefers-reduced-motion: reduce)');
  const saveData = !!navigator.connection?.saveData;
  const coarse = mq('(pointer: coarse)');
  const narrow = mq('(max-width: 767px)');           // Decision D4
  const mem = navigator.deviceMemory ?? 4;
  const cores = navigator.hardwareConcurrency ?? 4;

  let webgl = false;
  try {
    const c = document.createElement('canvas');
    webgl = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { /* ignore */ }

  const saved = localStorage.getItem('view');        // 'ready-to-wrap in try/catch in production'
  const eligible = webgl && !reducedMotion && !saveData && !narrow;
  const quality = (coarse || mem <= 2 || cores <= 4) ? 'low' : 'high';

  return { eligible, webgl, reducedMotion, saveData, narrow, quality, saved };
}
```
Wrap `localStorage` access in `try/catch` (private mode can throw).

**Decision logic (`main.js`):**
1. `saved === '2d'` → 2D.
2. `saved === '3d'` and `webgl` → 3D even if narrow (user chose it).
3. otherwise `eligible ? '3d' : '2d'`.

### 4.2 Stage (`src/hallway/stage.js`)

```js
import * as THREE from 'three';

export function createStage(canvas, quality) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: quality === 'high', powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;          // E9
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = quality === 'high';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c0d0e);
  scene.fog = new THREE.FogExp2(0x0c0d0e, 0.035);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);

  let dprCap = quality === 'high' ? 2 : 1.25;
  let dpr = Math.min(window.devicePixelRatio || 1, dprCap);

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);                           // CSS controls canvas size
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();

  return {
    renderer, scene, camera, resize,
    getDpr: () => dpr,
    setDpr(v) { dpr = Math.max(1, Math.min(v, dprCap)); resize(); },
  };
}
```

### 4.3 Hallway (`src/hallway/hallway.js`)

Dimensions from the guide, corrected for E11 and E20:

```js
import * as THREE from 'three';

export const HALL = { width: 10, height: 6, length: 80, zFront: 5 };  // spans z = +5 … −75
export const zBack = HALL.zFront - HALL.length;                        // −75

export function buildHallway(scene, quality) {
  const g = new THREE.Group();
  const cz = HALL.zFront - HALL.length / 2;                            // centre z = −35

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.85, metalness: 0.1 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x14171a, roughness: 0.3, metalness: 0.4 });
  const glowMat  = new THREE.MeshStandardMaterial({
    color: 0x6c8ea4, emissive: 0x6c8ea4, emissiveIntensity: 1.6, roughness: 1, metalness: 0,
  });

  // Floor / ceiling
  const flat = new THREE.PlaneGeometry(HALL.width, HALL.length);
  const floor = new THREE.Mesh(flat, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -HALL.height / 2, cz);
  floor.receiveShadow = true;
  const ceiling = new THREE.Mesh(flat, wallMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, HALL.height / 2, cz);

  // Side walls
  const side = new THREE.PlaneGeometry(HALL.length, HALL.height);
  const left = new THREE.Mesh(side, wallMat);
  left.rotation.y = Math.PI / 2;
  left.position.set(-HALL.width / 2, 0, cz);
  left.receiveShadow = true;
  const right = new THREE.Mesh(side, wallMat);
  right.rotation.y = -Math.PI / 2;
  right.position.set(HALL.width / 2, 0, cz);
  right.receiveShadow = true;

  // End walls (E11): far end faces +z, entrance end faces −z
  const cap = new THREE.PlaneGeometry(HALL.width, HALL.height);
  const endWall = new THREE.Mesh(cap, wallMat);
  endWall.position.set(0, 0, zBack);
  const backWall = new THREE.Mesh(cap, wallMat);
  backWall.rotation.y = Math.PI;
  backWall.position.set(0, 0, HALL.zFront);

  g.add(floor, ceiling, left, right, endWall, backWall);

  // Emissive ceiling strips + baseboard glow (E20)
  const stripGeo = new THREE.BoxGeometry(0.08, 0.04, HALL.length);
  for (const x of [-1.6, 1.6]) {
    const s = new THREE.Mesh(stripGeo, glowMat);
    s.position.set(x, HALL.height / 2 - 0.03, cz);
    g.add(s);
  }
  const baseGeo = new THREE.BoxGeometry(0.04, 0.05, HALL.length);
  for (const x of [-HALL.width / 2 + 0.03, HALL.width / 2 - 0.03]) {
    const b = new THREE.Mesh(baseGeo, glowMat);
    b.position.set(x, -HALL.height / 2 + 0.06, cz);
    g.add(b);
  }

  // Lights
  scene.add(new THREE.AmbientLight(0x1b2228, 0.8));
  const fill = new THREE.DirectionalLight(0x6c8ea4, 0.5);
  fill.position.set(0, 10, -30);
  scene.add(fill);

  scene.add(g);
  return { group: g, materials: [wallMat, floorMat, glowMat] };
}
```

### Tuning notes
- With r160 physical lights, if the hall looks pitch-black, raise `AmbientLight` intensity (≈ 1.2–2.0) and strip `emissiveIntensity`; if washed out, lower `toneMappingExposure`.
- Fog density: `0.035` ≈ 33 % visibility at 30 units. Try `0.025–0.04`.

### Acceptance criteria
- Static camera at `(0, 0, 5)` looking down −z shows a dark slate corridor with two glowing cyan ceiling strips and baseboard lines, closed by an end wall in fog.
- 60 fps on a mid laptop; no console warnings; canvas resizes without stretching.

---

## Phase 5 — Posters, frames & spotlights

**Goal:** three framed posters on alternating walls, each lit, textured with correct colour and aspect. **Time:** 4–5 h.

### 5.1 `src/hallway/posters.js`

```js
import * as THREE from 'three';
import { PROJECTS } from '../data/projects.js';
import { HALL } from './hallway.js';

export const POSTER = { w: 3.2, h: 4.5, frame: 0.15, depth: 0.1 };

export function buildPosters(scene, renderer, quality, onProgress) {
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_u, loaded, total) => onProgress?.(loaded / total);
  const loader = new THREE.TextureLoader(manager);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x22262b, roughness: 0.2, metalness: 0.8,
    emissive: 0x6c8ea4, emissiveIntensity: 0,           // hover glow
  });

  const posters = PROJECTS.map((project) => {
    const group = new THREE.Group();

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(POSTER.w + POSTER.frame, POSTER.h + POSTER.frame, POSTER.depth),
      frameMat.clone(),
    );

    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.4,
      emissive: 0xffffff, emissiveIntensity: 0,          // slight brighten on hover
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(POSTER.w, POSTER.h), mat);
    plane.position.z = POSTER.depth / 2 + 0.005;

    group.add(frame, plane);

    // Place on wall
    const left = project.wallSide === 'left';
    const x = left ? -HALL.width / 2 + 0.1 : HALL.width / 2 - 0.1;
    group.position.set(x, 0, project.z);
    group.rotation.y = left ? Math.PI / 2 : -Math.PI / 2;
    const normal = new THREE.Vector3(left ? 1 : -1, 0, 0);   // direction the poster faces

    // Textures
    const poster = { project, group, frame, plane, mat, normal, variant: 'base', aspect: POSTER.w / POSTER.h };

    function applyTexture(url, cb) {
      loader.load(url, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;           // E9
        tex.anisotropy = maxAniso;
        mat.map = tex;
        mat.emissiveMap = tex;
        mat.needsUpdate = true;

        // E12: fit plane to image aspect, keep height fixed
        const img = tex.image;
        const aspect = img.width / img.height;
        poster.aspect = aspect;
        plane.scale.x = (aspect * POSTER.h) / POSTER.w;
        frame.scale.x = plane.scale.x;
        cb?.(tex);
      });
    }
    poster.applyTexture = applyTexture;
    applyTexture(project.tex.base);
    poster.preloadAlt = () => loader.load(project.tex.alt, (t) => { t.colorSpace = THREE.SRGBColorSpace; poster.altTex = t; });

    // Pickable meshes carry a back-reference (E1)
    frame.userData.poster = poster;
    plane.userData.poster = poster;

    // Spotlight
    const spot = new THREE.SpotLight(0xf5f7fa, quality === 'high' ? 90 : 70, 14, Math.PI / 5, 0.5, 2);
    spot.position.set(x * 0.55, HALL.height / 2 - 0.4, project.z);
    spot.target = group;
    if (quality === 'high') {
      spot.castShadow = true;
      spot.shadow.mapSize.set(512, 512);
      spot.shadow.bias = -0.0005;
      frame.castShadow = true;
    }
    scene.add(group, spot, spot.target);

    poster.spot = spot;
    return poster;
  });

  const pickables = posters.flatMap((p) => [p.plane, p.frame]);
  return { posters, pickables, manager };
}

/** Distance from the wall at which a poster fills the view (E: avoids hard-coded 4.2) */
export function fitDistance(poster, camera, margin = 1.25) {
  const h = POSTER.h * margin, w = POSTER.w * poster.group.children[1].scale.x * margin;
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  return Math.max(h / 2 / Math.tan(vFov / 2), w / 2 / Math.tan(hFov / 2));
}
```

### 5.2 Hi-res swap & variants (used in Phase 7)
- On inspect start: `poster.applyTexture(project.tex[variant === 'base' ? 'baseHi' : 'altHi'])`.
- On inspect end: swap back to the 1024 version and `dispose()` the 2048 texture to free VRAM.
- Variant switch: crossfade by tweening `mat.emissiveIntensity` or simply swap `mat.map` (simpler, instant), then optionally GSAP a short `opacity`-style dip.

### Tuning notes
- `spot.intensity`: if posters look flat/dark raise to 120–200; if blown out, drop to 40–60.
- Spot `angle` π/5 (36°) with `penumbra` 0.5 gives a soft pool on the wall; adjust until the pool covers the poster with a falloff onto the wall.
- **Do not** leave `castShadow` on in `low` tier (E13).

### Acceptance criteria
- Three posters visible on correct walls, correctly oriented (readable, not mirrored).
- Colours match the source images (sRGB check against the PNG).
- No stretched images; Ferro Coffee shows with its true aspect.
- Each poster is visibly spot-lit, with a soft pool of light on the wall.

---

## Phase 6 — Scroll → camera rig

**Goal:** smooth, stop-and-go walk down the hallway; a single owner of the camera pose. **Time:** 4–5 h.

### 6.1 Concept
- **Path:** an array of z stops: entrance, then each poster's z **+ 4** (so you pause slightly before it, seeing it at a flattering oblique angle), then an end stop. Between stops, use `power2.inOut` easing so velocity is zero at each stop (the "gallery pause" feel).
- **Pose:** one plain object `{x,y,z, lx,ly,lz, sway, shift}` is the only thing that moves the camera. Scroll writes it **only in `scroll` mode**; zoom tweens write it in other modes (fixes E4/E5).
- **Smoothing:** Lenis handles input smoothing; we add one critically-damped lerp on progress (fixes E15).

### 6.2 `src/hallway/rig.js`

```js
import * as THREE from 'three';
import { gsap } from 'gsap';
import { PROJECTS } from '../data/projects.js';
import { fitDistance } from './posters.js';

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// Stops: [entrance, posterZ+4 …, end]
export const STOPS_Z = [5, ...PROJECTS.map((p) => p.z + 4), PROJECTS.at(-1).z - 10];
export const SEGMENTS = STOPS_Z.length - 1;
export const stopProgress = (i) => (i + 1) / SEGMENTS;  // progress at project i's stop

export function pathZ(p) {
  const c = Math.min(Math.max(p, 0), 1);
  const f = c * SEGMENTS;
  const i = Math.min(Math.floor(f), SEGMENTS - 1);
  const t = f - i;
  return STOPS_Z[i] + (STOPS_Z[i + 1] - STOPS_Z[i]) * easeInOut(t);
}

export function createRig(camera, { onModeChange } = {}) {
  const pose = { x: 0, y: 0, z: STOPS_Z[0], lx: 0, ly: 0, lz: STOPS_Z[0] - 10, sway: 1, shift: 0 };
  const mouse = { x: 0, y: 0 };
  const sway = { x: 0, y: 0 };
  let mode = 'scroll';                       // 'scroll' | 'tween' | 'inspect'
  let target = 0;                            // raw progress from scroll
  let smooth = 0;                            // damped progress

  const setMode = (m) => { mode = m; onModeChange?.(m); };

  function scrollPose(p) {
    const z = pathZ(p);
    return { x: 0, y: 0, z, lx: 0, ly: 0, lz: z - 10 };
  }

  function update(dt) {
    if (mode === 'scroll') {
      smooth += (target - smooth) * (1 - Math.exp(-dt * 9));   // frame-rate independent
      Object.assign(pose, scrollPose(smooth));
    }
    sway.x += (mouse.x * 0.3 - sway.x) * 0.05;
    sway.y += (mouse.y * 0.3 - sway.y) * 0.05;

    camera.position.set(pose.x + sway.x * pose.sway, pose.y + sway.y * pose.sway, pose.z);
    camera.lookAt(pose.lx, pose.ly, pose.lz);

    // Shift the rendered image so the poster stays centred beside the drawer
    const w = window.innerWidth, h = window.innerHeight;
    if (Math.abs(pose.shift) > 0.5) camera.setViewOffset(w, h, pose.shift, 0, w, h);
    else camera.clearViewOffset();
  }

  function zoomTo(poster, { onArrive } = {}) {
    if (mode === 'tween') return;
    const wasScroll = mode === 'scroll';
    setMode('tween');

    const dist = fitDistance(poster, camera);
    const p = poster.group.position;
    const dest = p.clone().addScaledVector(poster.normal, dist);

    gsap.to(pose, {
      x: dest.x, y: dest.y, z: dest.z, lx: p.x, ly: p.y, lz: p.z,
      sway: 0.12, duration: 1.7, ease: 'power3.inOut',
      onComplete: () => { setMode('inspect'); onArrive?.(poster, wasScroll); },
    });
  }

  function release({ onDone, progress } = {}) {
    if (mode !== 'inspect') return;
    setMode('tween');
    if (progress != null) { target = progress; smooth = progress; }   // sit exactly on that stop
    const back = scrollPose(smooth);
    gsap.to(pose, {
      ...back, sway: 1, shift: 0, duration: 1.3, ease: 'power3.inOut',
      onComplete: () => { setMode('scroll'); onDone?.(); },
    });
  }

  return {
    pose, update, zoomTo, release,
    get mode() { return mode; },
    setProgress(p) { target = p; },
    jumpTo(p) { target = smooth = p; },
    setMouse(nx, ny) { mouse.x = nx; mouse.y = -ny; },
    setShift(px, d = 0.6) { gsap.to(pose, { shift: px, duration: d, ease: 'power3.out' }); },
  };
}
```

### 6.3 `src/hallway/scroll.js` (Lenis + ScrollTrigger on one ticker)

```js
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

export function createScroll(onProgress) {
  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);

  const tick = (t) => lenis.raf(t * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  const st = ScrollTrigger.create({
    trigger: '#hallway-track', start: 'top top', end: 'bottom bottom',
    onUpdate: (self) => onProgress(self.progress),
    onRefresh: (self) => onProgress(self.progress),
  });

  return {
    lenis, st,
    lock: () => lenis.stop(),
    unlock: () => lenis.start(),
    toProgress(p) {                        // jump scroll bar to progress p of the track
      const y = st.start + (st.end - st.start) * p;
      lenis.scrollTo(y, { immediate: true, force: true });
    },
    destroy() { gsap.ticker.remove(tick); st.kill(); lenis.destroy(); },
  };
}
```
> `scrub` is intentionally **not** used (E15). The rig's damped lerp is the only smoothing on top of Lenis.

### Acceptance criteria
- Scrolling moves the camera down the hall with a pause near each poster; scrolling back reverses cleanly.
- No jitter between Lenis and the render loop (single ticker).
- The camera never passes through walls; the final stop shows the end wall without large empty fog.
- Hero scrolls away normally; camera stays at the entrance while the hero is on screen.

---

## Phase 7 — Interaction (hover, click-to-zoom, drawer)

**Goal:** poster picking that works for mouse **and** touch, with a keyboard-accessible drawer. **Time:** 6–8 h.

### 7.1 Picking & hover (`interaction.js`)

```js
import * as THREE from 'three';
import { gsap } from 'gsap';

export function createInteraction({ container, camera, pickables, rig, onOpen }) {
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered = null;

  const pick = (cx, cy) => {
    ndc.set((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);   // E6
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit ? hit.object.userData.poster : null;                                   // E1
  };

  const setHover = (p) => {
    if (p === hovered) return;
    if (hovered) {
      gsap.to(hovered.mat, { emissiveIntensity: 0, duration: 0.3 });
      gsap.to(hovered.frame.material, { emissiveIntensity: 0, duration: 0.3 });
    }
    hovered = p;
    container.style.cursor = p ? 'pointer' : '';
    if (p) {
      gsap.to(p.mat, { emissiveIntensity: 0.18, duration: 0.3 });
      gsap.to(p.frame.material, { emissiveIntensity: 0.7, duration: 0.3 });
    }
  };

  const onMove = (e) => {
    rig.setMouse((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    if (e.pointerType !== 'mouse' || rig.mode !== 'scroll') return;
    setHover(pick(e.clientX, e.clientY));
  };

  let down = null;
  const onDown = (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; };
  const onUp = (e) => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const dt = performance.now() - down.t;
    down = null;
    if (moved > 8 || dt > 450 || rig.mode !== 'scroll') return;                       // E7
    const p = pick(e.clientX, e.clientY);
    if (p) onOpen(p.project.id);
  };

  container.addEventListener('pointermove', onMove);
  container.addEventListener('pointerdown', onDown);
  container.addEventListener('pointerup', onUp);
  container.addEventListener('pointerleave', () => setHover(null));

  return {
    clearHover: () => setHover(null),
    destroy() {
      container.removeEventListener('pointermove', onMove);
      container.removeEventListener('pointerdown', onDown);
      container.removeEventListener('pointerup', onUp);
    },
  };
}
```

> The `#canvas-container` is `position:fixed; z-index:1` and receives pointer events, but the **hero** (z-index 2) overlays it until scrolled off, so hover/click cannot reach the canvas through the hero. When the hero is gone, nothing covers the canvas except the HUD (`pointer-events:none`).

### 7.2 Open / close flow (`app.js` excerpt)

```js
function openProject(id) {
  const poster = posters.find((p) => p.project.id === id);
  if (!poster || rig.mode === 'tween') return;

  const first = rig.mode === 'scroll';
  if (first) { scroll.lock(); interaction.clearHover(); }

  rig.zoomTo(poster, {
    onArrive: () => {
      poster.applyTexture(poster.project.tex[poster.variant === 'base' ? 'baseHi' : 'altHi']);
      drawer.open(poster.project, { returnFocusTo: lastOpener });
      if (isDesktop()) rig.setShift(drawerWidthPx() / 2);       // keep poster centred in the free area
      history.pushState({ project: id }, '', `#${id}`);
    },
  });
}

function closeProject() {
  const i = current.index;
  drawer.close();
  rig.setShift(0, 0.4);
  rig.release({
    progress: stopProgress(i),
    onDone: () => { scroll.toProgress(stopProgress(i)); scroll.unlock(); },
  });
  history.pushState({}, '', location.pathname + location.search);
}
window.addEventListener('popstate', () => { if (rig.mode === 'inspect') closeProject(); });
```
Prev/Next from the drawer calls `openProject(neighbourId)` while `rig.mode === 'inspect'`. Make `zoomTo` accept `mode==='inspect'` as a valid start (change the guard to `if (mode === 'tween') return;`, which is already the case) and update `current.index`.

**Deep links:** on load, if `location.hash` matches a project id, jump to `stopProgress(i)` with `scroll.toProgress`, then call `openProject` after the loader finishes. This also makes projects shareable.

### 7.3 Drawer (`drawer.js`)

```js
export function createDrawer(el, projects) {
  const $ = (id) => el.querySelector(id);
  const closeBtn = $('#modal-close-btn');
  let opener = null;

  function fill(p) {
    $('#modal-num').textContent = p.num;
    $('#modal-title').textContent = p.title;
    $('#modal-cat').textContent = p.category;
    $('#modal-desc').textContent = p.desc;
    $('#modal-year').textContent = String(p.year);
    $('#modal-role').textContent = p.role;
    $('#modal-deliverables').textContent = p.deliverables.join(' · ');
    const tags = $('#modal-tags'); tags.replaceChildren(...p.tags.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
    el.querySelector('[data-variant="base"]').textContent = p.variantLabels.base;
    el.querySelector('[data-variant="alt"]').textContent = p.variantLabels.alt;
  }

  function trap(e) {
    if (e.key === 'Escape') { e.preventDefault(); api.onRequestClose?.(); return; }
    if (e.key !== 'Tab') return;
    const f = [...el.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])')].filter((n) => !n.disabled);
    const first = f[0], last = f.at(-1);
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  const api = {
    onRequestClose: null,
    open(p, { returnFocusTo } = {}) {
      opener = returnFocusTo || document.activeElement;
      fill(p);
      el.hidden = false; el.inert = false;
      requestAnimationFrame(() => el.classList.add('is-open'));
      closeBtn.focus({ preventScroll: true });
      document.addEventListener('keydown', trap);
      document.querySelector('.site-header').inert = true;       // everything outside = inert
    },
    close() {
      el.classList.remove('is-open'); el.inert = true;
      document.removeEventListener('keydown', trap);
      document.querySelector('.site-header').inert = false;
      setTimeout(() => { el.hidden = true; }, 650);
      opener?.focus?.({ preventScroll: true });
    },
  };
  closeBtn.addEventListener('click', () => api.onRequestClose?.());
  return api;
}
```

### 7.4 Variant switch (replaces the drag slider in 3D — Decision D6)
- Buttons `[data-variant]` toggle `aria-pressed` and call `poster.applyTexture(url)` with the `base`/`alt` (hi-res) URL; set `poster.variant`.
- Keep your existing slider for the 2D view.

### Acceptance criteria
- Mouse hover: pointer cursor + poster brightens + frame glows cyan. Move away: reverts.
- Click (mouse) and tap (touch) on a poster flies to it in ≈ 1.7 s; drawer slides in; the poster is not hidden behind the drawer.
- Drag-scrolling on touch over a poster does **not** open it.
- Escape, close button, and browser Back all close; camera returns to the same stop; scroll position matches.
- Prev/Next travel between posters without returning to the hallway.
- `#nightpulse` in the URL opens that project on load.
- Focus moves into the drawer on open and returns to the opener on close; Tab cannot escape the drawer.

---

## Phase 8 — HUD & overlay sync

**Goal:** the counter and title follow the camera; hero fades; progress bar reflects the walk. **Time:** 3 h.

### Tasks
1. **Active project index:** `const i = Math.round(progress * SEGMENTS) - 1;` clamp to `[0, n-1]`; show `—` before the first stop and after the last.
2. Update `#hud-num` / `#hud-title` only when `i` changes; animate with a 250 ms GSAP fade/translate (skip when `prefers-reduced-motion`).
3. **Hero→corridor handoff:** since the hero scrolls away naturally, add a gentle `opacity`/`translateY` on `.hero-content` tied to the first 80 vh of scroll using ScrollTrigger (`scrub: true`), and slowly dolly the camera from `z = 5` to `z = 4` during this time for a sense of entering.
4. Reuse `.scroll-progress`: in 3D mode compute from `#hallway-track` progress rather than document height.
5. **Scroll hint:** show "Scroll to walk · Click a poster to inspect" at the first stop only; hide after the first user scroll (set flag in `sessionStorage`, in try/catch).
6. **Loader:** full-screen overlay with percentage using `LoadingManager` progress (Phase 5). Remove once the first frame has rendered; add a 6 s timeout that falls back to 2D if textures fail.

### Acceptance criteria
- Counter reads `01 / 03` at the first stop, `02 / 03` at the second, etc. with no flicker between stops.
- Loader never hangs; failure falls back to 2D with a polite message.

---

## Phase 9 — 2D Index fallback & view toggle

**Goal:** the guide's "alternate structured view", reusing the page you already built. **Time:** 3–4 h.

### 9.1 Boot (`src/main.js`)

```js
import './styles/tokens.css';
import './styles/base.css';
import './styles/site.css';
import './styles/hallway.css';
import { initSite } from './site/index.js';       // nav, hero intro, comparison sliders (2D)
import { detect } from './hallway/capability.js';

const root = document.documentElement;
const caps = detect();
let hall = null;

function decide() {
  if (caps.saved === '2d') return '2d';
  if (caps.saved === '3d' && caps.webgl) return '3d';
  return caps.eligible ? '3d' : '2d';
}

async function setView(v, { persist = false } = {}) {
  if (v === '3d' && hall) return;
  if (v === '2d' && hall) { hall.stop(); hall = null; }
  root.dataset.view = v;
  const btn = document.getElementById('toggle-view-btn');
  btn.setAttribute('aria-pressed', String(v === '2d'));
  btn.querySelector('.view-label').textContent = v === '3d' ? 'Index view' : '3D view';
  if (persist) { try { localStorage.setItem('view', v); } catch {} }

  if (v === '3d') {
    try {
      const { start } = await import('./hallway/app.js');   // Three.js is only fetched here
      hall = await start({ quality: caps.quality, onFail: () => setView('2d') });
    } catch (err) {
      console.warn('3D failed, using Index view', err);
      setView('2d');
    }
  }
  window.scrollTo(0, 0);
}

initSite();
document.getElementById('toggle-view-btn').addEventListener('click', () =>
  setView(root.dataset.view === '3d' ? '2d' : '3d', { persist: true }));
setView(decide());
```

### 9.2 Teardown (`dispose.js`) — required when switching 3D → 2D

```js
export function disposeScene(scene, renderer) {
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    mats.forEach((m) => {
      for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose();
      m.dispose();
    });
  });
  renderer.dispose();
  renderer.forceContextLoss?.();
}
```
`start()` returns `{ stop }` which removes the `gsap.ticker` callbacks, listeners, `lenis.destroy()`, ScrollTrigger kill, and calls `disposeScene`.

### 9.3 Existing 2D logic adjustments
- Gate `hero.inert` and the progress bar logic by `root.dataset.view === '2d'`.
- In 3D mode the **Work** link should scroll to `#hallway-track` (use Lenis `scrollTo`).
- The comparison slider stays for 2D. In 3D, the drawer's variant buttons replace it.

### Acceptance criteria
- Toggle works both ways repeatedly with no console errors and no memory growth (check DevTools Memory: geometries/textures counts via `renderer.info`).
- On a phone or with reduced-motion on, the page loads as the original 2D page and **never downloads** Three.js (check Network tab).
- `localStorage.view` persists the choice; the toggle label always reflects the opposite action.

---

## Phase 10 — Accessibility

**Goal:** a 3D experience that does not exclude anyone. **Time:** 4 h.

| Area | Requirement | Implementation |
|---|---|---|
| Canvas | Decorative | `aria-hidden="true"` on `#canvas-container` (done in markup) |
| Equivalent content | Screen reader and keyboard users get every project | `#sr-projects` list built from `PROJECTS`; each button calls `openProject(id)`; visible on focus (`.visually-hidden:focus-within` reveal) |
| Keyboard walk | Arrow/PageUp/PageDown move between stops | `keydown` on `document`: `ArrowDown/PageDown/Space` → next stop, `ArrowUp/PageUp` → previous, `Enter` on a focused stop opens it. Use `scroll.lenis.scrollTo(stopY)` |
| Drawer | Proper dialog | `role="dialog"`, `aria-modal`, labelled; focus trap; Escape; focus return (Phase 7) |
| Reduced motion | No flying camera | `prefers-reduced-motion: reduce` → default to 2D; if 3D is chosen manually, use `duration: 0` tweens and disable sway/parallax |
| Skip link | Bypass the runway | Skip link target `#main`; add "Switch to Index view" as the **second** focusable element in 3D mode |
| Live region | Announce stop changes | `<div class="visually-hidden" aria-live="polite" id="hud-live">` updated with "Project 2 of 3: Ember & Ash" on stop change |
| Contrast | AA | HUD text on dark canvas: verify; add subtle text-shadow/gradient behind HUD |
| Touch targets | ≥ 44 px | Already set globally (`min-block-size: 2.75rem`); apply to drawer buttons |
| Zoom/reflow | 200 % zoom usable | Drawer becomes bottom sheet < 54 rem; test at 400 % |
| Flashing | None | Fog/lighting transitions are slow; no flashes |

### Acceptance criteria
- Complete the whole site with keyboard only, in both views.
- NVDA/VoiceOver: can list the projects, open one, hear its details, and close.
- Lighthouse a11y ≥ 95 in both views; axe DevTools shows no serious issues.

---

## Phase 11 — Performance

**Goal:** fast first paint, steady frame rate, low memory. **Time:** 3–4 h.

### Budgets
| Metric | Target |
|---|---|
| 2D view LCP (mobile, 4G) | ≤ 2.5 s |
| JS before 3D (gzip) | ≤ 60 KB |
| 3D chunk (three + app, gzip) | ≤ 200 KB (use named imports; Vite tree-shakes) |
| Textures at start | ≤ 1 MB total |
| Frame time | ≤ 16.7 ms median, 95th ≤ 25 ms on a 2019 mid laptop |
| CLS | < 0.05 |

### Tasks
1. **Render loop on `gsap.ticker`** (same loop as Lenis): `gsap.ticker.add((time, delta) => { rig.update(delta / 1000); renderer.render(scene, camera); })`.
2. **Pause when hidden:** `document.addEventListener('visibilitychange', () => document.hidden ? gsap.ticker.sleep() : gsap.ticker.wake())`.
3. **Adaptive DPR:**
   ```js
   let acc = 0, n = 0;
   function watch(dtSec) {
     acc += dtSec; n++;
     if (n === 90) {
       const avg = acc / n;
       if (avg > 1 / 40) stage.setDpr(stage.getDpr() - 0.25);   // slower than 40 fps → drop resolution
       acc = 0; n = 0;
     }
   }
   ```
4. **Quality tiers:** `high` = antialias, DPR ≤ 2, spot shadows, 512 px shadow maps; `low` = no shadows, DPR ≤ 1.25, no antialias, fog on.
5. **Lazy/dynamic loading:** `import()` of the hallway (Phase 9); `modulepreload` the chunk when the user hovers the "3D view" toggle.
6. **Texture strategy:** 1024 at start; 2048 on inspect; dispose 2048 on close (Phase 5.2).
7. **Idle rendering (optional):** when `rig.mode==='scroll'`, no tween running, no pointer movement and scroll velocity ≈ 0 for 2 s, drop to 30 fps or render on demand.
8. **Context loss:** listen for `webglcontextlost` → `preventDefault()`, then fall back to 2D with a message; on `webglcontextrestored` re-offer 3D.
9. **KTX2 (optional):** only if VRAM becomes a problem. Use `KTX2Loader` with Basis transcoder files copied from `three/examples/jsm/libs/basis/` into `public/basis/`; `loader.setTranscoderPath('./basis/').detectSupport(renderer)`.
10. **Fonts:** keep `display=swap`; preload the Anton file used above the fold; subset if possible.
11. **Images (2D):** `srcset`, `sizes`, `decoding="async"`, `fetchpriority="high"` on the hero portrait only.
12. **Measure:** `renderer.info.render.calls` (aim ≲ 40), `renderer.info.memory.textures`, Chrome Performance panel.

### Acceptance criteria
- Budgets met; Lighthouse performance (2D mobile) ≥ baseline + 10 points.
- Chrome's FPS meter holds ~60 on desktop and ≥ 30 on a throttled 4× CPU profile in `low`.

---

## Phase 12 — Polish (optional upgrades)

Pick as time allows; each is independent.

1. **Floor reflections (E10).** Cheapest: duplicate the three poster groups into a `reflectGroup` with `scale.y = -1` positioned at the floor plane, render them dimmer, and make the floor semi-transparent (`transparent: true, opacity: 0.82`). Higher fidelity: `three/addons/objects/Reflector.js` at half resolution (costly; `high` tier only).
2. **Volumetric light cones:** add a cone mesh (`ConeGeometry`) per spotlight with an additive, low-opacity gradient material for the dust-in-light feel.
3. **Post-processing:** `EffectComposer` + subtle `UnrealBloomPass` (strength ≈ 0.25) to make cyan strips glow, plus a vignette/film grain echoing your site's `.grain` layer. `high` tier only.
4. **Concrete texture:** a tileable normal/roughness map for walls (grayscale, 512 px, `repeat.set(8, 1)`).
5. **Camera feel:** tiny roll/FOV change during fast scrolls (`fov = 60 + velocity * k`), clamped.
6. **Ambient audio:** off by default; toggle in header; never autoplay.
7. **Mobile 3D (Decision D4b):** enable on `quality==='high'` phones after testing, with 1 DPR, no shadows, bottom-sheet drawer.
8. **More rooms:** side alcoves for "About" and "Contact", reached via the end stop.
9. **`prefers-color-scheme: light`:** not recommended (the identity is dark). Keep `color-scheme: dark`.
10. **R3F migration:** only if the project becomes a React app; not needed now.

---

## Phase 13 — QA, SEO, deploy

### 13.1 Test matrix

| Dimension | Cases |
|---|---|
| Browsers | Chrome, Edge, Firefox, Safari (macOS), iOS Safari, Chrome Android |
| Devices | 1080p laptop, 4K display (DPR 2+), mid Android phone, iPhone, iPad |
| Inputs | Mouse wheel, trackpad inertia, touch swipe, keyboard, screen reader |
| Conditions | Reduced motion, Save-Data, WebGL disabled (`chrome://flags`), CPU 6× slowdown, offline after load |
| Edge cases | Resize while zoomed, rotate device, back/forward while drawer open, deep link `#ferro-coffee`, tab hidden/shown, context loss, toggle view 10× |

### 13.2 Functional checklist
- [ ] Scroll stops at all 3 posters; reverse scroll works
- [ ] Hover, click, tap all open the correct project
- [ ] Zoom framing correct on 16:9, 4:3, ultrawide, portrait
- [ ] Drawer: Esc, close, Back button, Prev/Next, variant switch
- [ ] Hi-res texture swap visible, low-res restored after close
- [ ] Toggle persists; 2D view fully functional (sliders, nav, scramble)
- [ ] No console errors/warnings; no 404s
- [ ] Memory stable after 20 open/close cycles

### 13.3 SEO & sharing (currently missing)
- `<meta name="description" content="Aaman Butt — graphic designer…">`.
- Open Graph + Twitter card with a 1200 × 630 cold-palette preview image.
- `<link rel="canonical">`.
- JSON-LD:
  ```html
  <script type="application/ld+json">
  {"@context":"https://schema.org","@type":"Person","name":"Aaman Butt","jobTitle":"Graphic Designer",
   "url":"https://YOUR-DOMAIN/","email":"mailto:muhammadaamanbutt@gmail.com"}
  </script>
  ```
- Each project in the 2D markup should keep real headings and text (already does); this is what search engines index in 3D mode as well, because the 2D DOM still exists (hidden with `display:none`; consider rendering it as `visually-hidden` instead if you want screen readers to also reach it).
- `robots.txt`, `sitemap.xml`, favicon set.

### 13.4 Deploy
- `npm run build` → `dist/`. Host on Netlify, Vercel, Cloudflare Pages or GitHub Pages. `base: './'` in `vite.config.js` supports sub-path hosting.
- Enable gzip/brotli (default on those hosts), long-cache `assets/*` with hashed filenames.
- Test the production build on a real phone over cellular.
- Merge `feat/3d-hallway` → `v2` via PR; tag `v2-3d`.

---

## Master checklist & time estimate

| Phase | Deliverable | Est. hours | Depends on |
|---|---|---|---|
| 0 | Branch, Vite, baseline, refactor single file | 2–3 | — |
| 1 | Optimised textures, `projects.js` | 2–3 | 0 |
| 2 | Cold tokens applied site-wide | 2 | 0 |
| 3 | 3D DOM + CSS view switching | 3 | 0, 2 |
| 4 | Stage + hallway | 6–8 | 3 |
| 5 | Posters, frames, spotlights | 4–5 | 1, 4 |
| 6 | Rig + Lenis/GSAP scroll | 4–5 | 5 |
| 7 | Hover, click-zoom, drawer, deep links | 6–8 | 6 |
| 8 | HUD, loader, hero handoff | 3 | 7 |
| 9 | Fallback + toggle + teardown | 3–4 | 7 |
| 10 | Accessibility pass | 4 | 7, 9 |
| 11 | Performance pass | 3–4 | 9 |
| 12 | Polish (optional) | 4–8 | 11 |
| 13 | QA, SEO, deploy | 3–4 | all |
| **Total** | | **≈ 45–60 h** (MVP through Phase 7 ≈ 25–30 h) | |

**Suggested sprint order:** Sprint 1 = Phases 0–3 (site refactored, cold, ready). Sprint 2 = Phases 4–6 (walk the hallway). Sprint 3 = Phases 7–9 (interaction + fallback). Sprint 4 = Phases 10–13 (quality + launch).

---

## Risk register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Poster images too small/blurry at zoom | Medium | High | Re-export ≥ 2048 px sources (Phase 1) |
| Spotlights look wrong after r155 light changes | High | Medium | Tuning notes in Phases 4–5; expose intensities in one config object |
| Lenis + native smooth scroll conflict | Medium | Medium | Remove `scroll-behavior:smooth` in 3D mode; Lenis CSS (Phase 3) |
| iOS Safari quirks (viewport units, `inert`, WebGL limits) | Medium | Medium | Use `dvh/svh`, test early on real iPhone; `inert` polyfill if needed |
| Low-end GPUs stutter | Medium | High | Quality tiers, adaptive DPR, easy 2D toggle |
| Warm→cold reskin changes the brand feel | Medium | Medium | Tokens make it reversible (D1); screenshot before/after |
| Hero portrait looks wrong over canvas | Medium | Low | Fallback: Decision D3(b), canvas-only intro |
| Scope creep from Phase 12 | High | Medium | Ship MVP first; treat Phase 12 as backlog |
| Content gaps (role, deliverables, credits) | High | Low | `TODO` fields in `projects.js` — fill before launch |

---

## Prompt kit for AI coding assistants

Use these with Claude Code / Copilot one phase at a time. Always attach this file.

1. **Phase 0:** "Read `3D-HALLWAY-ROADMAP.md`. Do Phase 0 only. Set up Vite, split `index.html` into `src/styles/site.css` and `src/site/*.js`, extract the base64 portrait to `public/assets/portrait.webp`. Do not change any visuals. Show me a diff summary."
2. **Phase 2:** "Apply Phase 2: create `tokens.css` with the cold palette and replace every hard-coded warm colour. List each replacement."
3. **Phase 4–5:** "Implement `stage.js`, `hallway.js`, `posters.js` exactly as in the roadmap, with the errata fixes applied. Render a static camera at (0,0,5). Report any API differences you find for three@0.160.0."
4. **Phase 6:** "Implement `rig.js` and `scroll.js` from the roadmap. Do not use ScrollTrigger `scrub`. Verify camera never teleports after zoom/close."
5. **Phase 7:** "Implement `interaction.js` and `drawer.js`. Test touch: swipe must not open posters."
6. **Phase 9–10:** "Implement the view toggle and full teardown, then the accessibility table. Run axe and report."

---

## What I need from you

1. **Decisions D1–D7** (or "use the defaults").
2. **High-resolution source files** (≥ 2048 px long edge) for all six images (`1`, `1.1`, `2`, `2.1`, `3`, `3.1`), or confirmation that the current PNGs are already large.
3. **Project details** for the drawer: your role, deliverables, tools, credits, and (optionally) extra images per project.
4. **Your production domain** (for canonical URL, Open Graph, sitemap).
5. **Mobile policy** (D4): 2D-only at launch, or try a light 3D on phones?
6. Whether to keep **Anton + Space Grotesk** (recommended) or switch to the guide's Inter.

---

*Generated from the Architectural & Technical Implementation Guide and an audit of the current `index.html` (branch `v2`). Library versions and light-unit behaviour reflect three.js r160; re-verify API details against the docs when upgrading.*
