// Main entry point
import 'lenis/dist/lenis.css';
import './styles/site.css';
import './styles/hallway.css';
import './styles/hallway-fixes.css';
import { initNav } from './site/nav.js';
import { initHeroIntro } from './site/hero-intro.js';
import { initComparison } from './site/comparison.js';
import { initIndexView } from './site/index-view.js';
import { detect } from './hallway/capability.js';

const { syncHeader } = initNav();
initHeroIntro();
initComparison();
initIndexView();

const root = document.documentElement;
const caps = detect();
let hall = null;
let switching = false;

function decide() {
  if (caps.saved === '2d') return '2d';
  if (caps.saved === '3d' && caps.webgl && caps.eligible) return '3d';
  return caps.eligible ? '3d' : '2d';
}

async function setView(view, { persist = false } = {}) {
  if (switching || (view === '3d' && hall) || (view === '2d' && !hall && root.dataset.view === '2d')) return;
  switching = true;

  if (view === '2d' && hall) {
    hall.stop();
    hall = null;
  }

  root.dataset.view = view;
  const button = document.getElementById('toggle-view-btn');
  if (button) {
    button.setAttribute('aria-pressed', String(view === '3d'));
    const label = button.querySelector('.view-label');
    if (label) label.textContent = view === '3d' ? '2D index' : '3D hallway';
  }

  if (persist) {
    try { localStorage.setItem('view', view); } catch { /* storage may be blocked */ }
  }

  if (view === '3d') {
    try {
      const { start } = await import('./hallway/app.js');
      const instance = await start({ quality: caps.quality, onFail: () => {} });
      if (instance) hall = instance;
      else {
        root.dataset.view = '2d';
        if (button) {
          button.setAttribute('aria-pressed', 'false');
          const label = button.querySelector('.view-label');
          if (label) label.textContent = '3D hallway';
        }
        try { localStorage.setItem('view', '2d'); } catch { /* ignore */ }
      }
    } catch (error) {
      console.error('Unable to start 3D view; keeping the 2D portfolio.', error);
      root.dataset.view = '2d';
    }
  }

  window.scrollTo({ top: 0, behavior: 'instant' });
  syncHeader?.();
  switching = false;
}

const toggleButton = document.getElementById('toggle-view-btn');
toggleButton?.addEventListener('click', () => {
  setView(root.dataset.view === '3d' ? '2d' : '3d', { persist: true });
});

setView(decide());
