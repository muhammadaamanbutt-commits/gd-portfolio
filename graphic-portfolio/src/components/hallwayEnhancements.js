import * as THREE from 'three'

/*
 * Additive hallway features. Nothing here replaces or edits the existing
 * scene: every object is added to its own group under `hallway`, and
 * `dispose()` removes it all again.
 *
 *  - soft plaster wall texture + faint maroon-tinted crown / base shading
 *  - slim parchment wall sconces with a dark red light wash
 *  - dark red ceiling downlights
 *  - drifting dark-red dust motes in the light (one Points draw call)
 *  - "Back to start" button on the end wall
 *  - very gentle mouse parallax
 *  - nav pill + hint text that follow the poster you are standing at
 *
 * Colours come from the site palette: ash, parchment, maroon, crimson/red.
 * Everything is unlit or reuses the lights already in the scene, so no extra
 * lights, shadow maps or render passes are added.
 */

const LIGHT_RED = 0x8a0f1c    // lamp tips + downlight cores (dark red)
const GLOW_RED = 0x5c0e16     // additive halos and washes (the site's maroon)

// Mouse sway. Lower = calmer. Set PARALLAX_X / PARALLAX_Y to 0 to turn it off.
const PARALLAX_X = 0.45
const PARALLAX_Y = 0.2
const PARALLAX_EASE = 0.04

const HINTS = {
  start: 'SCROLL TO EXPLORE ↓',
  travel: 'KEEP GOING ↓',
  near: 'SELECT THE FRAMED WORK',
  focused: 'PRESS ESC TO RETURN',
  end: 'END OF THE HALL · BACK TO START ↑',
}

