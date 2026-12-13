// Camera rig for one pass through the three featured posters.
import * as THREE from 'three';
import { gsap } from 'gsap';
import { PROJECTS } from '../data/projects.js';
import { fitDistance } from './posters.js';

export const STOPS_Z = [
  5,
  ...PROJECTS.map((project) => project.z + 4),
  PROJECTS.at(-1).z - 10,
];
export const SEGMENTS = STOPS_Z.length - 1;
export const stopProgress = (posterIndex) => (posterIndex + 1) / SEGMENTS;

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function pathZ(progress) {
  const p = Math.min(Math.max(progress, 0), 1);
  const segment = p * SEGMENTS;
  const index = Math.min(Math.floor(segment), SEGMENTS - 1);
  const t = segment - index;
  return STOPS_Z[index] + (STOPS_Z[index + 1] - STOPS_Z[index]) * easeInOut(t);
}

export function createRig(camera, { onModeChange } = {}) {
  const pose = { x: 0, y: 0, z: STOPS_Z[0], lx: 0, ly: 0, lz: STOPS_Z[0] - 10, sway: 1, shift: 0 };
  const mouse = { x: 0, y: 0 };
  const sway = { x: 0, y: 0 };
  const lookTarget = new THREE.Vector3();
  let mode = 'scroll';
  let target = 0;
  let smooth = 0;
  let lastShift = 0;

  const setMode = (value) => { mode = value; onModeChange?.(value); };
  const scrollPose = (p) => {
    const z = pathZ(p);
    return { x: 0, y: 0, z, lx: 0, ly: 0, lz: z - 10 };
  };

  function update(dt) {
    if (mode === 'scroll') {
      smooth += (target - smooth) * (1 - Math.exp(-dt * 8));
      Object.assign(pose, scrollPose(smooth));
    }

    sway.x += (mouse.x * 0.18 - sway.x) * 0.08;
    sway.y += (mouse.y * 0.14 - sway.y) * 0.08;
    camera.position.set(pose.x + sway.x * pose.sway, pose.y + sway.y * pose.sway, pose.z);
    lookTarget.set(pose.lx, pose.ly, pose.lz);
    camera.lookAt(lookTarget);

    if (Math.abs(pose.shift - lastShift) > 0.5) {
      const w = window.innerWidth, h = window.innerHeight;
      if (Math.abs(pose.shift) > 0.5) camera.setViewOffset(w, h, pose.shift, 0, w, h);
      else camera.clearViewOffset();
      lastShift = pose.shift;
    }
  }

  function zoomTo(poster, { onArrive } = {}) {
    if (mode === 'tween') return;
    const wasScroll = mode === 'scroll';
    setMode('tween');
    const dist = fitDistance(poster, camera);
    const point = poster.group.position;
    const dest = point.clone().addScaledVector(poster.normal, dist);
    gsap.to(pose, {
      x: dest.x, y: dest.y, z: dest.z, lx: point.x, ly: point.y, lz: point.z,
      sway: 0.08, duration: 1.35, ease: 'power2.inOut',
      onComplete: () => { setMode('inspect'); onArrive?.(poster, wasScroll); },
    });
  }

  function release({ onDone, progress } = {}) {
    if (mode !== 'inspect') return;
    setMode('tween');
    if (progress != null) target = smooth = progress;
    gsap.to(pose, {
      ...scrollPose(smooth), sway: 1, shift: 0, duration: 1.1, ease: 'power2.out',
      onComplete: () => { setMode('scroll'); onDone?.(); },
    });
  }

  return {
    pose, update, zoomTo, release,
    get mode() { return mode; },
    setProgress(p) { target = p; },
    jumpTo(p) { target = smooth = p; },
    setMouse(nx, ny) { mouse.x = nx; mouse.y = -ny; },
    setShift(px, duration = 0.45) { gsap.to(pose, { shift: px, duration, ease: 'power2.out' }); },
  };
}
