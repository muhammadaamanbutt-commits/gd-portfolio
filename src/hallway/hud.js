// HUD: reveal project information only after the visitor starts walking
import { gsap } from 'gsap';
import { SEGMENTS } from './rig.js';
import { PROJECTS } from '../data/projects.js';

export function createHUD() {
  const hud = document.getElementById('hud');
  const numEl = document.getElementById('hud-num');
  const titleEl = document.getElementById('hud-title');
  const hintEl = document.querySelector('.hud-hint');
  if (!hud || !numEl || !titleEl) return { update: () => {}, hideHint: () => {} };

  let currentIndex = -1;
  let active = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function update(progress) {
    const shouldShow = progress > 0.012;
    if (shouldShow !== active) {
      active = shouldShow;
      hud.classList.toggle('is-active', active);
    }
    if (!shouldShow) return;

    const stopIndex = Math.max(0, Math.min(SEGMENTS - 1, Math.floor(progress * SEGMENTS) - 1));
    const projectIndex = stopIndex % PROJECTS.length;
    if (projectIndex === currentIndex) return;
    currentIndex = projectIndex;

    const project = PROJECTS[projectIndex];
    const reveal = () => {
      numEl.textContent = String(projectIndex + 1).padStart(2, '0');
      titleEl.textContent = project.title;
      gsap.to([numEl, titleEl], { opacity: 1, y: 0, duration: 0.22 });
    };
    if (reducedMotion) reveal();
    else gsap.to([numEl, titleEl], { opacity: 0, y: -8, duration: 0.12, onComplete: reveal });
  }

  function hideHint() {
    if (hintEl) gsap.to(hintEl, { opacity: 0, duration: 0.35, onComplete: () => { hintEl.style.display = 'none'; } });
  }
  let scrolled = false;
  const checkScroll = () => {
    if (scrolled) return;
    scrolled = true;
    hideHint();
    try { sessionStorage.setItem('hallway-hint-seen', '1'); } catch {}
  };
  window.addEventListener('scroll', checkScroll, { once: true });
  return { update, hideHint };
}