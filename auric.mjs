import * as THREE from 'three';
import { addDust, addGlow, randomSequence } from './world-common.mjs';

export function createAuric(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#111b27');
  scene.fog = new THREE.FogExp2('#25313c', .014);
  scene.environment = environment;
  scene.environmentIntensity = 1.2;
  scene.add(new THREE.HemisphereLight('#cce3ff', '#342408', 1));
  const sun = new THREE.DirectionalLight('#ffe1a0', 4.5);
  sun.position.set(-18, 24, -20);
  scene.add(sun);
  const blue = new THREE.PointLight('#3299ff', 270, 65, 1.25);
  blue.position.set(7, 7, -12);
  scene.add(blue);
  const clock = { value: 0 }, energy = { value: 0 };
  const gold = new THREE.MeshStandardMaterial({ color: '#bb9143', metalness: .92, roughness: .26, flatShading: true });
  gold.onBeforeCompile = shader => {
    shader.uniforms.uAuricTime = clock;
    shader.uniforms.uAuricEnergy = energy;
    shader.vertexShader = 'uniform float uAuricTime, uAuricEnergy;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = position;
      vec2 field = instanceMatrix[3].xz;
      float wave = sin(field.x * .15 + uAuricTime * .5) * cos(field.y * .13 - uAuricTime * .3);
      transformed.y += (wave * 1.4 + uAuricEnergy * (.3 + .7 * wave * wave)) / instanceMatrix[1].y;
    `);
  };
  const random = randomSequence(1805);
  const rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), gold, 3600);
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < rocks.count; i++) {
    const x = (i % 60 - 29.5) * 1.22 + (random() - .5) * .7;
    const z = Math.floor(i / 60) * -1.35 + 18;
    const ridge = Math.sin(x * .16) * Math.cos(z * .12) * 2.5;
    transform.position.set(x, -4 + ridge, z);
    transform.rotation.set(0, random() * 6.28, 0);
    transform.scale.set(.5 + random() * .4, .6 + random() * 1.7, .5 + random() * .4);
    transform.updateMatrix();
    rocks.setMatrixAt(i, transform.matrix);
    color.setHSL(.1 + random() * .03, .45, .3 + random() * .35);
    rocks.setColorAt(i, color);
  }
  rocks.frustumCulled = false;
  scene.add(rocks);
  const jewels = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshPhysicalMaterial({
    color: '#188ff3', metalness: .72, roughness: .14, clearcoat: 1, emissive: '#076db0', emissiveIntensity: .25
  }), 160);
  const seeds = Array.from({ length: jewels.count }, () => ({
    x: (random() - .5) * 66, z: 14 - random() * 82, phase: random() * 6.28, size: .25 + random() * .65
  }));
  jewels.frustumCulled = false;
  scene.add(jewels);
  const orbMaterial = new THREE.MeshPhysicalMaterial({ color: '#d9bd74', metalness: 1, roughness: .17, clearcoat: .7 });
  orbMaterial.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vOrbPosition;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrbPosition = position;');
    shader.fragmentShader = 'varying vec3 vOrbPosition;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 n = normalize(vOrbPosition);
      float seam = min(abs(n.x), min(abs(n.y + .12), abs(n.z)));
      diffuseColor.rgb *= mix(.045, 1., smoothstep(.025, .055, seam));
    `);
  };
  const orbGeometry = new THREE.SphereGeometry(1, 56, 36);
  const orbs = [[0, 2, -16, 4.8], [-15, -.2, -36, 3], [18, 1, -44, 4]].map(([x,y,z,size]) => {
    const orb = new THREE.Mesh(orbGeometry, orbMaterial);
    orb.position.set(x,y,z);
    orb.scale.setScalar(size);
    scene.add(orb);
    return orb;
  });
  const raySource = new THREE.Vector3(-22, 20, -65);
  addGlow(scene, texture, '#ffe6a0', raySource.toArray(), 52, .65);
  addDust(scene, texture, '#e5cf9e', 600, 100, 923);
  return {
    scene, raySource, rayStrength: .42,
    update(time, signal, camera) {
      clock.value = time;
      energy.value = signal.bass * 1.4 + signal.impact;
      seeds.forEach((seed, i) => {
        const ridge = Math.sin(seed.x * .16) * Math.cos(seed.z * .12) * 2.5;
        transform.position.set(seed.x, -1.7 + ridge + Math.sin(time * .5 + seed.phase) * .7 + signal.bass * .8, seed.z);
        transform.rotation.set(time * .13 + seed.phase, time * .2 + seed.phase, 0);
        transform.scale.setScalar(seed.size);
        transform.updateMatrix();
        jewels.setMatrixAt(i, transform.matrix);
      });
      jewels.instanceMatrix.needsUpdate = true;
      orbs.forEach((orb, i) => { orb.rotation.set(time * .09 + i, time * .12 + i, Math.sin(time * .15 + i) * .2); });
      blue.intensity = 220 + signal.treble * 100;
      camera.position.set(Math.sin(time * .12) * 14, 6 + Math.sin(time * .17) * 4, 12 + Math.sin(time * .1) * 6);
      camera.lookAt(0, 0, -20);
      camera.rotateZ(Math.sin(time * .13) * .16);
      camera.fov = 67 + signal.impact * 2;
    }
  };
}
