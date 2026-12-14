import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { addHallwayEnhancements } from './hallwayEnhancements'

gsap.registerPlugin(ScrollTrigger)

const POSTERS = [
  { id: 'nightpulse', title: 'NightPulse', image: '/assets/1.png', side: 'left', z: -15 },
  { id: 'ember-ash', title: 'Ember & Ash', image: '/assets/2.png', side: 'right', z: -35 },
  { id: 'ferro-coffee', title: 'Ferro Coffee', image: '/assets/3.png', side: 'left', z: -55 },
]

// Everything here comes from the site's own palette: ash, parchment, maroon, crimson.
const PALETTE = {
  ash: 0xcfc7be,
  parchment: 0xf3e2b8,
  maroon: 0x5c0e16,
  crimson: 0xc81e2c,
  ember: 0x8a0f1c,       // poster hover glow (dark red)
  // Architecture sits at or just below the site's ash so the hall is not glaring white.
  wall: 0xbfb6ab,
  floor: 0xb2a89d,
  ceiling: 0xcfc6bb,
  trim: 0xcdbf9f,        // muted parchment trim
  reveal: 0xa89e93,      // deeper ash for rails and joints
  endWall: 0xd9d0c5,
  portal: 0xe0d5bb,
  // Dark red lighting.
  lightRed: 0x8a0f1c,
  glowRed: 0x5c0e16,
}

// Overall brightness of the hall. Lower = darker and less white.
const EXPOSURE = 0.92
const FILL_LIGHT = 1.3
const KEY_LIGHT = 0.9

// How the camera leans toward a poster's wall as you walk past it.
// Smaller values = calmer scrolling.
const POSTER_DRIFT = 0.7        // sideways shift toward the wall (world units)
const POSTER_LOOK = 1.1         // extra sideways aim so the poster stays in view
const POSTER_REACH = 16         // how far before/after a poster the lean applies (larger = gentler)

function makeMaterial(color, roughness = 0.82, metalness = 0.02) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness })
}

