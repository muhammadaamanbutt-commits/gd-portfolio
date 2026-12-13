import { useCallback, useState } from 'react'
import projects from '../data/projects.js'
import ProjectCard from './ProjectCard.jsx'
import ProjectDetailDrawer from './ProjectDetailDrawer.jsx'
import HallwayScene from './HallwayScene.jsx'
import '../hallway-scene.css'
import '../project-drawer.css'

export default function ProjectGallery() {
  const [activeProject, setActiveProject] = useState(null)
  const [sceneNavigation, setSceneNavigation] = useState(null)

  const openProject = useCallback(projectId => {
    const project = projects.find(item => item.id === projectId)
    if (project) setActiveProject(project)
  }, [])

  const closeProject = useCallback(() => setActiveProject(null), [])

  const navigateProject = useCallback(project => {
    setActiveProject(project)
    sceneNavigation?.focusProject(project.id)
  }, [sceneNavigation])

  return (
    <section className="gallery" id="work" aria-labelledby="work-title" tabIndex="-1">
      <h2 id="work-title" className="visually-hidden">Selected work</h2>
      <HallwayScene onProjectSelect={openProject} onSceneReady={setSceneNavigation} />
      {projects.map(project => (
        <ProjectCard key={project.id} project={project} onOpenDetails={() => openProject(project.id)} />
      ))}
      <ProjectDetailDrawer project={activeProject} projects={projects} onClose={closeProject} onNavigate={navigateProject} />
    </section>
  )
}
