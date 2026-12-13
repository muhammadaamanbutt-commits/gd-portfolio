// Index view scroll and poster visibility management
export function initIndexView() {
  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const hero = document.querySelector('.hero');
  const gallery = document.querySelector('.gallery');
  const progress = document.querySelector('.scroll-progress');
  const stages = [...document.querySelectorAll('.poster-stage')];

  if (!header || !hero || !gallery || !progress) {
    console.warn('Index view elements not found');
    return;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const viewportTilt = window.matchMedia('(hover: none), (pointer: coarse), (pointer: none)');

  const watchMedia = (query, callback) => {
    if (query.addEventListener) query.addEventListener('change', callback);
    else query.addListener(callback);
  };

  let framePending = false;
  let headerPinned = false;
  let posterBounds = [];

  const measurePosters = () => {
    const angle = 2 * Math.PI / 180;
    posterBounds = stages.map(stage => {
      const rect = stage.getBoundingClientRect();
      return {
        stage,
        padX: Math.max(0, (rect.width * Math.cos(angle) + rect.height * Math.sin(angle) - rect.width) / 2) + 4,
        padY: Math.max(0, (rect.height * Math.cos(angle) + rect.width * Math.sin(angle) - rect.height) / 2) + 4
      };
    });
  };

  const updateScroll = () => {
    framePending = false;
    const viewport = window.visualViewport;
    const top = viewport ? viewport.offsetTop : 0;
    const left = viewport ? viewport.offsetLeft : 0;
    const bottom = top + (viewport ? viewport.height : window.innerHeight);
    const right = left + (viewport ? viewport.width : root.clientWidth);
    const headerBottom = headerPinned ? Math.max(top, header.getBoundingClientRect().bottom) : top;
    const range = root.scrollHeight - root.clientHeight;
    progress.style.transform = `scaleX(${range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0})`;

    const galleryVisible = getComputedStyle(gallery).display !== 'none';
    // In 3D mode the 2D gallery is intentionally hidden; do not inert the
    // visible hero just because the hidden gallery has a zero-sized rect.
    hero.inert = galleryVisible && gallery.getBoundingClientRect().top <= headerBottom;

    if (!galleryVisible) {
      for (const item of posterBounds) item.stage.classList.remove('is-fully-visible');
      return;
    }

    for (const item of posterBounds) {
      const { stage, padX, padY } = item;
      const rect = stage.getBoundingClientRect();
      const fullyVisible = viewportTilt.matches && !reducedMotion.matches &&
        rect.top - padY >= headerBottom && rect.bottom + padY <= bottom &&
        rect.left - padX >= left && rect.right + padX <= right;
      stage.classList.toggle('is-fully-visible', fullyVisible);
    }
  };

  const queueScroll = () => {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(updateScroll);
  };

  const syncHeader = () => {
    const height = header.getBoundingClientRect().height;
    root.style.setProperty('--header-height', `${height}px`);
    headerPinned = getComputedStyle(header).position === 'sticky';
    root.style.scrollPaddingBlockStart = headerPinned ? `${height + 16}px` : '1rem';
    measurePosters();
    queueScroll();
  };

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(syncHeader);
    observer.observe(header);
    stages.forEach(stage => observer.observe(stage));
  }

  window.addEventListener('scroll', queueScroll, { passive: true });
  window.addEventListener('resize', syncHeader, { passive: true });

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncHeader, { passive: true });
    window.visualViewport.addEventListener('scroll', queueScroll, { passive: true });
  }

  watchMedia(viewportTilt, syncHeader);
  watchMedia(reducedMotion, queueScroll);

  syncHeader();
}
