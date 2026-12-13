// Project drawer/modal with focus management
export function createDrawer(el, projects) {
  const $ = (id) => el.querySelector(id);
  const closeBtn = $('#modal-close-btn');
  let opener = null;
  let currentProject = null;

  function fill(p) {
    currentProject = p;
    $('#modal-num').textContent = p.num;
    $('#modal-title').textContent = p.title;
    $('#modal-cat').textContent = p.category;
    $('#modal-desc').textContent = p.desc;
    $('#modal-year').textContent = String(p.year);
    $('#modal-role').textContent = p.role;
    $('#modal-deliverables').textContent = p.deliverables.join(' · ');
    
    const tags = $('#modal-tags');
    tags.replaceChildren(...p.tags.map((t) => {
      const li = document.createElement('li');
      li.textContent = t;
      return li;
    }));
    
    el.querySelector('[data-variant="base"]').textContent = p.variantLabels.base;
    el.querySelector('[data-variant="alt"]').textContent = p.variantLabels.alt;
  }

  function trap(e) {
    if (e.key === 'Escape') { 
      e.preventDefault(); 
      api.onRequestClose?.(); 
      return; 
    }
    
    if (e.key !== 'Tab') return;
    
    const f = [...el.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])')].filter((n) => !n.disabled);
    const first = f[0], last = f.at(-1);
    
    if (e.shiftKey && document.activeElement === first) { 
      e.preventDefault(); 
      last.focus(); 
    } else if (!e.shiftKey && document.activeElement === last) { 
      e.preventDefault(); 
      first.focus(); 
    }
  }

  const api = {
    onRequestClose: null,
    onVariantChange: null,
    onNavigate: null,
    
    open(p, { returnFocusTo } = {}) {
      opener = returnFocusTo || document.activeElement;
      fill(p);
      el.hidden = false; 
      el.inert = false;
      requestAnimationFrame(() => el.classList.add('is-open'));
      closeBtn.focus({ preventScroll: true });
      document.addEventListener('keydown', trap);
      document.querySelector('.site-header').inert = true;
    },
    
    close() {
      el.classList.remove('is-open'); 
      el.inert = true;
      document.removeEventListener('keydown', trap);
      document.querySelector('.site-header').inert = false;
      setTimeout(() => { el.hidden = true; }, 650);
      opener?.focus?.({ preventScroll: true });
    },
    
    getCurrentProject() {
      return currentProject;
    }
  };
  
  closeBtn.addEventListener('click', () => api.onRequestClose?.());
  
  // Variant switching
  el.querySelectorAll('[data-variant]').forEach(btn => {
    btn.addEventListener('click', () => {
      const variant = btn.dataset.variant;
      el.querySelectorAll('[data-variant]').forEach(b => {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      api.onVariantChange?.(variant);
    });
  });
  
  // Prev/Next navigation
  $('#modal-prev').addEventListener('click', () => api.onNavigate?.('prev'));
  $('#modal-next').addEventListener('click', () => api.onNavigate?.('next'));
  
  return api;
}
