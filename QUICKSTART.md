# QUICK START GUIDE

## Immediate Setup (Do This First)

### 1. Create Directory Structure
```bash
# Windows (PowerShell or CMD)
mkdir public\assets\tex -Force

# Or manually create:
# - public/
# - public/assets/
# - public/assets/tex/
```

### 2. Copy Assets to Public Folder
```bash
# Windows
xcopy assets\*.* public\assets\ /Y

# Or manually copy all files from assets/ to public/assets/
```

### 3. Handle Portrait Image

**Option A - Temporary Placeholder** (Quick start):
```bash
# Windows
copy public\assets\1.png public\assets\portrait.webp
```

**Option B - Proper Image** (Recommended):
- Export your portrait as WebP: 607×1331px, 80% quality
- Save to: `public/assets/portrait.webp`

### 4. Install Dependencies
```bash
npm install
```

### 5. Start Development Server
```bash
npm run dev
```

Then open: **http://localhost:5173**

---

## What You Should See

The site should load with:
- ✅ Hero section with portrait
- ✅ Name scrambling animation (Aaman Butt)
- ✅ Three project posters with comparison sliders
- ✅ Smooth scrolling and interactions
- ✅ Responsive mobile menu

**Everything should look identical to your original site.**

---

## Next Steps (After Testing)

Once the 2D site works:

### Phase 2: Apply Cold Palette
- Update CSS variables to cold color scheme
- Test visual changes

### Phase 3: Add 3D Markup
- Add canvas container
- Add HUD elements
- Add drawer markup

### Phase 4+: Build 3D Hallway
- Implement Three.js scene
- Create hallway geometry
- Add poster frames
- Implement camera controls

---

## Troubleshooting

### "Cannot find module" errors
- Run `npm install` again
- Delete `node_modules` and `package-lock.json`, then `npm install`

### Portrait image not showing
- Check file exists: `public/assets/portrait.webp`
- Use temporary placeholder: `copy public\assets\1.png public\assets\portrait.webp`

### CSS not loading
- Clear browser cache
- Check DevTools console for errors
- Verify `src/styles/site.css` exists

### Build fails
- Ensure Node.js 18+ is installed
- Check all files are in correct locations

---

## File Checklist

Before running `npm run dev`, verify:

- [ ] `public/assets/` directory exists
- [ ] Assets copied to `public/assets/`
- [ ] `public/assets/portrait.webp` exists (or placeholder)
- [ ] `node_modules/` exists (after `npm install`)
- [ ] All `src/` files are in place

---

## Development Commands

```bash
# Start dev server with hot reload
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Check for errors (if you add a linter later)
npm run lint
```

---

## Project Status

**Current**: Phase 0 Complete, Phase 1 In Progress  
**Working**: 2D site fully functional  
**Next**: Generate optimized textures, then proceed to 3D implementation  

See `PROGRESS.md` for detailed status and `3D-HALLWAY-ROADMAP.md` for complete implementation plan.
