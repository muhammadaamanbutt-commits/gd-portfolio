// Performance-focused Three.js stage setup with a warm, visible gallery atmosphere.
import * as THREE from 'three';

export function createStage(canvas, quality) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    alpha: false,
    stencil: false,
    depth: true,
  });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1c0b10);
  scene.fog = new THREE.FogExp2(0x1c0b10, 0.0065);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 120);
  const dprCap = quality === 'high' ? 1.35 : 1;
  let dpr = Math.min(window.devicePixelRatio || 1, dprCap);

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  resize();
  return {
    renderer, scene, camera, resize,
    getDpr: () => dpr,
    setDpr(value) { dpr = Math.max(1, Math.min(value, dprCap)); resize(); },
  };
}
