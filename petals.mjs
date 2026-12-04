import * as THREE from 'three';
import { addDust, addGlow } from './world-common.mjs';

export function createPetals(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#5d5454');
  scene.fog = new THREE.FogExp2('#766466', .024);
  scene.environment = environment;
  scene.environmentIntensity = .75;
  scene.add(new THREE.HemisphereLight('#b5bed0', '#230c16', .75));
  const key = new THREE.DirectionalLight('#ffd1b2', 4);
  key.position.set(-10, 8, -14);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#f0685b', 5);
  rim.position.set(12, -5, 7);
  scene.add(rim);
  const geometry = new THREE.PlaneGeometry(1, 1, 18, 88);
  const clock = { value: 0 }, energy = { value: 0 };
  const system = new THREE.Group();
  scene.add(system);
  for (let index = 0; index < 7; index++) {
    const material = new THREE.MeshStandardMaterial({
      color: index % 2 ? '#3d2427' : '#26232c', metalness: .88, roughness: .25, side: THREE.DoubleSide
    });
    material.onBeforeCompile = shader => {
      shader.uniforms.uPetalTime = clock;
      shader.uniforms.uPetalEnergy = energy;
      shader.uniforms.uPetalPhase = { value: index * 1.7 };
      shader.vertexShader = `
        uniform float uPetalTime, uPetalEnergy, uPetalPhase;
        vec3 petal(vec2 coordinate) {
          float t = clamp(coordinate.y, .0001, .9999);
          float across = coordinate.x * 2. - 1.;
          float width = pow(sin(t * 3.14159), .65) * (5.5 + uPetalEnergy);
          float curl = t * 2.4 + sin(uPetalTime * .22 + uPetalPhase) * .7;
          float y = sin(curl) * t * 27.;
          float z = cos(curl) * t * 22. + across * across * width * .5;
          return vec3(across * width + sin(t * 4. + uPetalTime * .16 + uPetalPhase) * t * 4., y, z);
        }
      ` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `
        vec3 tangent = petal(uv + vec2(.001,0.)) - petal(uv - vec2(.001,0.));
        vec3 bitangent = petal(uv + vec2(0.,.001)) - petal(uv - vec2(0.,.001));
        vec3 objectNormal = normalize(cross(tangent, bitangent));
      `);
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = petal(uv);');
    };
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.rotation.set(0, index * .7, index * Math.PI * 2 / 7);
    system.add(mesh);
  }
  const raySource = new THREE.Vector3(-10, 8, -35);
  const glow = addGlow(scene, texture, '#ffcfac', raySource.toArray(), 65, .75);
  glow.material.color.multiplyScalar(2);
  addDust(scene, texture, '#ebc7b8', 350, 100, 734);
  return {
    scene, raySource, rayStrength: .55,
    update(time, signal, camera) {
      clock.value = time;
      energy.value = signal.bass * 1.6 + signal.impact;
      system.rotation.set(Math.sin(time * .12) * .3, time * .12, Math.sin(time * .17) * .4);
      camera.position.set(Math.sin(time * .1) * 8, 3 + Math.sin(time * .14) * 6, 18 + Math.sin(time * .16) * 4);
      camera.lookAt(0, 2, 0);
      camera.rotateZ(Math.sin(time * .13) * .2);
      camera.fov = 76;
    }
  };
}
