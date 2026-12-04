import * as THREE from 'three';
import { addDust, addGlow, randomSequence } from './world-common.mjs';

export function createFracture(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#19242f');
  scene.fog = new THREE.FogExp2('#28333d', .021);
  scene.environment = environment;
  scene.environmentIntensity = .85;
  scene.add(new THREE.HemisphereLight('#c6dbef', '#110d19', .9));
  const key = new THREE.DirectionalLight('#ffddb5', 5);
  key.position.set(-18, 14, -25);
  scene.add(key);
  const rim = new THREE.PointLight('#f077b8', 230, 70, 1.3);
  rim.position.set(0, 3, -23);
  scene.add(rim);
  const grid = new THREE.PlaneGeometry(100, 160, 55, 88);
  const jitter = randomSequence(824);
  for (let i = 0; i < grid.attributes.position.count; i++) {
    grid.attributes.position.setX(i, grid.attributes.position.getX(i) + (jitter() - .5) * 1.1);
    grid.attributes.position.setY(i, grid.attributes.position.getY(i) + (jitter() - .5) * 1.1);
  }
  const groundGeometry = grid.toNonIndexed();
  grid.dispose();
  groundGeometry.rotateX(-Math.PI / 2);
  const positions = groundGeometry.attributes.position;
  const centers = new Float32Array(positions.count * 3);
  for (let face = 0; face < positions.count; face += 3) {
    const x = (positions.getX(face) + positions.getX(face + 1) + positions.getX(face + 2)) / 3;
    const z = (positions.getZ(face) + positions.getZ(face + 1) + positions.getZ(face + 2)) / 3;
    for (let corner = 0; corner < 3; corner++) centers.set([x, 0, z], (face + corner) * 3);
  }
  groundGeometry.setAttribute('tileCenter', new THREE.BufferAttribute(centers, 3));
  const timeUniform = { value: 0 }, energy = { value: 0 };
  const material = new THREE.MeshStandardMaterial({
    color: '#59626b', metalness: .95, roughness: .23, flatShading: true, side: THREE.DoubleSide
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.uFieldTime = timeUniform;
    shader.uniforms.uFieldEnergy = energy;
    shader.vertexShader = `
      attribute vec3 tileCenter;
      uniform float uFieldTime, uFieldEnergy;
    ` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = tileCenter + (position - tileCenter) * .994;
      float ridge = sin(tileCenter.x * .23 + tileCenter.z * .14 + uFieldTime * .7);
      float wave = sin(position.x * .42 + uFieldTime) * cos(position.z * .28 - uFieldTime * .6);
      float eruption = exp(-length(tileCenter.xz - vec2(sin(uFieldTime * .3) * 9., 10.)) * .1);
      transformed.y += ridge * 1.3 + wave * .6 + eruption * uFieldEnergy * 3.;
    `);
  };
  const ground = new THREE.Mesh(groundGeometry, material);
  ground.frustumCulled = false;
  ground.position.set(0, -3, -36);
  scene.add(ground);
  const lava = new THREE.Mesh(new THREE.PlaneGeometry(100, 160), new THREE.MeshBasicMaterial({ color: '#63223f' }));
  lava.rotation.x = -Math.PI / 2;
  lava.position.set(0, -4.8, -36);
  scene.add(lava);
  const random = randomSequence(823);
  const shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), material.clone(), 420);
  shards.frustumCulled = false;
  const seeds = Array.from({ length: shards.count }, () => ({
    age: random(), angle: random() * Math.PI * 2, radius: random() * 5,
    size: .15 + random() * .75, speed: .13 + random() * .13
  }));
  const transform = new THREE.Object3D();
  scene.add(shards);
  const raySource = new THREE.Vector3(-14, 12, -55);
  const glow = addGlow(scene, texture, '#edb7ce', raySource.toArray(), 50, .5);
  glow.material.color.multiplyScalar(2.2);
  addDust(scene, texture, '#b5c8e3', 500, 90, 877);
  return {
    scene, raySource, rayStrength: .7,
    update(time, signal, camera) {
      timeUniform.value = time;
      energy.value = signal.bass + signal.impact;
      seeds.forEach((seed, index) => {
        const age = (time * seed.speed + seed.age) % 1;
        const radius = seed.radius + age * 10;
        transform.position.set(Math.sin(time * .3) * 9 + Math.cos(seed.angle) * radius, -2 + Math.sin(age * Math.PI) * (12 + signal.bass * 10), -26 + Math.sin(seed.angle) * radius);
        transform.rotation.set(time * seed.speed * 4 + index, time * .3 + index, age * 7);
        transform.scale.setScalar(seed.size * Math.sin(age * Math.PI));
        transform.updateMatrix();
        shards.setMatrixAt(index, transform.matrix);
      });
      shards.instanceMatrix.needsUpdate = true;
      rim.intensity = 150 + signal.impact * 180;
      camera.position.set(Math.sin(time * .13) * 11, 1.4 + (1 + Math.sin(time * .17)) * 2, 10 + Math.sin(time * .15) * 6);
      camera.lookAt(Math.sin(time * .3) * 8, -1, -28);
      camera.rotateZ(Math.sin(time * .1) * .13);
      camera.fov = 72 + signal.impact * 2;
    }
  };
}
