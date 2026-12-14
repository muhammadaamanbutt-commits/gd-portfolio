import { lazy, Suspense, useEffect, useState } from 'react'

const HallwayScene = lazy(() => import('./HallwayScene.jsx'))

const PROJECTS = [
  { id: 'nightpulse', number: '01', title: 'NightPulse' },
  { id: 'ember-ash', number: '02', title: 'Ember & Ash' },
  { id: 'ferro-coffee', number: '03', title: 'Ferro Coffee' },
]

export default function HallwayExperience({ onProjectSelect, onSceneReady }) {
  const [supportsImmersive, setSupportsImmersive] = useState(false)

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 54rem) and (hover: hover) and (pointer: fine)')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setSupportsImmersive(desktop.matches && !reducedMotion.matches)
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
    <Suspense fallback={<div className="hallway-2d hallway-2d--loading"><span>Preparing the exhibition…</span></div>}>
      <HallwayScene onProjectSelect={onProjectSelect} onSceneReady={onSceneReady} />
    </Suspense>
  )
}