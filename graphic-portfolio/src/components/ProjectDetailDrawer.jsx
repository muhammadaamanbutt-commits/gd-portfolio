import { useEffect, useRef } from 'react'

export default function ProjectDetailDrawer({ project, projects, onClose, onNavigate }) {
  const closeButtonRef = useRef(null)
  const previousFocusRef = useRef(null)

  useEffect(() => {
    if (!project) return undefined
    previousFocusRef.current = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    const panel = document.getElementById('project-detail-panel')
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = panel?.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    panel?.addEventListener('keydown', onKeyDown)
    return () => {
      panel?.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      requestAnimationFrame(() => previousFocusRef.current?.focus?.())
    }
  }, [project, onClose])

  if (!project) return null

  const currentIndex = projects.findIndex(item => item.id === project.id)
  const previousProject = projects[(currentIndex - 1 + projects.length) % projects.length]
  const nextProject = projects[(currentIndex + 1) % projects.length]

  return (
    <div className="project-drawer-backdrop" onMouseDown={event => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <aside className="project-drawer" id="project-detail-panel" role="dialog" aria-modal="true" aria-labelledby="project-drawer-title" aria-describedby="project-drawer-description">
        <div className="project-drawer__topline">
          <span>{project.number} <i aria-hidden="true">/</i> SELECTED PROJECT</span>
          <button ref={closeButtonRef} className="project-drawer__close" type="button" onClick={onClose} aria-label="Close project details">
            <span aria-hidden="true">×</span><span className="project-drawer__close-label">Close</span>
          </button>
        </div>
        <div className="project-drawer__content">
          <p className="project-drawer__category">{project.category}</p>
          <h2 id="project-drawer-title">{project.title}</h2>
          <p className="project-drawer__tags">{project.tags}</p>
          <figure className="project-drawer__artwork">
            <img src={project.image} alt={`${project.title} — featured project artwork`} />
            <figcaption>{project.caption}</figcaption>
          </figure>
          <p className="project-drawer__description" id="project-drawer-description">{project.description}</p>
          <div className="project-drawer__variant" aria-label="Artwork variants">
            <figure><img src={project.alternateImage} alt={`${project.title} ${project.alternateLabel} variant`} loading="lazy" /><figcaption>{project.alternateLabel}</figcaption></figure>
            <figure><img src={project.image} alt={`${project.title} ${project.primaryLabel} edition`} loading="lazy" /><figcaption>{project.primaryLabel}</figcaption></figure>
          </div>
        </div>
        <nav className="project-drawer__navigation" aria-label="Project details navigation">
          <button type="button" onClick={() => onNavigate(previousProject)}><span aria-hidden="true">←</span><span><small>PREVIOUS</small>{previousProject.title}</span></button>
          <button type="button" onClick={() => onNavigate(nextProject)}><span><small>NEXT PROJECT</small>{nextProject.title}</span><span aria-hidden="true">→</span></button>
        </nav>
      </aside>
    </div>
  )
}
