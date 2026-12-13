// Capability detection for 3D view
export function detect() {
  const mq = (q) => window.matchMedia(q).matches;
  const reducedMotion = mq('(prefers-reduced-motion: reduce)');
  const saveData = !!navigator.connection?.saveData;
  const coarse = mq('(pointer: coarse)');
  const narrow = mq('(max-width: 767px)');
  const mem = navigator.deviceMemory ?? 4;
  const cores = navigator.hardwareConcurrency ?? 4;

  let webgl = false;
  try {
    const c = document.createElement('canvas');
    webgl = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { /* ignore */ }

  let saved = null;
  try {
    saved = localStorage.getItem('view');
  } catch { /* ignore */ }

  const eligible = webgl && !reducedMotion && !saveData && !narrow;
  const quality = (coarse || mem <= 2 || cores <= 4) ? 'low' : 'high';

  return { eligible, webgl, reducedMotion, saveData, narrow, quality, saved };
}
