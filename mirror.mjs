import * as THREE from 'three';
import { addDust, addGlow, randomSequence } from './world-common.mjs';

// A closed, tapered metal blade. Its curved cross sections retain real normals
// and reflections without allocating/deforming geometry during animation.
function curvedPlate(length, width, curl, depth) {
  const rows = 40, sides = 16;
  const positions = [], indices = [];
  for (let row = 0; row <= rows; row++) {
    const t = row / rows;
    const centerX = curl * (t * t * .75 + Math.sin(t * Math.PI) * .32);
    const centerZ = Math.sin(t * Math.PI) * depth;
    const radius = .018 + width * Math.pow(1 - t, .7) * (.6 + Math.sin(t * Math.PI) * .65);
    for (let side = 0; side < sides; side++) {
      const angle = side / sides * Math.PI * 2;
      positions.push(centerX + Math.cos(angle) * radius, t * length,
        centerZ + Math.sin(angle) * radius * .22);
      if (row < rows) {
        const a = row * sides + side, b = row * sides + (side + 1) % sides;
        indices.push(a, b + sides, b, a, a + sides, b + sides);
      }
    }
  }
  // The end rings are small but closed, including their underside at the root.
  for (let side = 1; side < sides - 1; side++) {
    indices.push(0, side, side + 1);
    const tip = rows * sides;
    indices.push(tip, tip + side + 1, tip + side);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createMirror(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#263344');
  scene.fog = new THREE.FogExp2('#34475c', .012);
  scene.environment = environment;
  scene.environmentIntensity = .85;
  scene.add(new THREE.HemisphereLight('#d4e8ff', '#101521', .65));
  const key = new THREE.DirectionalLight('#e4eeff', 3.1);
  key.position.set(2, 16, 17);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#7db8ff', 2.7);
  rim.position.set(-14, 5, -45);
  scene.add(rim);
  const apertureLight = new THREE.PointLight('#aad5ff', 280, 90, 1.4);
  apertureLight.position.set(0, 3, -27);
  scene.add(apertureLight);

  const chrome = new THREE.MeshPhysicalMaterial({
    color: '#bcc9d9', metalness: 1, roughness: .17, clearcoat: .35,
    clearcoatRoughness: .16, envMapIntensity: 1.15
  });
  const blackChrome = new THREE.MeshPhysicalMaterial({
    color: '#17212e', metalness: .98, roughness: .23, clearcoat: .5,
    clearcoatRoughness: .13, envMapIntensity: 1.25
  });
  const chamberMaterial = new THREE.MeshStandardMaterial({
    color: '#26313e', metalness: .85, roughness: .31, flatShading: true
  });
  const slitMaterial = new THREE.MeshStandardMaterial({
    color: '#8cbedc', metalness: .6, roughness: .24,
    emissive: '#acdfff', emissiveIntensity: .65
  });
  const bladeGeometry = curvedPlate(8, 1.1, -4.6, 1.7);
  const shoulderGeometry = curvedPlate(19, 4.3, -6, 3.7);
  const jawGeometry = curvedPlate(9, 2.5, -4.5, 2.8);
  const jointGeometry = new THREE.SphereGeometry(1, 20, 12);
  const barGeometry = new THREE.BoxGeometry(1, 1, 1);
  const gates = [];

  // These assemblies enclose the camera's route, with open apertures that show
  // the next mechanical layer. Mirrored parents share the same blade geometry.
  for (let layer = 0; layer < 4; layer++) {
    const gate = new THREE.Group();
    gate.position.z = -8 - layer * 31;
    scene.add(gate);
    const halves = [];
    for (const side of [-1, 1]) {
      const half = new THREE.Group();
      half.scale.x = side;
      gate.add(half);
      const shoulder = new THREE.Mesh(shoulderGeometry, blackChrome);
      shoulder.position.set(12, -12, 1.2);
      shoulder.rotation.set(.09, -.25, .05);
      half.add(shoulder);

      const cheek = new THREE.Mesh(jawGeometry, chrome);
      cheek.position.set(6.8, -9, 2.1);
      cheek.rotation.set(.1, -.35, -.16);
      half.add(cheek);
      const fingers = [];
      for (let finger = 0; finger < 5; finger++) {
        const hinge = new THREE.Group();
        hinge.position.set(5.7 + finger * 1.55, .8 - finger * .75, -finger * .3);
        const blade = new THREE.Mesh(bladeGeometry, finger % 2 ? blackChrome : chrome);
        blade.scale.set(1 - finger * .06, 1.05 + finger * .12, 1);
        hinge.add(blade);
        const joint = new THREE.Mesh(jointGeometry, blackChrome);
        joint.scale.set(.75, 1, .7);
        hinge.add(joint);
        half.add(hinge);
        fingers.push(hinge);
      }
      // Small luminous slits trace the crown; they do not turn its whole surface
      // emissive, so the environment still defines the chrome reflections.
      const slit = new THREE.Mesh(barGeometry, slitMaterial);
      slit.position.set(6.3, -.5, 2.3);
      slit.scale.set(3.4, .08, .12);
      slit.rotation.z = .17;
      half.add(slit);
      halves.push({ half, shoulder, cheek, fingers, slit });
    }
    gates.push({ gate, halves });
  }

  // Angular walls, ceiling and floor surround the smooth mechanisms. Every
  // structure has its opposite partner so the depth reads as a single chamber.
  const walls = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), chamberMaterial, 192);
  const ribs = new THREE.InstancedMesh(barGeometry, blackChrome, 72);
  const seams = new THREE.InstancedMesh(barGeometry, slitMaterial, 36);
  scene.add(walls, ribs, seams);
  const random = randomSequence(1935);
  const transform = new THREE.Object3D();
  for (let pair = 0; pair < 96; pair++) {
    const z = 22 - random() * 170;
    const y = (random() - .5) * 37;
    const x = 20 + random() * 9;
    const size = 3 + random() * 5;
    const angle = random() * .9;
    for (let sideIndex = 0; sideIndex < 2; sideIndex++) {
      const side = sideIndex ? 1 : -1;
      transform.position.set(x * side, y, z);
      transform.rotation.set(angle, side * angle, side * .3);
      transform.scale.set(size * .8, size * 1.8, size * 1.6);
      transform.updateMatrix();
      walls.setMatrixAt(pair * 2 + sideIndex, transform.matrix);
    }
  }
  for (let frame = 0; frame < 18; frame++) {
    const z = 20 - frame * 9;
    for (let part = 0; part < 4; part++) {
      const side = part % 2 ? 1 : -1;
      const upright = part < 2;
      transform.position.set(upright ? side * 19 : 0, upright ? 0 : side * 16, z);
      transform.rotation.set(0, 0, upright ? side * .14 : 0);
      transform.scale.set(upright ? 1.2 : 40, upright ? 34 : 1.1, 1.7);
      transform.updateMatrix();
      ribs.setMatrixAt(frame * 4 + part, transform.matrix);
    }
    for (let sideIndex = 0; sideIndex < 2; sideIndex++) {
      const side = sideIndex ? 1 : -1;
      transform.position.set(side * 15, -14, z + 1);
      transform.rotation.set(0, 0, side * .22);
      transform.scale.set(.09, 1.6, 4.5);
      transform.updateMatrix();
      seams.setMatrixAt(frame * 2 + sideIndex, transform.matrix);
    }
  }
  walls.instanceMatrix.needsUpdate = true;
  ribs.instanceMatrix.needsUpdate = true;
  seams.instanceMatrix.needsUpdate = true;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 240), blackChrome);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -17, -70);
  scene.add(floor);
  const raySource = new THREE.Vector3(0, 5, -112);
  const glow = addGlow(scene, texture, '#c4e4ff', raySource.toArray(), 50, .48);
  const dust = addDust(scene, texture, '#a4bfdb', 520, 130, 1936);
  dust.material.opacity = .23;
  const white = new THREE.Color('#e6efff');
  const blue = new THREE.Color('#77adff');

  return {
    scene, mirror: true, raySource, rayStrength: .3,
    update(time, signal, camera, calm = false) {
      // Keep this world independently frozen for direct preview/test callers too.
      const t = calm ? 8 : time;
      const bass = calm ? .23 : signal.bass;
      const mid = calm ? .18 : signal.mid;
      const treble = calm ? .12 : signal.treble;
      const impact = calm ? 0 : signal.impact;
      const opening = .5 + .5 * Math.sin(t * .38);
      for (let layer = 0; layer < gates.length; layer++) {
        const { gate, halves } = gates[layer];
        gate.position.z = -8 - layer * 31 + Math.sin(t * .23 + layer * .7) * 3;
        gate.position.y = Math.sin(t * .17 + layer * .8) * 1.5;
        gate.rotation.x = Math.sin(t * .15 + layer * .9) * .1;
        const spread = 1 + Math.sin(t * .24 + layer * .6) * .035;
        gate.scale.set(spread, 1, 1);
        for (const { half, shoulder, cheek, fingers, slit } of halves) {
          half.position.x = half.scale.x * (opening * .6 + bass * .9 + impact * .45);
          shoulder.rotation.y = -.25 + Math.sin(t * .3 + layer) * .14;
          shoulder.rotation.z = .05 + opening * .075 + bass * .06;
          cheek.rotation.z = -.24 + opening * .2 + bass * .15;
          cheek.rotation.x = .1 + Math.sin(t * .29 + layer) * .13;
          for (let finger = 0; finger < fingers.length; finger++) {
            const hinge = fingers[finger];
            hinge.rotation.set(
              -.13 + Math.sin(t * .32 + finger * .3 + layer) * .16,
              Math.sin(t * .21 + finger * .35) * .12,
              .28 - finger * .14 - opening * .26 - bass * .2 - impact * .12
            );
          }
          slit.scale.x = 3.4 + mid * .7;
        }
      }
      const coolMix = .5 + Math.sin(t * .12) * .5;
      key.color.copy(white).lerp(blue, coolMix);
      slitMaterial.emissive.copy(white).lerp(blue, coolMix);
      slitMaterial.emissiveIntensity = .5 + treble * .75 + impact * .4;
      apertureLight.intensity = 230 + bass * 130 + impact * 100;
      glow.material.opacity = .38 + mid * .12;
      dust.position.z = Math.sin(t * .1) * 8;
      dust.material.opacity = .18 + treble * .16;
      camera.position.set(Math.sin(t * .18) * 2.4, .6 + Math.sin(t * .2) * 3.2,
        13 + Math.sin(t * .23) * 8);
      camera.lookAt(0, 1.5 + Math.sin(t * .15) * 1.7, -35);
      camera.rotateZ(Math.sin(t * .13) * .12);
      camera.fov = 74 + bass * 2 + impact * 2;
    }
  };
}
