import * as THREE from 'three';
import { addDust, addGlow, randomSequence } from './world-common.mjs';

export function createShattered(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#182128');
  scene.fog = new THREE.FogExp2('#28323b', .018);
  scene.environment = environment;
  scene.environmentIntensity = .85;
  scene.add(new THREE.HemisphereLight('#c6d8e9', '#382c24', 1.4));
  const key = new THREE.DirectionalLight('#fff0cd', 6);
  key.position.set(-8, 12, 10);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#7cbbff', 4);
  rim.position.set(10, 0, -15);
  scene.add(rim);
  const raySource = new THREE.Vector3(-15, 12, -48);
  const glow = addGlow(scene, texture, '#ffdfb3', raySource.toArray(), 65, .8);
  glow.material.color.multiplyScalar(3);

  const geometry = new THREE.IcosahedronGeometry(3.2, 2);
  const vertices = geometry.attributes.position;
  const centers = new Float32Array(vertices.count * 3);
  const seeds = new Float32Array(vertices.count);
  const random = randomSequence(241);
  for (let face = 0; face < vertices.count; face += 3) {
    const center = new THREE.Vector3();
    for (let corner = 0; corner < 3; corner++) {
      center.add(new THREE.Vector3().fromBufferAttribute(vertices, face + corner));
    }
    center.multiplyScalar(1 / 3);
    const seed = random();
    for (let corner = 0; corner < 3; corner++) {
      center.toArray(centers, (face + corner) * 3);
      seeds[face + corner] = seed;
    }
  }
  geometry.setAttribute('faceCenter', new THREE.BufferAttribute(centers, 3));
  geometry.setAttribute('faceSeed', new THREE.BufferAttribute(seeds, 1));
  const burst = { value: 0 };
  const timeUniform = { value: 0 };
  const shellMaterial = new THREE.MeshStandardMaterial({
    color: '#484c50', metalness: .96, roughness: .17, flatShading: true, side: THREE.DoubleSide
  });
  shellMaterial.onBeforeCompile = shader => {
    shader.uniforms.uBurst = burst;
    shader.uniforms.uShellTime = timeUniform;
    shader.vertexShader = `
      attribute vec3 faceCenter;
      attribute float faceSeed;
      uniform float uBurst;
      uniform float uShellTime;
    ` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      vec3 axis = normalize(faceCenter);
      vec3 local = position - faceCenter;
      float angle = uShellTime * (.08 + faceSeed * .12) + uBurst * faceSeed;
      vec3 rotated = local * cos(angle) + cross(axis, local) * sin(angle) + axis * dot(axis, local) * (1. - cos(angle));
      vec3 transformed = faceCenter * (1.03 + uBurst * (.4 + faceSeed * 1.4)) + rotated * .92;
    `);
  };
  const coreMaterial = new THREE.MeshStandardMaterial({
    color: '#090c13', metalness: 1, roughness: .1
  });
  const coreGeometry = new THREE.SphereGeometry(2.35, 32, 24);
  const system = new THREE.Group();
  scene.add(system);
  const shells = [];
  for (let index = 0; index < 5; index++) {
    const group = new THREE.Group();
    group.position.set(Math.sin(index * 2.4) * 10, Math.cos(index * 2.1) * 5, 4 - index * 8.3);
    const shell = new THREE.Mesh(geometry, shellMaterial);
    shell.frustumCulled = false;
    group.add(shell, new THREE.Mesh(coreGeometry, coreMaterial));
    system.add(group);
    shells.push(shell);
  }
  const fragments = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.6), shellMaterial.clone(), 300);
  const transform = new THREE.Object3D();
  for (let index = 0; index < fragments.count; index++) {
    const angle = random() * Math.PI * 2;
    const radius = 7 + random() * 34;
    transform.position.set(Math.cos(angle) * radius, (random() - .5) * 42, Math.sin(angle) * radius);
    transform.rotation.set(random() * 6, random() * 6, random() * 6);
    transform.scale.set(.3 + random() * 1.8, .4 + random() * 3, .2 + random() * 1.8);
    transform.updateMatrix();
    fragments.setMatrixAt(index, transform.matrix);
  }
  scene.add(fragments);
  const dust = addDust(scene, texture, '#d4e9ff', 600, 90, 329);

  return {
    scene, raySource, rayStrength: .75,
    update(time, signal, camera) {
      burst.value = .15 + signal.bass * 2.3 + signal.impact * 1.8;
      timeUniform.value = time;
      system.rotation.y = Math.sin(time * .13) * .55;
      system.rotation.z = Math.sin(time * .19) * .17;
      shells.forEach((shell, index) => { shell.rotation.set(time * .1, -time * .15 + index, time * .08); });
      fragments.rotation.y = -time * .025;
      dust.rotation.y = time * .012;
      const angle = time * .06;
      camera.position.set(Math.sin(angle * 2) * 10, 3 + Math.sin(time * .17) * 5, 18 + Math.sin(time * .18) * 5);
      camera.lookAt(0, 0, -12);
      camera.rotateZ(Math.sin(time * .14) * .22);
      camera.fov = 76 + signal.impact * 3;
    }
  };
}