export function addHallwayEnhancements({
  renderer,
  camera,
  lookTarget,
  hallway,
  section,
  posters,
  dims,
  glowTexture,
  wallMaterial,
  isFocused = () => false,
}) {
  const { width: W, height: H, length: L, centerZ } = dims
  const half = W / 2
  const root = new THREE.Group()
  root.name = 'hallway-enhancements'
  hallway.add(root)

  const geometries = []
  const materials = []
  const textures = []
  const track = (list, item) => { list.push(item); return item }
  const geo = g => track(geometries, g)
  const mat = m => track(materials, m)
  const anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const finePointer = window.matchMedia('(pointer: fine)').matches

  const makeCanvas = (w, h) => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    return { canvas, ctx: canvas.getContext('2d') }
  }
  const toTexture = canvas => {
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = anisotropy
    return track(textures, texture)
  }
  const roundedRect = (ctx, x, y, w, h, r) => {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
  }
  // Wall planes in this scene face into the hall with rotation.y = ±90°.
  const faceInward = side => (side < 0 ? Math.PI / 2 : -Math.PI / 2)
  const sides = [-1, 1]

  /* ---------- 1. very soft plaster texture on the existing wall material ---------- */
  {
    const { canvas, ctx } = makeCanvas(256, 256)
    const image = ctx.createImageData(256, 256)
    for (let i = 0; i < image.data.length; i += 4) {
      const v = 249 + Math.floor(Math.random() * 7)
      image.data[i] = image.data[i + 1] = image.data[i + 2] = v
      image.data[i + 3] = 255
    }
    ctx.putImageData(image, 0, 0)
    const plaster = toTexture(canvas)
    plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping
    plaster.repeat.set(L / 3, H / 3)
    wallMaterial.map = plaster
    wallMaterial.needsUpdate = true
  }

  /* ---------- 2. maroon crown shadow + base shading along both walls ---------- */
  {
    const gradient = stops => {
      const { canvas, ctx } = makeCanvas(4, 128)
      const g = ctx.createLinearGradient(0, 0, 0, 128)
      stops.forEach(([o, c]) => g.addColorStop(o, c))
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 4, 128)
      return toTexture(canvas)
    }
    const shadeMaterial = map => mat(new THREE.MeshBasicMaterial({
      map, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    }))
    const crown = shadeMaterial(gradient([[0, 'rgba(60,10,16,0.22)'], [0.45, 'rgba(60,10,16,0.07)'], [1, 'rgba(60,10,16,0)']]))
    const base = shadeMaterial(gradient([[0, 'rgba(60,10,16,0)'], [1, 'rgba(60,10,16,0.12)']]))
    const crownGeo = geo(new THREE.PlaneGeometry(L, 1.1))
    const baseGeo = geo(new THREE.PlaneGeometry(L, 2.2))
    sides.forEach(side => {
      const top = new THREE.Mesh(crownGeo, crown)
      top.position.set(side * (half - 0.01), H / 2 - 0.55, centerZ)
      top.rotation.y = faceInward(side)
      root.add(top)
      const bottom = new THREE.Mesh(baseGeo, base)
      bottom.position.set(side * (half - 0.01), -H / 2 + 1.1, centerZ)
      bottom.rotation.y = faceInward(side)
      root.add(bottom)
    })
  }

  /* ---------- 3. dark red ceiling downlights (two instanced draw calls) ---------- */
  {
    const zs = []
    for (let z = -6; z > -L + 12; z -= 8) zs.push(z)
    const count = zs.length * 2
    const dots = new THREE.InstancedMesh(
      geo(new THREE.CircleGeometry(0.075, 20)),
      mat(new THREE.MeshBasicMaterial({ color: LIGHT_RED, toneMapped: false })),
      count,
    )
    const halos = new THREE.InstancedMesh(
      geo(new THREE.PlaneGeometry(1, 1)),
      mat(new THREE.MeshBasicMaterial({
        map: glowTexture, color: GLOW_RED, transparent: true, opacity: 0.6,
        blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
      })),
      count,
    )
    const dummy = new THREE.Object3D()
    let i = 0
    zs.forEach(z => {
      sides.forEach(side => {
        dummy.rotation.set(Math.PI / 2, 0, 0)
        dummy.scale.set(1, 1, 1)
        dummy.position.set(side * (half - 0.55), H / 2 - 0.008, z)
        dummy.updateMatrix()
        dots.setMatrixAt(i, dummy.matrix)
        dummy.scale.set(1.15, 1.15, 1)
        dummy.position.y = H / 2 - 0.012
        dummy.updateMatrix()
        halos.setMatrixAt(i, dummy.matrix)
        i += 1
      })
    })
    dots.frustumCulled = false
    halos.frustumCulled = false
    root.add(dots, halos)
    track(geometries, dots)   // InstancedMesh has dispose() too
    track(geometries, halos)
  }

  /* ---------- 4. parchment sconces with a dark red light wash ---------- */
  {
    const lampMaterial = mat(new THREE.MeshStandardMaterial({ color: 0xe6d8b4, roughness: 0.5, metalness: 0.05 }))
    const tipMaterial = mat(new THREE.MeshBasicMaterial({ color: LIGHT_RED, toneMapped: false }))
    const washMaterial = mat(new THREE.MeshBasicMaterial({
      map: glowTexture, color: GLOW_RED, transparent: true, opacity: 0.5,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    }))
    const lampGeo = geo(new THREE.BoxGeometry(0.26, 0.62, 0.1))
    const tipGeo = geo(new THREE.BoxGeometry(0.2, 0.03, 0.03))
    const washGeo = geo(new THREE.PlaneGeometry(3.4, 4.8))
    // Placed in the gaps between and opposite the project posters.
    const spots = [[-1, -35], [-1, -67], [1, -15], [1, -55], [1, -67]]
    spots.forEach(([side, z]) => {
      const group = new THREE.Group()
      group.position.set(side * (half - 0.1), 0.55, z)
      group.rotation.y = faceInward(side)
      const wash = new THREE.Mesh(washGeo, washMaterial)
      wash.position.set(0, 0.25, 0.012)
      group.add(wash)
      const lamp = new THREE.Mesh(lampGeo, lampMaterial)
      lamp.position.z = 0.06
      group.add(lamp)
      ;[0.32, -0.32].forEach(y => {
        const tip = new THREE.Mesh(tipGeo, tipMaterial)
        tip.position.set(0, y, 0.115)
        group.add(tip)
      })
      root.add(group)
    })
  }

  /* ---------- 5. drifting dust motes (a single Points draw call) ---------- */
  let animateDust = () => {}
  {
    const count = 110
    const base = new Float32Array(count * 3)
    const phase = new Float32Array(count)
    for (let i = 0; i < count; i += 1) {
      base[i * 3] = (Math.random() * 2 - 1) * (half - 0.6)
      base[i * 3 + 1] = (Math.random() * 2 - 1) * (H / 2 - 0.5)
      base[i * 3 + 2] = -Math.random() * (L - 8)
      phase[i] = Math.random() * Math.PI * 2
    }
    const positions = new Float32Array(base)
    const geometry = geo(new THREE.BufferGeometry())
    const attribute = new THREE.BufferAttribute(positions, 3)
    geometry.setAttribute('position', attribute)
    const material = mat(new THREE.PointsMaterial({
      map: glowTexture, color: GLOW_RED, size: 0.3, transparent: true, opacity: 0.4,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, sizeAttenuation: true,
    }))
    const motes = new THREE.Points(geometry, material)
    motes.frustumCulled = false
    root.add(motes)
    animateDust = time => {
      const t = time * 0.00035
      for (let i = 0; i < count; i += 1) {
        const p = phase[i]
        positions[i * 3] = base[i * 3] + Math.sin(t + p) * 0.25
        positions[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 1.3 + p * 2) * 0.18
        positions[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.8 + p) * 0.3
      }
      attribute.needsUpdate = true
    }
  }

  /* ---------- 6. "Back to start" button on the end wall ---------- */
  const backZ = -L + 5.655
  const backY = -1.5
  const backTextures = {}
  ;['idle', 'hover'].forEach(state => {
    const { canvas, ctx } = makeCanvas(512, 128)
    roundedRect(ctx, 4, 4, 504, 120, 60)
    ctx.fillStyle = state === 'hover' ? '#5c0e16' : 'rgba(243,226,184,0.92)'
    ctx.fill()
    ctx.lineWidth = 5
    ctx.strokeStyle = '#5c0e16'
    ctx.stroke()
    ctx.fillStyle = state === 'hover' ? '#f3e2b8' : '#5c0e16'
    ctx.font = '800 40px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if ('letterSpacing' in ctx) ctx.letterSpacing = '4px'
    ctx.fillText('BACK TO START ↑', 256, 66)
    backTextures[state] = toTexture(canvas)
  })
  const backMaterial = mat(new THREE.MeshBasicMaterial({
    map: backTextures.idle, transparent: true, depthWrite: false, toneMapped: false,
  }))
  const backButton = new THREE.Mesh(geo(new THREE.PlaneGeometry(2.3, 0.575)), backMaterial)
  backButton.position.set(0, backY, backZ)
  root.add(backButton)

  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  const backReachable = () => camera.position.z < -50
  const hitsBack = event => {
    if (!backReachable()) return false
    const bounds = renderer.domElement.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return false
    pointer.set(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
    )
    raycaster.setFromCamera(pointer, camera)
    return raycaster.intersectObject(backButton, false).length > 0
  }
  let backHover = false
  const onBackMove = event => {
    const hit = hitsBack(event)
    if (hit === backHover) return
    backHover = hit
    backMaterial.map = backTextures[hit ? 'hover' : 'idle']
    renderer.domElement.style.cursor = hit ? 'pointer' : ''
  }
  const onBackClick = event => {
    if (!hitsBack(event)) return
    const top = section.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' })
  }
  renderer.domElement.addEventListener('pointermove', onBackMove)
  renderer.domElement.addEventListener('click', onBackClick)

  /* ---------- 7. parallax + poster-aware nav ---------- */
  const aim = new THREE.Vector3()
  const useParallax = finePointer && !reduceMotion
  let mx = 0
  let my = 0
  let px = 0
  let py = 0
  const onWindowPointer = event => {
    const bounds = renderer.domElement.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    mx = THREE.MathUtils.clamp(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -1, 1)
    my = THREE.MathUtils.clamp(((event.clientY - bounds.top) / bounds.height) * 2 - 1, -1, 1)
  }
  if (useParallax) window.addEventListener('pointermove', onWindowPointer, { passive: true })

  const buttons = section ? [...section.querySelectorAll('.hallway-project-button')] : []
  const hint = section ? section.querySelector('.hallway-preview__hint') : null
  let lastNear = -2
  let lastState = ''
  const syncNav = () => {
    const z = camera.position.z
    let near = -1
    posters.forEach((poster, index) => {
      if (Math.abs(z - (poster.z + 5)) < 4.5) near = index
    })
    if (near !== lastNear) {
      lastNear = near
      buttons.forEach((button, index) => {
        if (index === near) button.setAttribute('data-near', 'true')
        else button.removeAttribute('data-near')
      })
    }
    const state = isFocused() ? 'focused' : near >= 0 ? 'near' : z < -(L - 17) ? 'end' : z < -1 ? 'travel' : 'start'
    if (state !== lastState && hint) {
      lastState = state
      hint.textContent = HINTS[state]
    }
  }

  const update = () => {
    const targetX = useParallax && !isFocused() ? mx : 0
    const targetY = useParallax && !isFocused() ? my : 0
    px += (targetX - px) * PARALLAX_EASE
    py += (targetY - py) * PARALLAX_EASE
    aim.set(lookTarget.x + px * PARALLAX_X, lookTarget.y - py * PARALLAX_Y, lookTarget.z)
    if (!reduceMotion) animateDust(performance.now())
    syncNav()
  }

  const dispose = () => {
    renderer.domElement.removeEventListener('pointermove', onBackMove)
    renderer.domElement.removeEventListener('click', onBackClick)
    window.removeEventListener('pointermove', onWindowPointer)
    buttons.forEach(button => button.removeAttribute('data-near'))
    if (hint) hint.textContent = HINTS.start
    if (renderer.domElement.style.cursor === 'pointer' && backHover) renderer.domElement.style.cursor = ''
    hallway.remove(root)
    wallMaterial.map = null
    wallMaterial.needsUpdate = true
    geometries.forEach(item => item.dispose())
    materials.forEach(item => item.dispose())
    textures.forEach(item => item.dispose())
  }

  return { aim, update, dispose }
}
