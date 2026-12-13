import projects from '../data/projects.js'
import ProjectCard from './ProjectCard.jsx'
export default function ProjectGallery() { return <section className="gallery" id="work" aria-labelledby="work-title" tabIndex="-1"><h2 id="work-title" className="visually-hidden">Selected work</h2>{projects.map(project => <ProjectCard key={project.id} project={project} />)}</section> }
