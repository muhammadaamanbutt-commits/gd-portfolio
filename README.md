# Aaman Butt Portfolio - 3D Hallway Gallery

A progressive enhancement portfolio that transforms from a 2D scrolling gallery into an immersive 3D WebGL hallway experience.

## Quick Start

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Project Structure

```
├── index.html              # Main HTML file (refactored, modular)
├── package.json            # Dependencies and scripts
├── vite.config.js          # Vite build configuration
├── public/
│   └── assets/            # Static assets (images, textures)
│       ├── portrait.webp  # Hero portrait (extracted from base64)
│       ├── logo.png       # Brand logo
│       ├── 1.png, 1.1.png, etc.  # 2D poster images
│       └── tex/           # 3D optimized textures (to be generated)
├── src/
│   ├── main.js            # Main entry point
│   ├── data/
│   │   └── projects.js    # Project data (single source of truth)
│   ├── styles/
│   │   └── site.css       # Extracted CSS from inline styles
│   ├── site/              # 2D view modules
│   │   ├── nav.js         # Navigation & menu
│   │   ├── hero-intro.js  # Name scramble animation
│   │   ├── comparison.js  # Before/after sliders
│   │   └── index-view.js  # Scroll progress & visibility
│   └── hallway/           # 3D modules (to be implemented)
│       ├── app.js
│       ├── capability.js
│       ├── stage.js
│       ├── hallway.js
│       ├── posters.js
│       ├── rig.js
│       ├── scroll.js
│       ├── interaction.js
│       ├── drawer.js
│       └── hud.js
└── 3D-HALLWAY-ROADMAP.md  # Complete implementation guide
```

## Implementation Status

### ✅ Phase 0: Foundation (COMPLETED)
- [x] Vite setup with Three.js, GSAP, Lenis
- [x] CSS extracted to `src/styles/site.css`
- [x] JavaScript modularized into separate files
- [x] Build system configured
- [x] Project data structure created

### 🚧 Phase 1: Asset Pipeline (IN PROGRESS)
- [x] Projects data file created
- [ ] Extract base64 portrait to WebP
- [ ] Generate optimized textures (1024px and 2048px)
- [ ] Create WebP versions with proper compression

### 📋 Upcoming Phases
- Phase 2: Design tokens (cold palette)
- Phase 3: Markup & overlay layer
- Phase 4: Three.js scene & hallway
- Phase 5: Posters, frames & spotlights
- Phase 6: Scroll → camera rig
- Phase 7: Interaction (hover, click, drawer)
- Phase 8: HUD & overlay sync
- Phase 9: 2D/3D view toggle
- Phase 10: Accessibility
- Phase 11: Performance optimization
- Phase 13: QA, SEO, deploy

## Key Features

### Progressive Enhancement
- **Tier 0**: Static HTML (no JS) - accessible content
- **Tier 1**: 2D enhanced view with animations
- **Tier 2**: 3D WebGL hallway (when capable)

### 2D View Features
- Name scrambling animation (accessibility-aware)
- Interactive comparison sliders
- Scroll progress tracking
- Touch-optimized poster visibility

### 3D View Features (Coming)
- WebGL hallway with fog and lighting
- Scroll-driven camera movement
- Click-to-zoom poster inspection
- Smooth transitions with GSAP
- Mobile-responsive fallback

## Browser Support

- **Modern browsers**: Full 3D experience
- **WebGL disabled**: Automatic 2D fallback
- **Reduced motion**: Respects user preferences
- **Mobile**: Optimized 2D experience (3D optional)

## Technologies

- **Build**: Vite 5
- **3D**: Three.js 0.160.0
- **Animation**: GSAP 3.12.5
- **Smooth Scroll**: Lenis 1.x
- **Fonts**: Anton (headings), Space Grotesk (body)

## Design Decisions (from Roadmap)

- **D1**: Cold palette site-wide (reversible via CSS variables)
- **D2**: Vite + npm (not CDN imports)
- **D3**: Keep hero in flow, transparent over canvas
- **D4**: 2D only on mobile at launch
- **D6**: Variant switch in drawer (not drag slider in 3D)
- **D7**: Feature branch `feat/3d-hallway`

## Notes

- Base64 portrait (98KB) needs extraction - see Phase 1
- Assets in `assets/*.png` need optimization for 3D
- Cold palette conflicts with current warm theme - will be addressed in Phase 2
- Complete implementation guide in `3D-HALLWAY-ROADMAP.md`

## Development

The site uses a modular architecture where the 2D view is fully functional and serves as the fallback. The 3D hallway is dynamically imported only when the device supports WebGL and the user hasn't requested reduced motion.

View switching is controlled by `<html data-view="2d|3d">` attribute.

## License

© 2026 Aaman Butt. All rights reserved.
