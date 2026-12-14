import { useCallback, useRef, useState } from 'react'
import projects from '../data/projects.js'
import ProjectCard from './ProjectCard.jsx'
import ProjectDetailDrawer from './ProjectDetailDrawer.jsx'
import HallwayExperience from './HallwayExperience.jsx'
import '../hallway-scene.css'
import '../project-drawer.css'

export default function ProjectGallery() {
  const [activeSelection, setActiveSelection] = useState(null)
  const sceneNavigationRef = useRef(null)
  const selectionSequenceRef = useRef(0)
  const setSceneNavigation = useCallback(actions => { sceneNavigationRef.current = actions }, [])

  const openProject = useCallback((projectId, originRect = null, visibleImage = null) => {
    const project = projects.find(item => item.id === projectId)
    if (project) setActiveSelection({
      project,
      originRect,
      initialImage: visibleImage || project.image,
      key: ++selectionSequenceRef.current,
    })
  }, [])

  const closeProject = useCallback(() => {
    setActiveSelection(null)
    sceneNavigationRef.current?.resetFocus()
  }, [])

  const navigateProject = useCallback(project => {
    setActiveSelection({
      project,
      originRect: null,
      initialImage: project.image,
      key: ++selectionSequenceRef.current,
    })
  }, [])

  return (
    <section className="gallery" id="work" aria-labelledby="work-title" tabIndex="-1">
      <h2 id="work-title" className="visually-hidden">Selected work</h2>
      <HallwayExperience onProjectSelect={openProject} onSceneReady={setSceneNavigation} />
      {projects.map(project => (
        <div className="project-card-entry" key={project.id}>
          <ProjectCard project={project} />
          <div className="project-card-entry__action">
            <button className="project-card__details" type="button" onClick={() => openProject(project.id)}>
              Explore project <span aria-hidden="true">↗</span>
            </button>
          </div>
        </div>
      ))}
      <ProjectDetailDrawer
        key={activeSelection?.key ?? 'closed'}
        project={activeSelection?.project ?? null}
        originRect={activeSelection?.originRect ?? null}
        initialImage={activeSelection?.initialImage ?? null}
        projects={projects}
        onClose={closeProject}
        onNavigate={navigateProject}
      />
    </section>
  )
}
