import * as THREE from 'three';
import { addDust, addGlow, randomSequence } from './world-common.mjs';

export function createRift(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#718a9b');
  scene.fog = new THREE.FogExp2('#718a9b', .012);
  scene.environment = environment;
  scene.environmentIntensity = .4;
  scene.add(new THREE.HemisphereLight('#b9d9ed', '#100c16', .4));
  const blue = new THREE.DirectionalLight('#93d4ff', 3.2);
  blue.position.set(0, 12, -70);
  scene.add(blue);
  const amber = new THREE.PointLight('#ff6039', 420, 75, 1.3);
  amber.position.set(2, -3, -12);
  scene.add(amber);
  const material = new THREE.MeshStandardMaterial({ color: '#17202a', metalness: .88, roughness: .2, flatShading: true });
  const walls = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), material, 260);
  walls.frustumCulled = false;
  scene.add(walls);
  const random = randomSequence(383);
  const chunks = Array.from({length: walls.count}, (_, index) => ({
    side: index % 2 ? 1 : -1, z: random() * 170, y: (random() - .5) * 45,
    offset: 11 + random() * 8, size: 2 + random() * 6, angle: random() * 6
  }));
  const transform = new THREE.Object3D();
  const raySource = new THREE.Vector3(0, 4, -105);
  const sun = addGlow(scene, texture, '#c7edff', raySource.toArray(), 38, .85);
  sun.material.color.multiplyScalar(3);
  addGlow(scene, texture, '#ff704a', [-7, -10, -55], 45, .7);
  const dust = addDust(scene, texture, '#fce5ce', 900, 85, 389);
  return {
    scene, raySource, rayStrength: .65,
    update(time, signal, camera) {
      chunks.forEach((chunk, index) => {
        const z = 20 - ((chunk.z + time * 5.7) % 170);
        const bend = Math.sin(z * .027 + time * .06) * 4;
        transform.position.set(chunk.side * chunk.offset + bend, chunk.y + Math.sin(z * .05) * 3, z);
        transform.rotation.set(chunk.angle + Math.sin(time * .12) * .15, chunk.angle * .4, chunk.side * .5);
        transform.scale.set(chunk.size * .8, chunk.size * (1.5 + signal.bass * .15), chunk.size * 1.3);
        transform.updateMatrix();
        walls.setMatrixAt(index, transform.matrix);
      });
      walls.instanceMatrix.needsUpdate = true;
      amber.intensity = 350 + signal.impact * 250;
      dust.position.z = time * 3 % 20;
      camera.position.set(Math.sin(.27 + time * .06) * 4 + Math.sin(time * .23), Math.sin(time * .17) * 2.5, 10);
      camera.lookAt(Math.sin(-45 * .027 + time * .06) * 4, Math.cos(time * .2) * 3, -45);
      camera.rotateZ(Math.sin(time * .16) * .23);
      camera.fov = 78 + signal.impact * 3;
    }
  };
}
