// Compact hallway sized for the three featured projects.
import * as THREE from 'three';

export const HALL = { width: 10, height: 6, length: 75, zFront: 5 };
export const zBack = HALL.zFront - HALL.length;

export function buildHallway(scene) {
  const group = new THREE.Group();
  const centerZ = HALL.zFront - HALL.length / 2;
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x12060a, roughness: 0.9 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x1c0a0f, roughness: 0.72, metalness: 0.12 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xff6a3d });

  const floorGeometry = new THREE.PlaneGeometry(HALL.width, HALL.length);
  const floor = new THREE.Mesh(floorGeometry, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -HALL.height / 2, centerZ);

  const ceiling = new THREE.Mesh(floorGeometry, wallMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, HALL.height / 2, centerZ);

  const wallGeometry = new THREE.PlaneGeometry(HALL.length, HALL.height);
  const left = new THREE.Mesh(wallGeometry, wallMat);
  left.rotation.y = Math.PI / 2;
  left.position.set(-HALL.width / 2, 0, centerZ);

  const right = new THREE.Mesh(wallGeometry, wallMat);
  right.rotation.y = -Math.PI / 2;
  right.position.set(HALL.width / 2, 0, centerZ);

  const endWall = new THREE.Mesh(new THREE.PlaneGeometry(HALL.width, HALL.height), wallMat);
  endWall.position.set(0, 0, zBack);

  const stripGeometry = new THREE.BoxGeometry(0.06, 0.035, HALL.length);
  for (const x of [-1.6, 1.6]) {
    const strip = new THREE.Mesh(stripGeometry, glowMat);
    strip.position.set(x, HALL.height / 2 - 0.03, centerZ);
    group.add(strip);
  }

  group.add(floor, ceiling, left, right, endWall);
  scene.add(group);
  scene.add(new THREE.AmbientLight(0x5c0e16, 1.25));

  const fill = new THREE.DirectionalLight(0xffb18a, 0.55);
  fill.position.set(-2, 5, 2);
  scene.add(fill);

  return { group, materials: [wallMat, floorMat, glowMat] };
}
