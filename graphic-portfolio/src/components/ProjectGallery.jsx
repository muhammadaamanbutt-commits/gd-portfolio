import projects from '../data/projects.js'
import ProjectCard from './ProjectCard.jsx'
import HallwayScene from './HallwayScene.jsx'
import '../hallway-scene.css'

export default function ProjectGallery() {
  return (
    <section className="gallery" id="work" aria-labelledby="work-title" tabIndex="-1">
      <h2 id="work-title" className="visually-hidden">Selected work</h2>
      <HallwayScene />
      {projects.map(project => <ProjectCard key={project.id} project={project} />)}
    </section>
  )
}
