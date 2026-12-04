import * as THREE from 'three';
import { addDust, addGlow, randomSequence } from './world-common.mjs';

export function createSanctuary(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b0f20');
  scene.fog = new THREE.FogExp2('#192438', .014);
  scene.environment = environment;
  scene.environmentIntensity = .85;
  scene.add(new THREE.HemisphereLight('#a8c9f2', '#241b2d', 1));
  const key = new THREE.DirectionalLight('#ffdcaa', 3.5);
  key.position.set(-18, 25, 12);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: .5, far: 100 });
  key.shadow.bias = -.0005;
  key.shadow.normalBias = .08;
  scene.add(key);
  const light = new THREE.PointLight('#628eff', 90, 90, 1.2);
  light.position.set(0, 2, -8);
  scene.add(light);
  const random = randomSequence(5119);
  const terrain = new THREE.PlaneGeometry(150, 150, 20, 20);
  terrain.rotateX(-Math.PI / 2);
  const positions = terrain.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), z = positions.getZ(i);
    positions.setY(i, -6 + random() * Math.min(7, Math.hypot(x,z) * .15));
  }
  terrain.computeVertexNormals();
  const floor = new THREE.Mesh(terrain, new THREE.MeshStandardMaterial({ color: '#242b44', metalness: .6, roughness: .34, flatShading: true }));
  floor.receiveShadow = true;
  scene.add(floor);
  const crystalMaterial = new THREE.MeshPhysicalMaterial({ color: '#8c98cf', metalness: .93, roughness: .1, clearcoat: 1, flatShading: true });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(3.2, 0), crystalMaterial);
  core.position.y = 2;
  core.castShadow = true;
  scene.add(core);
  const edgeMaterial = new THREE.MeshBasicMaterial({ color: '#88dcff', toneMapped: false });
  const gateGeometry = new THREE.TorusGeometry(5.5, .065, 6, 6);
  const gates = [];
  for (let i = 0; i < 3; i++) {
    const gate = new THREE.Mesh(gateGeometry, edgeMaterial);
    gate.position.y = 2;
    gate.scale.setScalar(1 + i * .16);
    scene.add(gate);
    gates.push(gate);
  }
  const petals = [];
  const petalGeometry = new THREE.SphereGeometry(1, 16, 10);
  const petalMaterial = new THREE.MeshStandardMaterial({ color: '#3c4663', metalness: .82, roughness: .22 });
  const jewelGeometry = new THREE.OctahedronGeometry(1.1);
  for (let i = 0; i < 12; i++) {
    const flower = new THREE.Group();
    const radius = i < 6 ? 11 : 22;
    const angle = i * Math.PI / 3 + (i < 6 ? 0 : .4);
    flower.position.set(Math.cos(angle) * radius, -3.5, Math.sin(angle) * radius - 5);
    const blades = [];
    for (let j = 0; j < 5; j++) {
      const hinge = new THREE.Group();
      hinge.rotation.y = j * Math.PI * 2 / 5;
      const blade = new THREE.Mesh(petalGeometry, petalMaterial);
      blade.position.set(0, 1.4, 1.3);
      blade.scale.set(.72, 2.5, .4);
      blade.castShadow = true;
      blade.receiveShadow = true;
      hinge.add(blade);
      flower.add(hinge);
      blades.push(blade);
    }
    const jewel = new THREE.Mesh(jewelGeometry, crystalMaterial);
    jewel.position.y = 1.4;
    jewel.castShadow = true;
    flower.add(jewel);
    scene.add(flower);
    petals.push({ flower, blades, jewel });
  }
  const raySource = new THREE.Vector3(0, 4, -32);
  const glow = addGlow(scene, texture, '#72aaff', raySource.toArray(), 48, .3);
  addDust(scene, texture, '#cbd6ff', 650, 100, 489);
  const cool = new THREE.Color('#5d9df9'), warm = new THREE.Color('#fbba90');
  return {
    scene, raySource, rayStrength: .25,
    update(time, signal, camera) {
      core.rotation.set(time * .16, time * .23, Math.sin(time * .2) * .3);
      core.position.y = 2 + Math.sin(time * .6) * .5;
      core.scale.setScalar(1 + signal.bass * .07);
      gates.forEach((gate, i) => {
        gate.rotation.set(Math.sin(time * .24 + i) * .3, Math.cos(time * .18 + i) * .3, time * (.12 + i * .035) + i * .2);
      });
      edgeMaterial.color.copy(cool).lerp(warm, .5 + Math.sin(time * .12) * .5).multiplyScalar(1.1 + signal.impact * .6);
      glow.material.color.copy(edgeMaterial.color);
      light.intensity = 70 + signal.bass * 80;
      petals.forEach(({ flower, blades, jewel }, i) => {
        flower.rotation.y = Math.sin(time * .2 + i) * .3;
        blades.forEach((blade, j) => { blade.rotation.x = .55 + Math.sin(time * .55 + i + j * .4) * .2 + signal.mid * .3; });
        jewel.rotation.set(time * .3 + i, time * .4, i);
        jewel.position.y = 1.6 + Math.sin(time * .6 + i) * .4;
      });
      camera.position.set(Math.sin(time * .13) * 13, 7 + Math.sin(time * .17) * 5, 23 + Math.cos(time * .11) * 6);
      camera.lookAt(0, 1, -2);
      camera.rotateZ(Math.sin(time * .12) * .2);
      camera.fov = 70;
    }
  };
}
