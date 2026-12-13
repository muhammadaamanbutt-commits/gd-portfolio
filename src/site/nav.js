// Navigation module
export function initNav() {
  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const nav = document.querySelector('.nav');
  const toggle = document.getElementById('navToggle');
  const menu = document.getElementById('primaryMenu');
  if (!header || !nav || !toggle || !menu) {
    console.warn('Navigation elements not found');
    return { syncHeader: () => {} };
  }

  const desktop = window.matchMedia('(min-width: 54rem)');
  const watchMedia = (query, callback) => {
    if (query.addEventListener) query.addEventListener('change', callback);
    else query.addListener(callback);
  };
  const syncHeader = () => {
    const height = header.getBoundingClientRect().height;
    root.style.setProperty('--header-height', `${height}px`);
    const pinned = getComputedStyle(header).position === 'sticky';
    root.style.scrollPaddingBlockStart = pinned ? `${height + 16}px` : '1rem';
  };
  const setMenu = (open, returnFocus = false) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    syncHeader();
    if (returnFocus) toggle.focus();
  };

  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      event.preventDefault();
      setMenu(false, true);
    }
  });

  menu.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link) return;
    if (link.getAttribute('href') === '#contact' && root.dataset.view === '3d') {
      event.preventDefault();
      root.classList.add('contact-requested');
      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (link.getAttribute('href') === '#work' && root.dataset.view === '3d') {
      event.preventDefault();
      document.getElementById('hallway-track')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (!desktop.matches) setMenu(false);
  });

  nav.addEventListener('click', (event) => {
    if (event.target.closest('.nav-logo')) {
      root.classList.remove('contact-requested');
      if (root.dataset.view === '3d') window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
  nav.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !nav.contains(event.relatedTarget)) setMenu(false);
  });
  document.addEventListener('click', (event) => {
    if (!nav.classList.contains('is-open')) return;
    if (!nav.contains(event.target)) setMenu(false);
  });

  let lastNavFocus = null;
  nav.addEventListener('focusin', (event) => { lastNavFocus = event.target; });
  document.addEventListener('focusin', (event) => { if (!nav.contains(event.target)) lastNavFocus = null; });
  watchMedia(desktop, () => {
    const active = document.activeElement === document.body ? lastNavFocus : document.activeElement;
    setMenu(false);
    if (desktop.matches && active === toggle) menu.querySelector('a')?.focus();
    if (!desktop.matches && menu.contains(active)) toggle.focus();
  });

  root.classList.add('js');
  syncHeader();
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(syncHeader);
    observer.observe(header);
  }
  window.addEventListener('resize', syncHeader, { passive: true });
  if (document.fonts) document.fonts.ready.then(syncHeader);
  window.addEventListener('pageshow', syncHeader);
  return { syncHeader };
}