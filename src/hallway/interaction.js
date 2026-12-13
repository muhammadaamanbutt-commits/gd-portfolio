// Interaction: hover, click-to-zoom, raycasting
import * as THREE from 'three';
import { gsap } from 'gsap';

export function createInteraction({ container, camera, pickables, rig, onOpen }) {
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered = null;
  const pick = (cx, cy) => {
    ndc.set((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit ? hit.object.userData.poster : null;
  };
  const setHover = (poster) => {
    if (poster === hovered) return;
    if (hovered) {
      gsap.to(hovered.mat, { emissiveIntensity: 0, duration: 0.3 });
      gsap.to(hovered.frame.material, { emissiveIntensity: 0, duration: 0.3 });
    }
    hovered = poster;
    container.style.cursor = poster ? 'pointer' : '';
    if (poster) {
      gsap.to(poster.mat, { emissiveIntensity: 0.18, duration: 0.3 });
      gsap.to(poster.frame.material, { emissiveIntensity: 0.7, duration: 0.3 });
    }
  };
  const onMove = (event) => {
    rig.setMouse((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
    if (event.pointerType !== 'mouse' || rig.mode !== 'scroll') return;
    setHover(pick(event.clientX, event.clientY));
  };
  let down = null;
  const onDown = (event) => { down = { x: event.clientX, y: event.clientY, t: performance.now() }; };
  const onUp = (event) => {
    if (!down) return;
    const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
    const elapsed = performance.now() - down.t;
    down = null;
    if (moved > 8 || elapsed > 450 || rig.mode !== 'scroll') return;
    const poster = pick(event.clientX, event.clientY);
    if (poster) onOpen(poster);
  };
  container.addEventListener('pointermove', onMove);
  container.addEventListener('pointerdown', onDown);
  container.addEventListener('pointerup', onUp);
  container.addEventListener('pointerleave', () => setHover(null));
  return {
    clearHover: () => setHover(null),
    destroy() {
      container.removeEventListener('pointermove', onMove);
      container.removeEventListener('pointerdown', onDown);
      container.removeEventListener('pointerup', onUp);
    },
  };
}