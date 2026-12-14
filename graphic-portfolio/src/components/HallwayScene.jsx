import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const POSTERS = [
  { id: 'nightpulse', title: 'NightPulse', image: '/assets/1.png', side: 'left', z: -15 },
  { id: 'ember-ash', title: 'Ember & Ash', image: '/assets/2.png', side: 'right', z: -35 },
  { id: 'ferro-coffee', title: 'Ferro Coffee', image: '/assets/3.png', side: 'left', z: -55 },
]

const PALETTE = {
  ash: 0xefe6de,
  parchment: 0xf3e2b8,
  maroon: 0x5c0e16,
  crimson: 0xc81e2c,
  ember: 0xff6a3d,
}

function makeMaterial(color, roughness = 0.82, metalness = 0.02) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness })
}

export default function HallwayScene({ onProjectSelect, onSceneReady }) {
  const sectionRef = useRef(null)
  const mountRef = useRef(null)
  const actionsRef = useRef(null)
  const [focusedId, setFocusedId] = useState(null)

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
    renderer.toneMappingExposure = 1.12
    renderer.domElement.className = 'hallway-canvas'
    renderer.domElement.setAttribute('aria-label', 'Interactive three-dimensional hallway. Scroll to travel through the gallery, or select a project below.')
    renderer.domElement.setAttribute('role', 'img')
    mount.appendChild(renderer.domElement)

    const hallwayWidth = 10
    const hallwayHeight = 6
    const hallwayLength = 80
    const posterWidth = 3.2
    const posterHeight = 4.5
    const corridorCenterZ = -hallwayLength / 2 + 5

    const hallway = new THREE.Group()
    const wallMaterial = makeMaterial(PALETTE.ash, 0.92, 0)
    const ceilingMaterial = makeMaterial(PALETTE.parchment, 0.94, 0)
    const floorMaterial = makeMaterial(0xc8b9b2, 0.42, 0.12)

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

    scene.add(hallway)

    const ambient = new THREE.HemisphereLight(0xfff8ed, 0xb6a69d, 1.65)
    scene.add(ambient)
    const keyLight = new THREE.DirectionalLight(0xfff4e7, 1.25)
    keyLight.position.set(-2, 5.5, 3)
    scene.add(keyLight)

    const posterGroups = []
    const posterMeshes = []
    const posterMaterials = []
    const frameMaterials = []
    const spotLights = []
    const posterGeometry = new THREE.PlaneGeometry(posterWidth, posterHeight)
    const frameGeometry = new THREE.BoxGeometry(
      0.065,
      posterHeight + 0.14,
      posterWidth + 0.14,
    )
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
      const frame = new THREE.Mesh(frameGeometry, frameMaterial)
      group.add(frame)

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
      labelContext.fillStyle = '#9b5c38'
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

      const backing = new THREE.Mesh(
        new THREE.PlaneGeometry(posterWidth + 0.035, posterHeight + 0.035),
        makeMaterial(PALETTE.parchment, 0.8, 0),
      )
      backing.position.z = 0.075
      group.add(backing)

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

      const spot = new THREE.SpotLight(0xfff5e8, 42, 15, Math.PI / 5.5, 0.58, 1.4)
      spot.position.set(isLeft ? -1.8 : 1.8, 2.72, poster.z + 1.9)
      spot.target = group
      scene.add(spot, spot.target)
      spotLights.push(spot)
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
        activePoster.scale.setScalar(1)
        const oldIndex = POSTERS.findIndex(poster => poster.id === activePoster.userData.projectId)
        if (oldIndex >= 0) frameMaterials[oldIndex].emissiveIntensity = 0
      }
      activePoster = nextGroup
      if (activePoster) {
        activePoster.scale.setScalar(1.025)
        const nextIndex = POSTERS.findIndex(poster => poster.id === activePoster.userData.projectId)
        if (nextIndex >= 0) {
          frameMaterials[nextIndex].emissive.setHex(PALETTE.ember)
          frameMaterials[nextIndex].emissiveIntensity = 0.22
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
      const insideX = poster.side === 'left' ? -2.05 : 2.05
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
      camera.position.set(0, 0, -scrollPath.progress * 65)
      lookTarget.set(0, 0, camera.position.z - 12)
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
        if (focusedPoster) {
          focusedPoster = null
          setFocusedId(null)
          if (focusTween) focusTween.kill()
          gsap.killTweensOf(camera.position)
          gsap.killTweensOf(lookTarget)
        }
        camera.position.z = -scrollPath.progress * 65
        lookTarget.set(0, 0, camera.position.z - 12)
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
      camera.lookAt(lookTarget)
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
      frameGeometry.dispose()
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
        <div className="hallway-preview__controls" aria-label="Gallery project navigation">
          <div className="hallway-preview__caption">
            {POSTERS.map((poster, index) => (
              <button
                className="hallway-project-button"
                type="button"
                key={poster.id}
                aria-pressed={focusedId === poster.id}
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
        </div>
      </div>
    </section>
  )
}