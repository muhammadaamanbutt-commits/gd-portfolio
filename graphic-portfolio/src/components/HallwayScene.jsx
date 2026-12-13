import { useEffect, useRef } from 'react'
import * as THREE from 'three'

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

export default function HallwayScene() {
  const mountRef = useRef(null)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return undefined

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
    } catch {
      mount.dataset.webgl = 'unavailable'
      return undefined
    }

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(PALETTE.ash)
    scene.fog = new THREE.Fog(PALETTE.ash, 32, 88)

    const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 120)
    camera.position.set(0, 0, 0)
    camera.lookAt(0, 0, -12)

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    renderer.domElement.className = 'hallway-canvas'
    renderer.domElement.setAttribute('aria-hidden', 'true')
    mount.appendChild(renderer.domElement)

    const hallwayWidth = 10
    const hallwayHeight = 6
    const hallwayLength = 80
    const posterWidth = 3.2
    const posterHeight = 4.5
    const frameThickness = 0.15
    const corridorCenterZ = -hallwayLength / 2 + 5

    const hallway = new THREE.Group()
    const wallMaterial = makeMaterial(PALETTE.ash, 0.92, 0)
    const ceilingMaterial = makeMaterial(PALETTE.parchment, 0.94, 0)
    const floorMaterial = makeMaterial(0xc8b9b2, 0.42, 0.12)
    const trimMaterial = makeMaterial(PALETTE.maroon, 0.42, 0.18)
    const frameMaterial = makeMaterial(PALETTE.maroon, 0.32, 0.16)

    const floorGeometry = new THREE.PlaneGeometry(hallwayWidth, hallwayLength)
    const floor = new THREE.Mesh(floorGeometry, floorMaterial)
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

    // Restrained maroon skirting and ceiling rails add depth without turning the corridor red.
    for (const x of [-hallwayWidth / 2 + 0.035, hallwayWidth / 2 - 0.035]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, hallwayLength), trimMaterial)
      rail.position.set(x, -hallwayHeight / 2 + 0.12, corridorCenterZ)
      hallway.add(rail)
    }
    const ceilingRail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, hallwayLength), makeMaterial(PALETTE.crimson, 0.5, 0.08))
    ceilingRail.position.set(0, hallwayHeight / 2 - 0.08, corridorCenterZ)
    hallway.add(ceilingRail)

    scene.add(hallway)

    const ambient = new THREE.HemisphereLight(0xfff8ed, 0xb6a69d, 1.65)
    scene.add(ambient)
    const keyLight = new THREE.DirectionalLight(0xfff4e7, 1.25)
    keyLight.position.set(-2, 5.5, 3)
    scene.add(keyLight)

    const posterGroups = []
    const posterMaterials = []
    const posterGeometry = new THREE.PlaneGeometry(posterWidth, posterHeight)
    const frameGeometry = new THREE.BoxGeometry(0.16, posterHeight + frameThickness * 2, posterWidth + frameThickness * 2)
    const textureLoader = new THREE.TextureLoader()

    POSTERS.forEach((poster, index) => {
      const isLeft = poster.side === 'left'
      const x = isLeft ? -hallwayWidth / 2 + 0.11 : hallwayWidth / 2 - 0.11
      const rotationY = isLeft ? Math.PI / 2 : -Math.PI / 2
      const group = new THREE.Group()
      group.position.set(x, 0, poster.z)
      group.rotation.y = rotationY
      group.userData.projectId = poster.id

      const frame = new THREE.Mesh(frameGeometry, frameMaterial)
      frame.castShadow = true
      frame.receiveShadow = true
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
      group.add(imagePlane)

      const innerMat = makeMaterial(PALETTE.parchment, 0.8, 0)
      const backing = new THREE.Mesh(new THREE.PlaneGeometry(posterWidth + 0.035, posterHeight + 0.035), innerMat)
      backing.position.z = 0.075
      group.add(backing)

      scene.add(group)
      posterGroups.push(group)

      textureLoader.load(poster.image, texture => {
        texture.colorSpace = THREE.SRGBColorSpace
        texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8)
        imageMaterial.map = texture
        imageMaterial.needsUpdate = true
      }, undefined, () => {
        imageMaterial.color.set(index === 0 ? PALETTE.crimson : index === 1 ? PALETTE.parchment : PALETTE.maroon)
      })

      const spot = new THREE.SpotLight(0xfff5e8, 34, 15, Math.PI / 5.5, 0.58, 1.4)
      spot.position.set(isLeft ? -1.8 : 1.8, 2.72, poster.z + 1.9)
      spot.target = group
      spot.castShadow = index === 0
      spot.shadow.mapSize.set(512, 512)
      spot.shadow.bias = -0.00015
      scene.add(spot, spot.target)
    })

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

    let animationFrame = 0
    const render = () => {
      animationFrame = window.requestAnimationFrame(render)
      renderer.render(scene, camera)
    }
    render()

    return () => {
      window.cancelAnimationFrame(animationFrame)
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
      scene.traverse(object => {
        if (object.isLight) {
          object.shadow?.map?.dispose()
        }
      })
      floorGeometry.dispose()
      wallGeometry.dispose()
      frameGeometry.dispose()
      posterGeometry.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return (
    <section className="hallway-preview" aria-label="Three-dimensional portfolio gallery preview">
      <div className="hallway-preview__heading">
        <span className="hallway-preview__eyebrow">THE EXHIBITION · 01—03</span>
        <p>Selected work, presented in space.</p>
      </div>
      <div className="hallway-scene" ref={mountRef} data-webgl="ready">
        <div className="hallway-scene__fallback">
          <span>Three-dimensional preview requires WebGL.</span>
          <span>The project gallery below remains available.</span>
        </div>
      </div>
      <div className="hallway-preview__caption">NIGHTPULSE <span>·</span> EMBER &amp; ASH <span>·</span> FERRO COFFEE</div>
    </section>
  )
}
