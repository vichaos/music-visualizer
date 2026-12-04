import * as THREE from 'three';
import { addDust, addGlow, randomSequence } from './world-common.mjs';

export function createCircuit(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#071521');
  scene.fog = new THREE.FogExp2('#102533', .015);
  scene.environment = environment;
  scene.environmentIntensity = .85;
  scene.add(new THREE.HemisphereLight('#8dbdcc', '#28101f', .8));
  const key = new THREE.DirectionalLight('#8ae7ff', 3.5);
  key.position.set(-15, 20, -30);
  scene.add(key);
  const rim = new THREE.PointLight('#ff628d', 320, 80, 1.2);
  rim.position.set(12, 8, -25);
  scene.add(rim);
  const clock = { value: 0 }, energy = { value: 0 };
  const deform = (material, top) => {
    material.onBeforeCompile = shader => {
      shader.uniforms.uCircuitTime = clock;
      shader.uniforms.uCircuitEnergy = energy;
      shader.vertexShader = `
        uniform float uCircuitTime, uCircuitEnergy;
        varying float vCircuitPulse;
      ` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
        vec2 field = instanceMatrix[3].xz;
        float distanceToWave = length(field - vec2(sin(uCircuitTime * .25) * 12., -28.));
        float pulse = .5 + .5 * sin(distanceToWave * .5 - uCircuitTime * 1.8);
        float hill = exp(-distanceToWave * distanceToWave * .007);
        float height = .8 + pow(pulse, 3.) * (1.5 + uCircuitEnergy * 2.8) + hill * (4. + uCircuitEnergy * 4.);
        vec3 transformed = position;
        transformed.y = ${top ? 'height + .025' : '(position.y + .5) * height'};
        vCircuitPulse = pulse;
      `);
      if (top) {
        shader.fragmentShader = 'varying float vCircuitPulse;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= .22 + pow(vCircuitPulse, 5.) * 2.2;');
      }
    };
    material.customProgramCacheKey = () => `circuit-${top}`;
  };
  const columnsMaterial = new THREE.MeshStandardMaterial({ color: '#244751', metalness: .88, roughness: .26 });
  const outlineMaterial = new THREE.MeshBasicMaterial({ color: '#72f5e5', side: THREE.DoubleSide, toneMapped: false });
  deform(columnsMaterial, false);
  deform(outlineMaterial, true);
  const count = 44 * 64;
  const columns = new THREE.InstancedMesh(new THREE.CylinderGeometry(.63, .63, 1, 6), columnsMaterial, count);
  const rimGeometry = new THREE.RingGeometry(.56, .615, 6);
  rimGeometry.rotateX(-Math.PI / 2);
  rimGeometry.rotateY(Math.PI / 6);
  const outlines = new THREE.InstancedMesh(rimGeometry, outlineMaterial, count);
  const transform = new THREE.Object3D(), color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / 44), column = i % 44;
    transform.position.set((column - 21.5) * 1.13 + (row % 2) * .565, -5, 15 - row * .98);
    transform.updateMatrix();
    columns.setMatrixAt(i, transform.matrix);
    outlines.setMatrixAt(i, transform.matrix);
    color.set(i % 13 < 3 ? '#ff647f' : '#46bdb1');
    outlines.setColorAt(i, color);
  }
  columns.frustumCulled = outlines.frustumCulled = false;
  scene.add(columns, outlines);
  const shardMaterial = new THREE.MeshStandardMaterial({ color: '#dca9ad', metalness: .8, roughness: .18, emissive: '#e9527a', emissiveIntensity: .7, flatShading: true });
  const shards = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), shardMaterial, 240);
  shards.frustumCulled = false;
  scene.add(shards);
  const random = randomSequence(4106);
  const seeds = Array.from({ length: shards.count }, () => ({ x: (random() - .5) * 38, z: 8 - random() * 60, phase: random() * 6.28, size: .15 + random() * .65 }));
  const raySource = new THREE.Vector3(-22, 13, -60);
  addGlow(scene, texture, '#53bde3', raySource.toArray(), 50, .5);
  addDust(scene, texture, '#b4e1eb', 450, 100, 994);
  return {
    scene, raySource, rayStrength: .35,
    update(time, signal, camera) {
      clock.value = time;
      energy.value = signal.bass + signal.impact;
      seeds.forEach((seed, i) => {
        transform.position.set(seed.x, 1 + Math.sin(time * .6 + seed.phase) * 3 + signal.bass * 3, seed.z);
        transform.rotation.set(time * .35 + seed.phase, time * .24, seed.phase);
        transform.scale.set(seed.size, seed.size * 1.6, seed.size);
        transform.updateMatrix();
        shards.setMatrixAt(i, transform.matrix);
      });
      shards.instanceMatrix.needsUpdate = true;
      shardMaterial.emissiveIntensity = .3 + signal.treble * .8;
      rim.intensity = 230 + signal.impact * 220;
      camera.position.set(Math.sin(time * .11) * 17, 7 + Math.sin(time * .15) * 4, 17);
      camera.lookAt(Math.sin(time * .25) * 8, -1, -26);
      camera.rotateZ(Math.sin(time * .13) * .24);
      camera.fov = 73;
    }
  };
}
