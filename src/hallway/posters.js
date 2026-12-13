// Build exactly one poster for each project, with shared geometry and lightweight lighting.
import * as THREE from 'three';
import { PROJECTS } from '../data/projects.js';
import { HALL } from './hallway.js';

export const POSTER = { w: 3.2, h: 4.5, frame: 0.15, depth: 0.1 };

export function buildPosters(scene, renderer, quality, onProgress) {
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_url, loaded, total) => onProgress?.(loaded / total);
  const loader = new THREE.TextureLoader(manager);
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 2);
  const textureCache = new Map();

  function loadShared(url, callback) {
    const cached = textureCache.get(url);
    if (cached) {
      if (cached.texture) callback(cached.texture);
      else cached.callbacks.push(callback);
      return;
    }
    textureCache.set(url, { texture: null, callbacks: [callback] });
    loader.load(url, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = maxAniso;
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      const entry = textureCache.get(url);
      entry.texture = texture;
      entry.callbacks.splice(0).forEach((fn) => fn(texture));
    });
  }

  const posters = [];
  const pickables = [];
  const frameGeometry = new THREE.BoxGeometry(POSTER.w + POSTER.frame, POSTER.h + POSTER.frame, POSTER.depth);
  const planeGeometry = new THREE.PlaneGeometry(POSTER.w, POSTER.h);

  for (const project of PROJECTS) {
    const group = new THREE.Group();
    const frameMaterial = new THREE.MeshStandardMaterial({
      color: 0x292126, roughness: 0.55, metalness: 0.25,
    });
    const frame = new THREE.Mesh(frameGeometry, frameMaterial);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const plane = new THREE.Mesh(planeGeometry, mat);
    plane.position.z = POSTER.depth / 2 + 0.005;
    group.add(frame, plane);

    const left = project.wallSide === 'left';
    const x = left ? -HALL.width / 2 + 0.1 : HALL.width / 2 - 0.1;
    group.position.set(x, 0, project.z);
    group.rotation.y = left ? Math.PI / 2 : -Math.PI / 2;
    const normal = new THREE.Vector3(left ? 1 : -1, 0, 0);
    const poster = { project, group, frame, plane, mat, normal, variant: 'base', aspect: POSTER.w / POSTER.h };

    poster.applyTexture = (url, cb) => loadShared(url, (texture) => {
      mat.map = texture;
      mat.needsUpdate = true;
      const aspect = texture.image.width / texture.image.height;
      poster.aspect = aspect;
      plane.scale.x = (aspect * POSTER.h) / POSTER.w;
      frame.scale.x = plane.scale.x;
      cb?.(texture);
    });
    poster.preloadAlt = () => loadShared(project.images2d.alt, (texture) => { poster.altTex = texture; });
    poster.applyTexture(project.images2d.base);

    frame.userData.poster = poster;
    plane.userData.poster = poster;

    // The poster artwork is self-lit; avoid extra per-poster lights.
    scene.add(group);
    posters.push(poster);
    pickables.push(plane, frame);
  }

  return { posters, pickables, manager, textureCache };
}

export function fitDistance(poster, camera, margin = 1.25) {
  const h = POSTER.h * margin;
  const w = POSTER.w * poster.group.children[1].scale.x * margin;
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  return Math.max(h / 2 / Math.tan(vFov / 2), w / 2 / Math.tan(hFov / 2));
}
