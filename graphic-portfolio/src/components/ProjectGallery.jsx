import { useCallback, useRef, useState } from 'react'
import projects from '../data/projects.js'
import ProjectCard from './ProjectCard.jsx'
import ProjectDetailDrawer from './ProjectDetailDrawer.jsx'
import HallwayExperience from './HallwayExperience.jsx'
import '../hallway-scene.css'
import '../project-drawer.css'

export default function ProjectGallery() {
  const [activeProject, setActiveProject] = useState(null)
  const sceneNavigationRef = useRef(null)
  const setSceneNavigation = useCallback(actions => { sceneNavigationRef.current = actions }, [])

  const openProject = useCallback(projectId => {
    const project = projects.find(item => item.id === projectId)
    if (project) {
      setActiveProject(project)
      sceneNavigationRef.current?.focusProject(projectId)
    }
  }, [])

  const closeProject = useCallback(() => {
    setActiveProject(null)
    sceneNavigationRef.current?.resetFocus()
  }, [])

  const navigateProject = useCallback(project => {
    setActiveProject(project)
    sceneNavigationRef.current?.focusProject(project.id)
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
      <ProjectDetailDrawer project={activeProject} projects={projects} onClose={closeProject} onNavigate={navigateProject} />
    </section>
  )
}
