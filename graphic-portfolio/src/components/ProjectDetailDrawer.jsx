import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export default function ProjectDetailDrawer({ project, originRect, initialImage, projects, onClose, onNavigate }) {
  const closeButtonRef = useRef(null)
  const previousFocusRef = useRef(null)
  const posterTargetRef = useRef(null)
  const flyingPosterRef = useRef(null)
  const [posterArrived, setPosterArrived] = useState(false)
  const [selectedImage, setSelectedImage] = useState(initialImage || project?.image)

  useLayoutEffect(() => {
    if (!project) return undefined
    const flying = flyingPosterRef.current
    let frame = 0
    if (!originRect || !flying || !posterTargetRef.current) return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      frame = requestAnimationFrame(() => setPosterArrived(true))
      return () => cancelAnimationFrame(frame)
    }

    const finish = event => {
      if (event.propertyName === 'width' || event.propertyName === 'height') {
        setPosterArrived(true)
      }
    }
    flying.addEventListener('transitionend', finish)
    frame = requestAnimationFrame(() => {
      const target = posterTargetRef.current?.getBoundingClientRect()
      if (!target) {
        setPosterArrived(true)
        return
      }
      flying.style.transition = 'left .78s cubic-bezier(.22, 1, .36, 1), top .78s cubic-bezier(.22, 1, .36, 1), width .78s cubic-bezier(.22, 1, .36, 1), height .78s cubic-bezier(.22, 1, .36, 1), border-radius .78s ease'
      flying.style.left = `${target.left}px`
      flying.style.top = `${target.top}px`
      flying.style.width = `${target.width}px`
      flying.style.height = `${target.height}px`
      flying.style.borderRadius = '2px'
    })
    return () => {
      cancelAnimationFrame(frame)
      flying.removeEventListener('transitionend', finish)
    }
  }, [project, originRect])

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
  const variants = [
    { image: project.alternateImage, label: project.alternateLabel, id: 'alternate' },
    { image: project.image, label: project.primaryLabel, id: 'primary' },
  ]

  return (
    <>
      {createPortal(
        <button ref={closeButtonRef} className="project-detail-screen__close" type="button" onClick={onClose} aria-label="Back to hallway" title="Back to hallway">
          <span className="project-detail-screen__close-icon" aria-hidden="true" />
        </button>,
        document.body
      )}
      <div className="project-drawer-backdrop project-detail-screen">
      <section className="project-detail-screen__panel" id="project-detail-panel" role="dialog" aria-modal="true" aria-labelledby="project-drawer-title" aria-describedby="project-drawer-description">
        <header className="project-detail-screen__topline">
          <span>{project.number} <i aria-hidden="true">/</i> SELECTED PROJECT</span>
        </header>

        <div className="project-detail-screen__body">
          <div className="project-detail-screen__art-column">
            <figure className="project-detail-screen__artwork">
              <div className="project-detail-screen__poster-target" ref={posterTargetRef}>
                <img
                  key={selectedImage}
                  className={!originRect || posterArrived ? 'is-visible' : 'is-hidden'}
                  src={selectedImage}
                  alt={`${project.title} — selected ${selectedImage === project.alternateImage ? project.alternateLabel : project.primaryLabel} artwork variant`}
                />
              </div>
              <figcaption>{project.caption}</figcaption>
            </figure>
            {originRect && !posterArrived && (
              <img
                ref={flyingPosterRef}
                className="project-detail-screen__flying-poster"
                src={initialImage || project.image}
                alt=""
                aria-hidden="true"
                style={{
                  left: originRect.left,
                  top: originRect.top,
                  width: originRect.width,
                  height: originRect.height,
                }}
              />
            )}
          </div>

          <div className="project-detail-screen__details">
            <p className="project-drawer__category">{project.category}</p>
            <h2 id="project-drawer-title">{project.title}</h2>
            <p className="project-drawer__tags">{project.tags}</p>
            <p className="project-drawer__description" id="project-drawer-description">{project.description}</p>
            <div className="project-drawer__variant" aria-label="Choose artwork variant">
              {variants.map(variant => (
                <button
                  className={`project-drawer__variant-choice${selectedImage === variant.image ? ' is-selected' : ''}`}
                  key={variant.id}
                  type="button"
                  onClick={() => setSelectedImage(variant.image)}
                  aria-pressed={selectedImage === variant.image}
                  aria-label={`Show ${variant.label} variant`}
                >
                  <img src={variant.image} alt="" />
                  <span>{variant.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <nav className="project-drawer__navigation project-detail-screen__navigation" aria-label="Project details navigation">
          <button type="button" onClick={() => onNavigate(previousProject)}><span aria-hidden="true">←</span><span><small>PREVIOUS</small>{previousProject.title}</span></button>
          <button type="button" onClick={() => onNavigate(nextProject)}><span><small>NEXT PROJECT</small>{nextProject.title}</span><span aria-hidden="true">→</span></button>
        </nav>
      </section>
      </div>
    </>
  )
}