export default function HallwayScene({ onProjectSelect, onSceneReady }) {
  const sectionRef = useRef(null)
  const mountRef = useRef(null)
  const actionsRef = useRef(null)
  const [focusedId, setFocusedId] = useState(null)
  const progressRef = useRef(null)

  useEffect(() => {
    const mount = mountRef.current
    const section = sectionRef.current
    if (!mount || !section) return undefined

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      })
    } catch {
      mount.dataset.webgl = 'unavailable'
      section.classList.add('is-static-fallback')
      return undefined
    }

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(PALETTE.ash)
    scene.fog = new THREE.Fog(PALETTE.ash, 38, 100)

    const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 120)
    camera.position.set(0, 0, 0)
    const lookTarget = new THREE.Vector3(0, 0, -12)

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
    renderer.shadowMap.enabled = false
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = EXPOSURE
    renderer.domElement.className = 'hallway-canvas'
    renderer.domElement.setAttribute('aria-label', 'Interactive three-dimensional hallway. Scroll to travel through the gallery, or select a project below.')
    renderer.domElement.setAttribute('role', 'img')
    mount.appendChild(renderer.domElement)

    // A narrower hall keeps the walls (and the posters on them) closer to you.
    const hallwayWidth = 8
    const hallwayHeight = 6
    const hallwayLength = 80
    const posterWidth = 3.2
    const posterHeight = 4.5
    const corridorCenterZ = -hallwayLength / 2 + 5

    const hallway = new THREE.Group()
    const posterGroups = []
    const posterMeshes = []
    const posterMaterials = []
    const frameMaterials = []
    const spotLights = []

    const wallMaterial = makeMaterial(PALETTE.wall, 0.94, 0)
    const ceilingMaterial = makeMaterial(PALETTE.ceiling, 0.9, 0)
    const floorMaterial = makeMaterial(PALETTE.floor, 0.82, 0.01)

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(hallwayWidth, hallwayLength), floorMaterial)
    floor.rotation.x = -Math.PI / 2
    floor.position.set(0, -hallwayHeight / 2, corridorCenterZ)
    floor.receiveShadow = true
    hallway.add(floor)

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(hallwayWidth, hallwayLength), ceilingMaterial)
    ceiling.rotation.x = Math.PI / 2
    ceiling.position.set(0, hallwayHeight / 2, corridorCenterZ)
    hallway.add(ceiling)

    const wallGeometry = new THREE.PlaneGeometry(hallwayLength, hallwayHeight)
    const leftWall = new THREE.Mesh(wallGeometry, wallMaterial)
    leftWall.rotation.y = Math.PI / 2
    leftWall.position.set(-hallwayWidth / 2, 0, corridorCenterZ)
    hallway.add(leftWall)

    const rightWall = new THREE.Mesh(wallGeometry, wallMaterial)
    rightWall.rotation.y = -Math.PI / 2
    rightWall.position.set(hallwayWidth / 2, 0, corridorCenterZ)
    hallway.add(rightWall)

    // Subtle gallery architecture: continuous dado rails and evenly spaced
    // shallow pilasters add rhythm without competing with the project artwork.
    const revealMaterial = makeMaterial(PALETTE.reveal, 0.88, 0.015)
    const brassMaterial = makeMaterial(PALETTE.trim, 0.55, 0.04)
    const revealRailGeometry = new THREE.BoxGeometry(0.075, 0.055, hallwayLength - 2.2)
    const upperRailGeometry = new THREE.BoxGeometry(0.07, 0.035, hallwayLength - 2.2)
    const baseboardGeometry = new THREE.BoxGeometry(0.075, 0.14, hallwayLength - 2.2)
    const pilasterGeometry = new THREE.BoxGeometry(0.11, 4.85, 0.13)
    const pilasterInlayGeometry = new THREE.BoxGeometry(0.018, 4.55, 0.018)
    const ceilingRevealGeometry = new THREE.BoxGeometry(0.028, 0.025, hallwayLength - 2.2)
    const coveLightGeometry = new THREE.BoxGeometry(0.035, 0.012, hallwayLength - 3.2)
    // Thin dark-red cove strips run the length of the ceiling edge.
    const coveLightMaterial = new THREE.MeshBasicMaterial({ color: PALETTE.lightRed, toneMapped: false })

    ;[-1, 1].forEach(side => {
      const ceilingReveal = new THREE.Mesh(ceilingRevealGeometry, brassMaterial)
      ceilingReveal.position.set(side * (hallwayWidth / 2 - 0.85), hallwayHeight / 2 - 0.035, corridorCenterZ)
      hallway.add(ceilingReveal)
      const coveLight = new THREE.Mesh(coveLightGeometry, coveLightMaterial)
      coveLight.position.set(side * (hallwayWidth / 2 - 1.02), hallwayHeight / 2 - 0.075, corridorCenterZ)
      hallway.add(coveLight)
      const lowerRail = new THREE.Mesh(revealRailGeometry, revealMaterial)
      lowerRail.position.set(side * (hallwayWidth / 2 - 0.035), -2.28, corridorCenterZ)
      hallway.add(lowerRail)

      // A restrained stone-toned skirting line grounds the wall without
      // adding any objects in front of the project artwork.
      const baseboard = new THREE.Mesh(baseboardGeometry, revealMaterial)
      baseboard.position.set(side * (hallwayWidth / 2 - 0.045), -2.91, corridorCenterZ)
      hallway.add(baseboard)

      const upperRail = new THREE.Mesh(upperRailGeometry, brassMaterial)
      upperRail.position.set(side * (hallwayWidth / 2 - 0.04), 2.28, corridorCenterZ)
      hallway.add(upperRail)

      ;[-5, -25, -45, -65].forEach(z => {
        const pilaster = new THREE.Mesh(pilasterGeometry, revealMaterial)
        pilaster.position.set(side * (hallwayWidth / 2 - 0.045), 0, z)
        hallway.add(pilaster)

        const inlay = new THREE.Mesh(pilasterInlayGeometry, brassMaterial)
        inlay.position.set(side * (hallwayWidth / 2 - 0.105), 0, z)
        hallway.add(inlay)
      })
    })

    // Fine vertical shadow joints break up the long plaster runs between bays.
    const wallJointGeometry = new THREE.BoxGeometry(0.025, 3.95, 0.035)
    const wallJointMaterial = makeMaterial(PALETTE.reveal, 0.96, 0)
    ;[-1, 1].forEach(side => {
      ;[-10, -30, -50, -70].forEach(z => {
        const joint = new THREE.Mesh(wallJointGeometry, wallJointMaterial)
        joint.position.set(side * (hallwayWidth / 2 - 0.018), 0, z)
        hallway.add(joint)
      })
    })

    // A neutral radial glow texture. Each light tints it with its own colour,
    // so the same texture serves the red washes, halos, floor pools and dust.
    const glowCanvas = document.createElement('canvas')
    glowCanvas.width = 512
    glowCanvas.height = 512
    const glowContext = glowCanvas.getContext('2d')
    const radialGlow = glowContext.createRadialGradient(256, 256, 24, 256, 256, 250)
    radialGlow.addColorStop(0, 'rgba(255, 255, 255, 0.72)')
    radialGlow.addColorStop(0.55, 'rgba(255, 255, 255, 0.22)')
    radialGlow.addColorStop(1, 'rgba(255, 255, 255, 0)')
    glowContext.fillStyle = radialGlow
    glowContext.fillRect(0, 0, 512, 512)
    const glowTexture = new THREE.CanvasTexture(glowCanvas)
    // A soft dusty-red wash gives the destination wall a gentle sense of depth.
    const glowMaterial = new THREE.MeshBasicMaterial({ map: glowTexture, color: 0xc79a98, transparent: true, depthWrite: false, toneMapped: false })
    posterMaterials.push(glowMaterial)
    const portalHalo = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 5.2), glowMaterial)
    portalHalo.position.set(0, 0.08, -hallwayLength + 5.31)
    hallway.add(portalHalo)

    // Soft, diffuse pools of dark red light sit on the floor beneath each artwork.
    // They are transparent overlays rather than shadow maps, keeping the scene
    // atmospheric without adding a costly real-time shadow pass.
    const floorGlowMaterial = new THREE.MeshBasicMaterial({
      map: glowTexture,
      color: PALETTE.glowRed,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    })
    posterMaterials.push(floorGlowMaterial)
    POSTERS.forEach(poster => {
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 5.8), floorGlowMaterial)
      pool.rotation.x = -Math.PI / 2
      pool.position.set(0, -2.958, poster.z + 0.45)
      hallway.add(pool)
    })

    // A quiet destination at the end of the corridor: a plaster portal,
    // restrained reveal and a typographic signature.
    const endWall = new THREE.Mesh(
      new THREE.PlaneGeometry(hallwayWidth, hallwayHeight),
      makeMaterial(PALETTE.endWall, 0.96, 0),
    )
    endWall.position.set(0, 0, -hallwayLength + 5.15)
    hallway.add(endWall)

    const portalBacking = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 4.95),
      makeMaterial(PALETTE.portal, 0.94, 0),
    )
    portalBacking.position.set(0, 0.08, -hallwayLength + 5.28)
    hallway.add(portalBacking)

    const portalOuter = new THREE.Group()
    portalOuter.position.z = -hallwayLength + 5.30
    const portalSideGeometry = new THREE.BoxGeometry(0.09, 5.15, 0.12)
    const portalTopGeometry = new THREE.BoxGeometry(6.65, 0.09, 0.12)
    const portalBottomGeometry = new THREE.BoxGeometry(6.65, 0.09, 0.12)
    ;[-3.25, 3.25].forEach(x => {
      const side = new THREE.Mesh(portalSideGeometry, brassMaterial)
      side.position.set(x, 0.08, 0)
      portalOuter.add(side)
    })
    const portalTop = new THREE.Mesh(portalTopGeometry, brassMaterial)
    portalTop.position.set(0, 2.61, 0)
    portalOuter.add(portalTop)
    const portalBottom = new THREE.Mesh(portalBottomGeometry, revealMaterial)
    portalBottom.position.set(0, -2.45, 0)
    portalOuter.add(portalBottom)
    hallway.add(portalOuter)

    // A second, finer inset line makes the portal read as a crafted niche.
    const innerFrameMaterial = makeMaterial(PALETTE.reveal, 0.68, 0.08)
    const innerSideGeometry = new THREE.BoxGeometry(0.035, 4.72, 0.075)
    const innerEdgeGeometry = new THREE.BoxGeometry(6.12, 0.035, 0.075)
    ;[-3.02, 3.02].forEach(x => {
      const side = new THREE.Mesh(innerSideGeometry, innerFrameMaterial)
      side.position.set(x, 0.08, 0.055)
      portalOuter.add(side)
    })
    const innerTop = new THREE.Mesh(innerEdgeGeometry, innerFrameMaterial)
    innerTop.position.set(0, 2.42, 0.055)
    portalOuter.add(innerTop)
    const innerBottom = new THREE.Mesh(innerEdgeGeometry, innerFrameMaterial)
    innerBottom.position.set(0, -2.26, 0.055)
    portalOuter.add(innerBottom)

    const signatureCanvas = document.createElement('canvas')
    signatureCanvas.width = 1024
    signatureCanvas.height = 512
    const signatureContext = signatureCanvas.getContext('2d')
    signatureContext.clearRect(0, 0, signatureCanvas.width, signatureCanvas.height)
    signatureContext.textAlign = 'center'
    signatureContext.textBaseline = 'middle'
    signatureContext.fillStyle = '#5c0e16'
    signatureContext.font = '700 190px Georgia, serif'
    signatureContext.fillText('AB', 512, 190)
    signatureContext.fillStyle = '#c81e2c'
    signatureContext.fillRect(352, 310, 320, 3)
    signatureContext.fillStyle = '#5c0e16'
    signatureContext.font = '600 34px Arial, sans-serif'
    signatureContext.letterSpacing = '8px'
    signatureContext.fillText('THANK YOU FOR VISITING', 512, 365)
    signatureContext.fillStyle = '#d93829'
    signatureContext.font = '700 26px Arial, sans-serif'
    signatureContext.fillText('GET IN TOUCH  ↗', 512, 440)
    const signatureTexture = new THREE.CanvasTexture(signatureCanvas)
    signatureTexture.colorSpace = THREE.SRGBColorSpace
    const signatureMaterial = new THREE.MeshBasicMaterial({
      map: signatureTexture,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    posterMaterials.push(signatureMaterial)
    const signature = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.25), signatureMaterial)
    signature.position.set(0, 0.1, -hallwayLength + 5.32)
    hallway.add(signature)

    scene.add(hallway)

    // Neutral ash fill light (no brown bounce), plus a soft dark-red glow at the far end.
    const ambient = new THREE.HemisphereLight(0xf3eee8, PALETTE.ash, FILL_LIGHT)
    scene.add(ambient)
    const keyLight = new THREE.DirectionalLight(0xfff4ea, KEY_LIGHT)
    keyLight.position.set(-2, 5.5, 3)
    scene.add(keyLight)
    const portalGlow = new THREE.PointLight(PALETTE.glowRed, 5, 17, 2)
    portalGlow.position.set(0, 1.35, -69)
    scene.add(portalGlow)

    const posterGeometry = new THREE.PlaneGeometry(posterWidth, posterHeight)
    const frameRailWidth = 0.07
    const frameDepth = 0.065
    const frameSideGeometry = new THREE.BoxGeometry(frameRailWidth, posterHeight + frameRailWidth, frameDepth)
    const frameEdgeGeometry = new THREE.BoxGeometry(posterWidth + frameRailWidth * 2, frameRailWidth, frameDepth)
    const framePinstripeSideGeometry = new THREE.BoxGeometry(0.016, posterHeight + 0.045, 0.012)
    const framePinstripeEdgeGeometry = new THREE.BoxGeometry(posterWidth + 0.045, 0.016, 0.012)
    const floorBorderGeometry = new THREE.BoxGeometry(0.018, 0.012, hallwayLength - 3.2)
    // Paired floor inlays mark each exhibition threshold with a
    // restrained architectural cue visible as the visitor moves forward.
    const thresholdGeometry = new THREE.BoxGeometry(hallwayWidth - 0.55, 0.024, 0.045)
    ;[-1, 1].forEach(side => {
      const floorBorder = new THREE.Mesh(floorBorderGeometry, revealMaterial)
      floorBorder.position.set(side * (hallwayWidth / 2 - 0.28), -2.965, corridorCenterZ)
      hallway.add(floorBorder)
    })
    POSTERS.forEach(poster => {
      ;[-0.11, 0.11].forEach(offset => {
        const threshold = new THREE.Mesh(thresholdGeometry, brassMaterial)
        threshold.position.set(0, -2.974, poster.z + offset)
        hallway.add(threshold)
      })
    })

    // Recessed ceiling luminaires mark each exhibition bay. Slim parchment
    // housings and dark-red glowing lenses echo the cove strips and downlights.
    const fixtureHousingGeometry = new THREE.BoxGeometry(1.35, 0.055, 0.42)
    const fixtureLensGeometry = new THREE.BoxGeometry(1.17, 0.018, 0.29)
    const fixtureHousingMaterial = makeMaterial(PALETTE.trim, 0.5, 0.05)
    const fixtureLensMaterial = new THREE.MeshStandardMaterial({
      color: 0xb98a8a,
      emissive: PALETTE.lightRed,
      emissiveIntensity: 0.9,
      roughness: 0.48,
      metalness: 0.04,
    })
    POSTERS.forEach(poster => {
      const fixture = new THREE.Group()
      fixture.position.set(0, hallwayHeight / 2 - 0.055, poster.z + 1.6)
      const housing = new THREE.Mesh(fixtureHousingGeometry, fixtureHousingMaterial)
      fixture.add(housing)
      const lens = new THREE.Mesh(fixtureLensGeometry, fixtureLensMaterial)
      lens.position.y = -0.036
      fixture.add(lens)
      hallway.add(fixture)
    })

    const textureLoader = new THREE.TextureLoader()
    let disposed = false
    let focusedPoster = null
    let focusTween = null
    let activePoster = null
    let lastPointer = new THREE.Vector2()
    const raycaster = new THREE.Raycaster()

    POSTERS.forEach((poster, index) => {
      const isLeft = poster.side === 'left'
      const x = isLeft ? -hallwayWidth / 2 + 0.11 : hallwayWidth / 2 - 0.11
      const group = new THREE.Group()
      group.position.set(x, 0, poster.z)
      group.rotation.y = isLeft ? Math.PI / 2 : -Math.PI / 2
      group.userData.projectId = poster.id

      const frameMaterial = makeMaterial(PALETTE.parchment, 0.38, 0.08)
      frameMaterials.push(frameMaterial)
      // Four narrow rails form a true picture frame rather than a solid panel.
      const frameLeft = new THREE.Mesh(frameSideGeometry, frameMaterial)
      frameLeft.position.x = -(posterWidth / 2 + frameRailWidth / 2)
      group.add(frameLeft)
      const frameRight = new THREE.Mesh(frameSideGeometry, frameMaterial)
      frameRight.position.x = posterWidth / 2 + frameRailWidth / 2
      group.add(frameRight)
      const frameTop = new THREE.Mesh(frameEdgeGeometry, frameMaterial)
      frameTop.position.y = posterHeight / 2 + frameRailWidth / 2
      group.add(frameTop)
      const frameBottom = new THREE.Mesh(frameEdgeGeometry, frameMaterial)
      frameBottom.position.y = -(posterHeight / 2 + frameRailWidth / 2)
      group.add(frameBottom)
      // Fine pinstripes catch light on the outer face of each frame.
      const pinLeft = new THREE.Mesh(framePinstripeSideGeometry, brassMaterial)
      pinLeft.position.set(-(posterWidth / 2 + frameRailWidth / 2), 0, frameDepth / 2 + 0.006)
      group.add(pinLeft)
      const pinRight = new THREE.Mesh(framePinstripeSideGeometry, brassMaterial)
      pinRight.position.set(posterWidth / 2 + frameRailWidth / 2, 0, frameDepth / 2 + 0.006)
      group.add(pinRight)
      const pinTop = new THREE.Mesh(framePinstripeEdgeGeometry, brassMaterial)
      pinTop.position.set(0, posterHeight / 2 + frameRailWidth / 2, frameDepth / 2 + 0.006)
      group.add(pinTop)
      const pinBottom = new THREE.Mesh(framePinstripeEdgeGeometry, brassMaterial)
      pinBottom.position.set(0, -(posterHeight / 2 + frameRailWidth / 2), frameDepth / 2 + 0.006)
      group.add(pinBottom)

      const imageMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.72,
        metalness: 0,
        side: THREE.FrontSide,
      })
      posterMaterials.push(imageMaterial)
      const imagePlane = new THREE.Mesh(posterGeometry, imageMaterial)
      imagePlane.position.z = 0.091
      imagePlane.userData.projectId = poster.id
      imagePlane.userData.posterIndex = index
      group.add(imagePlane)
      posterMeshes.push(imagePlane)

      const labelCanvas = document.createElement('canvas')
      labelCanvas.width = 1024
      labelCanvas.height = 150
      const labelContext = labelCanvas.getContext('2d')
      labelContext.fillStyle = '#f3e2b8'
      labelContext.fillRect(0, 0, labelCanvas.width, labelCanvas.height)
      labelContext.fillStyle = '#5c0e16'
      labelContext.font = '700 48px Arial, sans-serif'
      labelContext.textBaseline = 'middle'
      labelContext.fillText(`0${index + 1}  /  ${poster.title.toUpperCase()}`, 42, 75)
      labelContext.textAlign = 'right'
      labelContext.fillStyle = '#c81e2c'
      labelContext.font = '700 30px Arial, sans-serif'
      labelContext.fillText('VIEW PROJECT  ↗', 982, 75)
      const labelTexture = new THREE.CanvasTexture(labelCanvas)
      labelTexture.colorSpace = THREE.SRGBColorSpace
      const labelMaterial = new THREE.MeshBasicMaterial({ map: labelTexture, transparent: true, side: THREE.DoubleSide })
      posterMaterials.push(labelMaterial)
      const labelPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 0.38), labelMaterial)
      labelPlane.position.set(0, -2.55, 0.105)
      labelPlane.userData.projectId = poster.id
      labelPlane.userData.posterIndex = index
      group.add(labelPlane)
      posterMeshes.push(labelPlane)


      scene.add(group)
      posterGroups.push(group)

      textureLoader.load(poster.image, texture => {
        if (disposed) {
          texture.dispose()
          return
        }
        texture.colorSpace = THREE.SRGBColorSpace
        texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4)
        imageMaterial.map = texture
        imageMaterial.needsUpdate = true
      }, undefined, () => {
        if (!disposed) {
          imageMaterial.color.set(index === 1 ? PALETTE.parchment : PALETTE.crimson)
        }
      })

      // Poster spotlights stay neutral white so the artwork keeps its true colours.
      const spot = new THREE.SpotLight(0xfff8f2, 42, 15, Math.PI / 5.5, 0.58, 1.4)
      spot.position.set(isLeft ? -1.8 : 1.8, 2.72, poster.z + 1.9)
      spot.target = group
      scene.add(spot, spot.target)
      spotLights.push(spot)
    })

    // Small numbered wayfinding plaques sit just before each project bay.
    // Their parchment face, maroon border and red index echo the HUD.
    POSTERS.forEach((poster, index) => {
      const plaqueCanvas = document.createElement('canvas')
      plaqueCanvas.width = 768
      plaqueCanvas.height = 240
      const ctx = plaqueCanvas.getContext('2d')
      ctx.fillStyle = '#f3e2b8'
      ctx.fillRect(0, 0, 768, 240)
      ctx.strokeStyle = '#5c0e16'
      ctx.lineWidth = 5
      ctx.strokeRect(8, 8, 752, 224)
      ctx.fillStyle = '#d93829'
      ctx.font = '700 92px Arial, sans-serif'
      ctx.textBaseline = 'middle'
      ctx.fillText(`0${index + 1}`, 38, 122)
      ctx.fillStyle = '#5c0e16'
      ctx.font = '700 42px Arial, sans-serif'
      ctx.fillText(poster.title.toUpperCase(), 210, 122)
      const plaqueTexture = new THREE.CanvasTexture(plaqueCanvas)
      plaqueTexture.colorSpace = THREE.SRGBColorSpace
      const plaqueMaterial = new THREE.MeshBasicMaterial({
        map: plaqueTexture,
        side: THREE.DoubleSide,
        toneMapped: false,
      })
      posterMaterials.push(plaqueMaterial)
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.48), plaqueMaterial)
      const side = poster.side === 'left' ? -1 : 1
      plaque.position.set(side * (hallwayWidth / 2 - 0.075), 1.82, poster.z + 2.8)
      plaque.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2
      hallway.add(plaque)
    })

    // Additive features from hallwayEnhancements.js: soft plaster, dark red sconces
    // and downlights, drifting dust, a "Back to start" button, mouse parallax,
    // and nav pills that follow the poster you are at. enhancements.dispose()
    // removes it all.
    const enhancements = addHallwayEnhancements({
      renderer,
      camera,
      lookTarget,
      hallway,
      section,
      posters: POSTERS,
      dims: {
        width: hallwayWidth,
        height: hallwayHeight,
        length: hallwayLength,
        posterWidth,
        posterHeight,
        centerZ: corridorCenterZ,
      },
      glowTexture,
      wallMaterial,
      isFocused: () => Boolean(focusedPoster),
    })

    const updatePointer = event => {
      const bounds = renderer.domElement.getBoundingClientRect()
      if (!bounds.width || !bounds.height) return
      lastPointer.set(
        ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
        -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
      )
    }

    const setHover = nextMesh => {
      const nextGroup = nextMesh
        ? posterGroups.find(group => group.userData.projectId === nextMesh.userData.projectId)
        : null
      if (activePoster === nextGroup) return
      if (activePoster) {
        const oldIndex = POSTERS.findIndex(poster => poster.id === activePoster.userData.projectId)
        gsap.to(activePoster.scale, { x: 1, y: 1, z: 1, duration: 0.28, ease: 'power2.out', overwrite: true })
        if (oldIndex >= 0) {
          gsap.to(frameMaterials[oldIndex], { emissiveIntensity: 0, duration: 0.3, ease: 'power2.out', overwrite: true })
          if (spotLights[oldIndex]) gsap.to(spotLights[oldIndex], { intensity: 42, duration: 0.3, overwrite: true })
        }
      }
      activePoster = nextGroup
      if (activePoster) {
        const nextIndex = POSTERS.findIndex(poster => poster.id === activePoster.userData.projectId)
        gsap.to(activePoster.scale, { x: 1.025, y: 1.025, z: 1.025, duration: 0.38, ease: 'power2.out', overwrite: true })
        if (nextIndex >= 0) {
          frameMaterials[nextIndex].emissive.setHex(PALETTE.ember)
          gsap.to(frameMaterials[nextIndex], { emissiveIntensity: 0.35, duration: 0.38, ease: 'power2.out', overwrite: true })
          if (spotLights[nextIndex]) gsap.to(spotLights[nextIndex], { intensity: 54, duration: 0.38, overwrite: true })
        }
      }
      renderer.domElement.style.cursor = activePoster ? 'pointer' : 'default'
    }

    const focusPoster = id => {
      const index = POSTERS.findIndex(poster => poster.id === id)
      if (index < 0) return
      const poster = POSTERS[index]
      const group = posterGroups[index]
      focusedPoster = id
      setFocusedId(id)
      if (focusTween) focusTween.kill()
      gsap.killTweensOf(camera.position)
      gsap.killTweensOf(lookTarget)
      // Same distance from the wall as before, now measured from the narrower hall.
      const insideX = (poster.side === 'left' ? -1 : 1) * (hallwayWidth / 2 - 2.95)
      focusTween = gsap.to(camera.position, {
        x: insideX,
        y: 0.12,
        z: poster.z + 3.2,
        duration: 1.05,
        ease: 'power3.inOut',
      })
      gsap.to(lookTarget, {
        x: group.position.x,
        y: 0,
        z: poster.z,
        duration: 1.05,
        ease: 'power3.inOut',
      })
    }

    const resetFocus = () => {
      if (!focusedPoster) return
      focusedPoster = null
      setFocusedId(null)
      if (focusTween) focusTween.kill()
      gsap.killTweensOf(camera.position)
      gsap.killTweensOf(lookTarget)
      applyScrollCamera()
    }

    actionsRef.current = { focusPoster, resetFocus }
    onSceneReady?.({ focusProject: focusPoster, resetFocus })

    const onPointerMove = event => {
      updatePointer(event)
      raycaster.setFromCamera(lastPointer, camera)
      const hit = raycaster.intersectObjects(posterMeshes, false)[0]
      setHover(hit?.object ?? null)
    }
    const onPointerLeave = () => setHover(null)
    const getPosterScreenRect = projectId => {
      const posterIndex = POSTERS.findIndex(item => item.id === projectId)
      const posterMesh = posterMeshes.find(mesh => mesh.userData.projectId === projectId && mesh.geometry.type === 'PlaneGeometry' && mesh.geometry.parameters.width === posterWidth)
      if (posterIndex < 0 || !posterMesh) return null
      posterMesh.updateWorldMatrix(true, false)
      camera.updateMatrixWorld()
      const halfW = posterWidth / 2
      const halfH = posterHeight / 2
      const corners = [
        new THREE.Vector3(-halfW, -halfH, 0),
        new THREE.Vector3(halfW, -halfH, 0),
        new THREE.Vector3(halfW, halfH, 0),
        new THREE.Vector3(-halfW, halfH, 0),
      ]
      const bounds = renderer.domElement.getBoundingClientRect()
      const points = corners.map(point => {
        point.applyMatrix4(posterMesh.matrixWorld).project(camera)
        return {
          x: bounds.left + (point.x + 1) * 0.5 * bounds.width,
          y: bounds.top + (1 - point.y) * 0.5 * bounds.height,
        }
      })
      const left = Math.min(...points.map(point => point.x))
      const top = Math.min(...points.map(point => point.y))
      const right = Math.max(...points.map(point => point.x))
      const bottom = Math.max(...points.map(point => point.y))
      return { left, top, width: right - left, height: bottom - top }
    }

    const onClick = event => {
      updatePointer(event)
      raycaster.setFromCamera(lastPointer, camera)
      const hit = raycaster.intersectObjects(posterMeshes, false)[0]
      if (hit?.object?.userData.projectId) {
        const projectId = hit.object.userData.projectId
        if (onProjectSelect) onProjectSelect(projectId, getPosterScreenRect(projectId), POSTERS.find(item => item.id === projectId)?.image)
        else focusPoster(projectId)
      }
    }
    const onKeyDown = event => {
      if (event.key === 'Escape') resetFocus()
    }
    renderer.domElement.addEventListener('pointermove', onPointerMove)
    renderer.domElement.addEventListener('pointerleave', onPointerLeave)
    renderer.domElement.addEventListener('click', onClick)
    window.addEventListener('keydown', onKeyDown)

    const resize = () => {
      const width = Math.max(1, mount.clientWidth)
      const height = Math.max(1, mount.clientHeight)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
    }
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(mount)
    resize()

    const scrollPath = { progress: 0 }

    // Walk down the hall, leaning toward each poster's wall as you pass it so the
    // artwork fills more of the screen. The lean eases in and out around each poster.
    const applyScrollCamera = () => {
      const z = -scrollPath.progress * 65
      let x = 0
      let look = 0
      POSTERS.forEach(poster => {
        const side = poster.side === 'left' ? -1 : 1
        const t = Math.max(0, 1 - Math.abs(z - (poster.z + 5)) / POSTER_REACH)
        const weight = t * t * (3 - 2 * t)
        x += side * weight * POSTER_DRIFT
        look += side * weight * POSTER_LOOK
      })
      camera.position.set(x, 0, z)
      lookTarget.set(x + look, 0, z - 12)
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const scrollTween = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        scrub: prefersReducedMotion ? true : 0.85,
        invalidateOnRefresh: true,
      },
      onUpdate: () => {
        if (progressRef.current) {
          const progress = Math.round(scrollPath.progress * 100)
          progressRef.current.style.transform = `scaleX(${scrollPath.progress})`
          progressRef.current.parentElement?.setAttribute('aria-valuenow', String(progress))
          progressRef.current.parentElement?.setAttribute('aria-valuetext', `${progress}% through the exhibition`)
        }
        if (focusedPoster) {
          focusedPoster = null
          setFocusedId(null)
          if (focusTween) focusTween.kill()
          gsap.killTweensOf(camera.position)
          gsap.killTweensOf(lookTarget)
        }
        applyScrollCamera()
      },
    })
    // Hold the initial composition briefly so the sticky hallway can settle into view.
    scrollTween.to(scrollPath, { progress: 0, duration: 0.14, ease: 'none' })
      .to(scrollPath, { progress: 1, duration: 1, ease: 'none' })

    let animationFrame = 0
    let framePending = false
    let isInView = false
    const render = () => {
      framePending = false
      if (!isInView || document.hidden) return
      enhancements.update()
      camera.lookAt(enhancements.aim)
      renderer.render(scene, camera)
      framePending = true
      animationFrame = window.requestAnimationFrame(render)
    }
    const wakeRender = () => {
      if (isInView && !document.hidden && !framePending) {
        framePending = true
        animationFrame = window.requestAnimationFrame(render)
      }
    }
    const visibilityObserver = new IntersectionObserver(entries => {
      isInView = entries[0]?.isIntersecting ?? false
      if (isInView) wakeRender()
      else {
        window.cancelAnimationFrame(animationFrame)
        framePending = false
      }
    }, { threshold: 0 })
    visibilityObserver.observe(section)
    const onVisibilityChange = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(animationFrame)
        framePending = false
      } else wakeRender()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      disposed = true
      if (focusTween) focusTween.kill()
      posterGroups.forEach(group => gsap.killTweensOf(group.scale))
      frameMaterials.forEach(material => gsap.killTweensOf(material))
      spotLights.forEach(light => gsap.killTweensOf(light))
      scrollTween.scrollTrigger?.kill()
      scrollTween.kill()
      gsap.killTweensOf(camera.position)
      gsap.killTweensOf(lookTarget)
      if (actionsRef.current) actionsRef.current = null
      onSceneReady?.(null)
      window.cancelAnimationFrame(animationFrame)
      visibilityObserver.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('keydown', onKeyDown)
      renderer.domElement.removeEventListener('pointermove', onPointerMove)
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave)
      renderer.domElement.removeEventListener('click', onClick)
      resizeObserver.disconnect()
      enhancements.dispose()

      posterMaterials.forEach(material => {
        material.map?.dispose()
        material.dispose()
      })
      posterGroups.forEach(group => {
        group.traverse(object => {
          if (object.isMesh) {
            object.geometry.dispose()
            if (Array.isArray(object.material)) object.material.forEach(material => material.dispose())
            else if (!posterMaterials.includes(object.material)) object.material.dispose()
          }
        })
      })
      hallway.traverse(object => {
        if (object.isMesh) {
          object.geometry.dispose()
          object.material.dispose()
        }
      })
      frameMaterials.forEach(material => material.dispose())
      spotLights.forEach(light => light.shadow.map?.dispose())
      scene.traverse(object => {
        if (object.isLight) object.shadow?.map?.dispose()
      })
      posterGeometry.dispose()
      frameSideGeometry.dispose()
      frameEdgeGeometry.dispose()
      wallGeometry.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [onProjectSelect, onSceneReady])

  return (
    <section className="hallway-preview" ref={sectionRef} aria-label="Interactive three-dimensional portfolio gallery">
      <div className="hallway-preview__stage">
        <div className="hallway-preview__heading">
          <span className="hallway-preview__eyebrow">THE EXHIBITION · 01—03</span>
          <p>Scroll to move through the gallery. Select a framed work to take a closer look.</p>
        </div>
        <div className="hallway-scene" ref={mountRef} data-webgl="ready">
          <div className="hallway-scene__fallback">
            <span>Three-dimensional preview requires WebGL.</span>
            <span>The project gallery below remains available.</span>
          </div>
        </div>
        <div className="hallway-progress" role="progressbar" aria-label="Exhibition progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-valuetext="0% through the exhibition"><span className="hallway-progress__fill" ref={progressRef} /></div>
        <div className="hallway-preview__controls" aria-label="Gallery project navigation">
          <div className="hallway-preview__caption">
            {POSTERS.map((poster, index) => (
              <button
                className="hallway-project-button"
                type="button"
                key={poster.id}
                aria-label={`Open ${poster.title} project details`}
                onClick={() => {
                  if (onProjectSelect) onProjectSelect(poster.id)
                  else actionsRef.current?.focusPoster(poster.id)
                }}
              >
                <span>0{index + 1}</span> {poster.title}
              </button>
            ))}
          </div>
          {focusedId && (
            <button className="hallway-reset-button" type="button" onClick={() => actionsRef.current?.resetFocus()}>
              Return to hallway <span aria-hidden="true">↗</span>
            </button>
          )}
          <span className="hallway-preview__hint" aria-hidden="true">SCROLL TO EXPLORE ↓</span>
          <a className="hallway-contact-link" href="mailto:muhammadaamanbutt@gmail.com" aria-label="Contact the designer by email">
            GET IN TOUCH <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </section>
  )
}
