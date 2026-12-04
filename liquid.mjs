import * as THREE from 'three';
import { addDust, addGlow, randomSequence } from './world-common.mjs';

export function createLiquid(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#6a7791');
  scene.fog = new THREE.FogExp2('#6a7791', .017);
  scene.environment = environment;
  scene.environmentIntensity = 1.1;
  scene.add(new THREE.HemisphereLight('#d4e4f9', '#241320', .8));
  const light = new THREE.DirectionalLight('#ffc8ad', 4);
  light.position.set(4, 15, -12);
  scene.add(light);
  const rim = new THREE.DirectionalLight('#a9d1ff', 3);
  rim.position.set(-15, 5, -30);
  scene.add(rim);
  const raySource = new THREE.Vector3(18, 7, -65);
  const glow = addGlow(scene, texture, '#ffe1ce', raySource.toArray(), 50, .65);
  glow.material.color.multiplyScalar(2.3);
  const geometry = new THREE.SphereGeometry(1, 48, 32);
  const timeUniform = { value: 0 }, amplitude = { value: .3 };
  const material = new THREE.MeshPhysicalMaterial({
    color: '#1b202b', metalness: .98, roughness: .12, clearcoat: 1, clearcoatRoughness: .1
  });
  const deform = shader => {
    shader.uniforms.uLiquidTime = timeUniform;
    shader.uniforms.uAmplitude = amplitude;
    shader.vertexShader = `
      uniform float uLiquidTime, uAmplitude;
      vec3 deformLiquid(vec3 p) {
        float wave = sin(p.x * 3.8 + uLiquidTime * .6) * cos(p.y * 3.1 - uLiquidTime * .44) * sin(p.z * 3.4 + uLiquidTime * .35);
        vec3 result = p * (1. + wave * uAmplitude);
        result.x += sin(p.y * 3. + uLiquidTime * .4) * .12;
        result.z += cos(p.y * 2.6 + uLiquidTime * .3) * .1;
        return result;
      }
    ` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `
      #include <beginnormal_vertex>
      vec3 tangentDirection = normalize(cross(normal, abs(normal.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.)));
      vec3 bitangentDirection = normalize(cross(normal, tangentDirection));
      vec3 surface = deformLiquid(position);
      vec3 alongTangent = deformLiquid(normalize(position + tangentDirection * .003)) - surface;
      vec3 alongBitangent = deformLiquid(normalize(position + bitangentDirection * .003)) - surface;
      objectNormal = normalize(cross(alongTangent, alongBitangent));
    `);
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = deformLiquid(position);');
  };
  material.onBeforeCompile = deform;
  const reflectionMaterial = material.clone();
  reflectionMaterial.transparent = true;
  reflectionMaterial.opacity = .28;
  reflectionMaterial.depthWrite = false;
  reflectionMaterial.onBeforeCompile = deform;
  const bodies = [];
  const random = randomSequence(662);
  for (let index = 0; index < 34; index++) {
    const body = new THREE.Mesh(geometry, material);
    const reflection = new THREE.Mesh(geometry, reflectionMaterial);
    const size = 1 + random() ** 2 * 4;
    scene.add(body, reflection);
    bodies.push({ body, reflection, size, x: (random() - .5) * 44, y: random() * 20, z: random() * 110, phase: random() * 6 });
  }
  const floorMaterial = new THREE.MeshPhysicalMaterial({
    color: '#546078', metalness: .95, roughness: .16, transparent: true, opacity: .63, depthWrite: false
  });
  floorMaterial.onBeforeCompile = shader => {
    shader.uniforms.uWaterTime = timeUniform;
    shader.vertexShader = 'varying vec3 vWater;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWater = position;');
    shader.fragmentShader = 'uniform float uWaterTime; varying vec3 vWater;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', `
      #include <normal_fragment_begin>
      float radius = length(vWater.xy - vec2(0., 12.));
      float ripple = sin(radius * .6 - uWaterTime * 1.6) * .06;
      normal = normalize(normal + vec3(ripple, sin(radius * .43 - uWaterTime) * .035, 0.));
    `);
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(230, 230), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -4, -50);
  scene.add(floor);
  addDust(scene, texture, '#d8e3ff', 250, 100, 511);
  const warm = new THREE.Color('#827388'), cool = new THREE.Color('#536e8b');
  return {
    scene, raySource, rayStrength: .45,
    update(time, signal, camera) {
      timeUniform.value = time;
      amplitude.value = .18 + signal.bass * .42 + signal.impact * .2;
      bodies.forEach(({ body, reflection, size, x, y, z, phase }) => {
        body.position.set(x + Math.sin(time * .3 + phase) * 1.2, y + Math.sin(time * .45 + phase) * 1.4, 18 - ((z + time * 3.6) % 120));
        body.scale.setScalar(size);
        body.rotation.set(Math.sin(time * .17 + phase) * .3, time * .18 + phase, Math.sin(time * .2 + phase) * .25);
        reflection.position.copy(body.position);
        reflection.position.y = -8 - body.position.y;
        reflection.rotation.set(-body.rotation.x, body.rotation.y, -body.rotation.z);
        reflection.scale.set(size, -size, size);
      });
      scene.background.copy(warm).lerp(cool, .5 + Math.sin(time * .07) * .5);
      scene.fog.color.copy(scene.background);
      camera.position.set(Math.sin(time * .13) * 5, 1.8 + Math.sin(time * .19) * 1.2, 11);
      camera.lookAt(Math.sin(time * .17) * 3, 5, -30);
      camera.rotateZ(Math.sin(time * .11) * .18);
      camera.fov = 73 + signal.impact * 2;
    }
  };
}
