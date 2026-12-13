// Warm, gallery-like corridor with a sculptural feature wall at its end.
import * as THREE from 'three';

export const HALL = { width: 10, height: 6, length: 75, zFront: 5 };
export const zBack = HALL.zFront - HALL.length;

export function buildHallway(scene) {
  const group = new THREE.Group();
  const centerZ = HALL.zFront - HALL.length / 2;

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x34252a, roughness: 0.88, metalness: 0.08,
    emissive: 0x100b0d, emissiveIntensity: 0.16,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x392d2b, roughness: 0.48, metalness: 0.22,
    emissive: 0x100b09, emissiveIntensity: 0.12,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0x292326, roughness: 0.78, metalness: 0.12,
    emissive: 0x120e10, emissiveIntensity: 0.2,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb17a4d, roughness: 0.34, metalness: 0.78,
    emissive: 0x321b0c, emissiveIntensity: 0.18,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x17191a, roughness: 0.42, metalness: 0.62,
  });
  const warmGlow = new THREE.MeshBasicMaterial({ color: 0xffbd82 });
  const ivoryGlow = new THREE.MeshBasicMaterial({ color: 0xffe4bd });

  const floorGeometry = new THREE.PlaneGeometry(HALL.width, HALL.length);
  const floor = new THREE.Mesh(floorGeometry, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -HALL.height / 2, centerZ);

  const ceiling = new THREE.Mesh(floorGeometry, ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, HALL.height / 2, centerZ);

  const wallGeometry = new THREE.PlaneGeometry(HALL.length, HALL.height);
  const left = new THREE.Mesh(wallGeometry, wallMat);
  left.rotation.y = Math.PI / 2;
  left.position.set(-HALL.width / 2, 0, centerZ);

  const right = new THREE.Mesh(wallGeometry, wallMat);
  right.rotation.y = -Math.PI / 2;
  right.position.set(HALL.width / 2, 0, centerZ);

  // The end is a designed destination, not a flat red wall.
  const endMat = new THREE.MeshStandardMaterial({
    color: 0x202729, roughness: 0.82, metalness: 0.22,
    emissive: 0x080d0f, emissiveIntensity: 0.12,
  });
  const endWall = new THREE.Mesh(new THREE.PlaneGeometry(HALL.width, HALL.height), endMat);
  endWall.position.set(0, 0, zBack);

  // Fine brass reveals around the corridor.
  const longTrim = new THREE.BoxGeometry(0.045, 0.045, HALL.length);
  for (const x of [-HALL.width / 2 + 0.12, HALL.width / 2 - 0.12]) {
    for (const y of [-HALL.height / 2 + 0.12, HALL.height / 2 - 0.12]) {
      const trim = new THREE.Mesh(longTrim, brassMat);
      trim.position.set(x, y, centerZ);
      group.add(trim);
    }
  }

  // Ceiling coves and luminous panels.
  const coveGeo = new THREE.BoxGeometry(0.12, 0.055, HALL.length - 2);
  for (const x of [-1.9, 1.9]) {
    const cove = new THREE.Mesh(coveGeo, warmGlow);
    cove.position.set(x, HALL.height / 2 - 0.12, centerZ);
    group.add(cove);
  }

  const panelGeo = new THREE.BoxGeometry(2.35, 0.045, 5.2);
  const panelFrameGeo = new THREE.BoxGeometry(2.55, 0.07, 5.4);
  for (const z of [-4, -17, -30, -43, -56, -68]) {
    const frame = new THREE.Mesh(panelFrameGeo, darkMetal);
    frame.position.set(0, HALL.height / 2 - 0.16, z);
    const panel = new THREE.Mesh(panelGeo, ivoryGlow);
    panel.position.set(0, HALL.height / 2 - 0.11, z);
    group.add(frame, panel);
  }

  // Floor inlays create a quiet perspective guide.
  const floorLineGeo = new THREE.BoxGeometry(0.035, 0.025, HALL.length - 1);
  for (const x of [-2.15, 2.15]) {
    const line = new THREE.Mesh(floorLineGeo, warmGlow);
    line.position.set(x, -HALL.height / 2 + 0.035, centerZ);
    group.add(line);
  }
  const centerInlay = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.012, HALL.length - 2), brassMat,
  );
  centerInlay.position.set(0, -HALL.height / 2 + 0.018, centerZ);
  group.add(centerInlay);

  // Portal ribs and wall sconces.
  const ribSideGeo = new THREE.BoxGeometry(0.11, HALL.height - 0.35, 0.12);
  const ribTopGeo = new THREE.BoxGeometry(HALL.width - 0.25, 0.11, 0.12);
  for (const z of [-8, -27, -47, -66]) {
    for (const x of [-HALL.width / 2 + 0.13, HALL.width / 2 - 0.13]) {
      const rib = new THREE.Mesh(ribSideGeo, brassMat);
      rib.position.set(x, 0, z);
      group.add(rib);
    }
    const lintel = new THREE.Mesh(ribTopGeo, brassMat);
    lintel.position.set(0, HALL.height / 2 - 0.13, z);
    group.add(lintel);
  }

  const sconceGeo = new THREE.BoxGeometry(0.035, 1.65, 0.16);
  for (const z of [-10, -30, -50, -68]) {
    for (const side of [-1, 1]) {
      const sconce = new THREE.Mesh(sconceGeo, ivoryGlow);
      sconce.position.set(side * (HALL.width / 2 - 0.075), 0.2, z);
      group.add(sconce);
    }
  }

  // Feature-wall composition: a monumental brass halo, luminous core,
  // and a stepped dark plinth. It gives the final camera position a focal point.
  const featureZ = zBack + 0.22;
  const featureFrame = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 4.8, 0.22), darkMetal,
  );
  featureFrame.position.set(0, 0.05, featureZ);
  group.add(featureFrame);

  const haloOuter = new THREE.Mesh(
    new THREE.TorusGeometry(1.72, 0.055, 10, 96), brassMat,
  );
  haloOuter.position.set(0, 0.42, featureZ + 0.16);
  group.add(haloOuter);

  const haloInner = new THREE.Mesh(
    new THREE.TorusGeometry(1.43, 0.018, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0xffd6a5 }),
  );
  haloInner.position.set(0, 0.42, featureZ + 0.19);
  group.add(haloInner);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 32, 24),
    new THREE.MeshStandardMaterial({
      color: 0xffc58d, roughness: 0.28, metalness: 0.18,
      emissive: 0xff8c49, emissiveIntensity: 0.8,
    }),
  );
  core.position.set(0, 0.42, featureZ + 0.1);
  group.add(core);

  // Fine radial markers give the halo a crafted, graphic-design feel.
  const markerGeo = new THREE.BoxGeometry(0.045, 0.22, 0.035);
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const marker = new THREE.Mesh(markerGeo, brassMat);
    marker.position.set(Math.sin(angle) * 1.95, 0.42 + Math.cos(angle) * 1.95, featureZ + 0.2);
    marker.rotation.z = -angle;
    group.add(marker);
  }

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.42, 0.8), darkMetal,
  );
  plinth.position.set(0, -2.35, featureZ + 0.48);
  group.add(plinth);

  const plinthTop = new THREE.Mesh(
    new THREE.BoxGeometry(2.95, 0.045, 0.88), brassMat,
  );
  plinthTop.position.set(0, -2.12, featureZ + 0.48);
  group.add(plinthTop);

  // Tall illuminated side blades frame the terminal installation.
  const bladeGeo = new THREE.BoxGeometry(0.055, 3.8, 0.06);
  for (const x of [-2.25, 2.25]) {
    const blade = new THREE.Mesh(bladeGeo, warmGlow);
    blade.position.set(x, 0.05, featureZ + 0.24);
    group.add(blade);
  }

  group.add(floor, ceiling, left, right, endWall);
  scene.add(group);

  scene.add(new THREE.HemisphereLight(0xffe1c5, 0x30383a, 1.35));
  scene.add(new THREE.AmbientLight(0xffd4b0, 0.5));

  for (const z of [-10, -31, -52]) {
    const pool = new THREE.PointLight(0xffbd8b, 26, 22, 1.8);
    pool.position.set(0, 2.15, z);
    scene.add(pool);
  }

  const frontFill = new THREE.PointLight(0xffdfbd, 18, 26, 1.7);
  frontFill.position.set(0, 1.7, 2);
  scene.add(frontFill);

  const endAccent = new THREE.PointLight(0xffc18c, 42, 16, 1.5);
  endAccent.position.set(0, 1.0, zBack + 3.4);
  scene.add(endAccent);

  return { group, materials: [wallMat, floorMat, ceilingMat, brassMat, darkMetal, warmGlow, ivoryGlow, endMat] };
}
