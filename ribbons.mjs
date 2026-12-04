import * as THREE from 'three';
import { addDust, addGlow, randomSequence } from './world-common.mjs';

export function createRibbons(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#a6a7a0');
  scene.fog = new THREE.FogExp2('#a6a7a0', .019);
  scene.environment = environment;
  scene.environmentIntensity = 1.1;
  scene.add(new THREE.HemisphereLight('#e1e8ec', '#292a32', .85));
  const key = new THREE.DirectionalLight('#ffdfb0', 5);
  key.position.set(-12, 16, -30);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#9cc7fa', 3);
  rim.position.set(12, 10, 10);
  scene.add(rim);
  const raySource = new THREE.Vector3(-12, 14, -90);
  const glow = addGlow(scene, texture, '#ffe7c0', raySource.toArray(), 52, .75);
  glow.material.color.multiplyScalar(2.2);
  const material = new THREE.MeshStandardMaterial({
    color: '#242a32', metalness: .94, roughness: .2, side: THREE.DoubleSide
  });
  const random = randomSequence(921);
  const ribbons = [];
  const segments = 160;
  for (let index = 0; index < 8; index++) {
    const geometry = new THREE.PlaneGeometry(1, 1, 4, segments);
    geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    ribbons.push({
      mesh, phase: index / 8 * Math.PI * 2, radius: 7 + random() * 13,
      width: 2 + random() * 5, twist: .025 + random() * .04
    });
  }
  const spheres = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), material, 45);
  spheres.frustumCulled = false;
  const satellites = Array.from({ length: spheres.count }, () => ({
    z: random() * 160, angle: random() * Math.PI * 2, radius: 5 + random() * 17,
    size: .7 + random() ** 2 * 3.7
  }));
  const transform = new THREE.Object3D();
  scene.add(spheres);
  const dust = addDust(scene, texture, '#e3d7c8', 650, 100, 811);
  const warm = new THREE.Color('#bcb6a6'), cool = new THREE.Color('#5c7f9b');
  return {
    scene, raySource, rayStrength: .8,
    update(time, signal, camera) {
      const travel = time * 6;
      for (const ribbon of ribbons) {
        const positions = ribbon.mesh.geometry.attributes.position;
        for (let row = 0; row <= segments; row++) {
          const z = 24 - row / segments * 180;
          const path = z - travel;
          const angle = ribbon.phase + path * ribbon.twist + Math.sin(path * .045) * 1.1;
          const radius = ribbon.radius + Math.sin(path * .075 + ribbon.phase) * 3.8;
          const centerX = Math.cos(angle) * radius + Math.sin(path * .028) * 5;
          const centerY = Math.sin(angle) * radius;
          const roll = angle + Math.sin(path * .06 + ribbon.phase) * 1.7;
          const width = ribbon.width * (.45 + .55 * (1 + Math.sin(path * .05 + ribbon.phase)));
          for (let edge = 0; edge < 5; edge++) {
            const across = edge / 4 - .5;
            const offset = across * width;
            const dome = (1 - across * across * 4) * width * .16;
            positions.setXYZ(row * 5 + edge, centerX + Math.cos(roll) * offset, centerY + Math.sin(roll) * offset, z + dome);
          }
        }
        positions.needsUpdate = true;
        ribbon.mesh.geometry.computeVertexNormals();
      }
      satellites.forEach((satellite, index) => {
        const z = 23 - ((satellite.z + travel) % 170);
        const angle = satellite.angle + (z - travel) * .025;
        transform.position.set(Math.cos(angle) * satellite.radius, Math.sin(angle) * satellite.radius, z);
        transform.scale.setScalar(satellite.size * (1 + signal.bass * .035));
        transform.updateMatrix();
        spheres.setMatrixAt(index, transform.matrix);
      });
      spheres.instanceMatrix.needsUpdate = true;
      scene.background.copy(warm).lerp(cool, .5 + Math.sin(time * .06) * .5);
      scene.fog.color.copy(scene.background);
      dust.position.z = -30 + travel % 20;
      camera.position.set(Math.sin(time * .23) * 2.1, Math.cos(time * .19) * 1.5, 10);
      camera.lookAt(Math.sin(time * .16) * 6, Math.sin(time * .21) * 4, -35);
      camera.rotateZ(Math.sin(time * .18) * .32);
      camera.fov = 78 + signal.impact * 3;
    }
  };
}
