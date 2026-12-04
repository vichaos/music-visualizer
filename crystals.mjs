import * as THREE from 'three';
import { addDust, addGlow, randomSequence } from './world-common.mjs';

export function createCrystals(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090e20');
  scene.fog = new THREE.FogExp2('#131b32', .012);
  scene.environment = environment;
  scene.environmentIntensity = .9;
  scene.add(new THREE.HemisphereLight('#97b9e8', '#441816', 2));
  const key = new THREE.DirectionalLight('#ffb78a', 5);
  key.position.set(12, 15, 14);
  scene.add(key);
  const blueLight = new THREE.DirectionalLight('#7496ff', 3);
  blueLight.position.set(-12, 5, -10);
  scene.add(blueLight);
  const coreLight = new THREE.PointLight('#ff6934', 45, 30, 1.6);
  scene.add(coreLight);

  const cluster = new THREE.Group();
  scene.add(cluster);
  const random = randomSequence(87);
  const crystalMaterial = new THREE.MeshStandardMaterial({
    color: '#bc4d27', roughness: .22, metalness: .78, flatShading: true
  });
  const geometry = new THREE.ConeGeometry(1, 5, 5, 1);
  geometry.translate(0, 2.15, 0);
  const centerGeometry = new THREE.IcosahedronGeometry(2.3, 0);
  const center = new THREE.Mesh(centerGeometry, new THREE.MeshStandardMaterial({
    color: '#161926', metalness: .82, roughness: .18
  }));
  cluster.add(center);
  const shards = [];
  const axis = new THREE.Vector3(0, 1, 0);
  for (let index = 0; index < 42; index++) {
    const angle = index * 2.399963;
    const y = 1 - (index + .5) / 21;
    const radius = Math.sqrt(1 - y * y);
    const direction = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    const shard = new THREE.Mesh(geometry, crystalMaterial);
    shard.quaternion.setFromUnitVectors(axis, direction);
    shard.scale.set(.6 + random() * .8, .5 + random() * 1.05, .65 + random() * .6);
    cluster.add(shard);
    shards.push({ mesh: shard, direction, offset: .65 + random() * .7, phase: random() * 6.28 });
  }
  const emberMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff5f24').multiplyScalar(2.5) });
  const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(1.55, 1), emberMaterial);
  cluster.add(heart);
  const glow = addGlow(scene, texture, '#ff6831', [0, 0, 0], 17, .42);
  addGlow(scene, texture, '#306bd4', [-30, 5, -60], 85, .4);
  const orbit = new THREE.Group();
  scene.add(orbit);
  for (let index = 0; index < 75; index++) {
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(.25 + random() * 1.4, 0), crystalMaterial);
    const angle = random() * Math.PI * 2;
    const radius = 12 + random() * 42;
    mesh.position.set(Math.cos(angle) * radius, (random() - .5) * 35, Math.sin(angle) * radius);
    mesh.rotation.set(random() * 6, random() * 6, random() * 6);
    orbit.add(mesh);
  }
  const dust = addDust(scene, texture, '#ffc391', 900, 95, 83);

  return {
    scene,
    update(time, signal, camera) {
      cluster.rotation.set(Math.sin(time * .15) * .3, time * .16, time * .05);
      for (const shard of shards) {
        const spread = shard.offset + signal.bass * .65 + signal.impact * .32;
        shard.mesh.position.copy(shard.direction).multiplyScalar(spread + Math.sin(time * .4 + shard.phase) * .15);
      }
      heart.rotation.y = -time * .2;
      heart.scale.setScalar(1 + signal.bass * .11);
      coreLight.intensity = 35 + signal.bass * 35 + signal.impact * 20;
      glow.material.opacity = .25 + signal.mid * .2;
      orbit.rotation.y = -time * .025;
      orbit.rotation.z = Math.sin(time * .13) * .08;
      dust.rotation.y = time * .018;
      dust.material.opacity = .3 + signal.treble * .45;
      const angle = time * .105;
      const distance = 16 + Math.sin(time * .18) * 5;
      camera.position.set(Math.sin(angle) * distance, 3 + Math.sin(time * .21) * 4, Math.cos(angle) * distance);
      camera.lookAt(0, 0, 0);
      camera.rotateZ(Math.sin(time * .14) * .15);
      camera.fov = 68 + signal.impact * 2.5;
    }
  };
}
