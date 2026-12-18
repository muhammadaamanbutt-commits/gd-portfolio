import { lazy, memo, Suspense, useEffect, useState } from 'react'

const PROJECTS = [
  { id: 'nightpulse', number: '01', title: 'NightPulse' },
  { id: 'ember-ash', number: '02', title: 'Ember & Ash' },
  { id: 'ferro-coffee', number: '03', title: 'Ferro Coffee' },
]

const DESKTOP_QUERY = '(min-width: 54rem) and (hover: hover) and (pointer: fine)'
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

// Evaluate synchronously on initial client render to avoid flashing the 2D fallback before mounting 3D.
function getSupportsImmersive() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia(DESKTOP_QUERY).matches && !window.matchMedia(REDUCED_MOTION_QUERY).matches
}

// Kick off chunk download immediately at module evaluation on capable desktops to avoid a React-mount waterfall.
const loadHallwayScene = () => import('./HallwayScene.jsx')
if (getSupportsImmersive()) {
  loadHallwayScene()
}
const HallwayScene = lazy(loadHallwayScene)

// Structural stage shell matches HallwayScene geometry so Suspense has zero layout shift or blank collapse.
const HALLWAY_SUSPENSE_SHELL = (
  <section className="hallway-preview" aria-label="Interactive three-dimensional portfolio gallery">
    <div className="hallway-preview__stage">
      <div className="hallway-preview__heading">
        <span className="hallway-preview__eyebrow">THE EXHIBITION · 01—03</span>
        <p>Scroll to move through the gallery. Select a framed work to take a closer look.</p>
      </div>
      <div className="hallway-scene" aria-hidden="true" />
      <div className="hallway-progress" aria-hidden="true"><span className="hallway-progress__fill" /></div>
      <div className="hallway-preview__controls" aria-hidden="true">
        <div className="hallway-preview__caption">
          {PROJECTS.map(project => (
            <span className="hallway-project-button" key={project.id}>
              <span>{project.number}</span> {project.title}
            </span>
          ))}
        </div>
        <span className="hallway-preview__hint">SCROLL TO EXPLORE ↓</span>
        <span className="hallway-contact-link">GET IN TOUCH ↗</span>
      </div>
    </div>
  </section>
)

// Memoized so parent drawer state changes in ProjectGallery never re-render the hallway wrapper.
const HallwayExperience = memo(function HallwayExperience({ onProjectSelect, onSceneReady }) {
  const [supportsImmersive, setSupportsImmersive] = useState(getSupportsImmersive)

  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP_QUERY)
    const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY)
    const update = () => {
      const next = desktop.matches && !reducedMotion.matches
      if (next) loadHallwayScene()
      setSupportsImmersive(prev => (prev === next ? prev : next))
    }
    update()
    desktop.addEventListener('change', update)
    reducedMotion.addEventListener('change', update)
    return () => {
      desktop.removeEventListener('change', update)
      reducedMotion.removeEventListener('change', update)
    }
  }, [])

  if (!supportsImmersive) {
    return (
      <section className="hallway-2d" aria-label="Selected projects">
        <div className="hallway-2d__intro">
          <span className="hallway-2d__eyebrow">THE EXHIBITION · 01—03</span>
          <p>A considered view of selected work. Choose a project to explore its details.</p>
        </div>
        <nav className="hallway-2d__projects" aria-label="Choose a project">
          {PROJECTS.map(project => (
            <button type="button" key={project.id} aria-label={`Open ${project.title} project details`} onClick={() => onProjectSelect(project.id)}>
              <span>{project.number}</span>
              {project.title}
              <span aria-hidden="true">↗</span>
            </button>
          ))}
          <a className="hallway-2d__contact" href="mailto:muhammadaamanbutt@gmail.com" aria-label="Contact the designer by email">GET IN TOUCH <span aria-hidden="true">↗</span></a>
        </nav>
      </section>
    )
  }

  return (
    <Suspense fallback={HALLWAY_SUSPENSE_SHELL}>
      <HallwayScene onProjectSelect={onProjectSelect} onSceneReady={onSceneReady} />
    </Suspense>
  )
})

export default HallwayExperience
