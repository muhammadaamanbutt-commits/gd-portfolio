import { useEffect, useState } from 'react'
export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  useEffect(() => { const close = e => { if (e.key === 'Escape') setMenuOpen(false) }; document.addEventListener('keydown', close); return () => document.removeEventListener('keydown', close) }, [])
  const closeMenu = () => setMenuOpen(false)
  return <><a className="skip-link" href="#main">Skip to content</a><header className="site-header" id="top"><nav className={`nav container${menuOpen ? ' is-open' : ''}`} aria-label="Primary navigation"><a className="nav-logo" href="#top" onClick={closeMenu}>AAMAN BUTT</a><button className="nav-toggle" type="button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="primaryMenu" onClick={() => setMenuOpen(v => !v)}><svg className="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 7h18M3 17h18" /></svg><svg className="close-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" /></svg></button><ul className="nav-links" id="primaryMenu"><li><a href="#work" onClick={closeMenu}>Work</a></li><li><a href="#contact" onClick={closeMenu}>Contact</a></li></ul></nav></header></>
}
