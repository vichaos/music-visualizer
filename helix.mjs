import * as THREE from 'three';
import { addDust, addGlow } from './world-common.mjs';

export function createHelix(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0d0717');
  scene.fog = new THREE.FogExp2('#1a1229', .014);
  scene.environment = environment;
  scene.environmentIntensity = .65;
  scene.add(new THREE.HemisphereLight('#e6b3c1', '#221225', 1));
  const key = new THREE.DirectionalLight('#ffcb73', 2.7);
  key.position.set(-10, 14, 12);
  scene.add(key);
  const rim = new THREE.PointLight('#ef5aaf', 300, 70, 1.4);
  rim.position.set(0, 5, -5);
  scene.add(rim);
  const clock = { value: 0 }, energy = { value: 0 };
  const geometry = new THREE.PlaneGeometry(1, 1, 8, 140);
  const system = new THREE.Group();
  scene.add(system);
  for (let i = 0; i < 18; i++) {
    const material = new THREE.MeshStandardMaterial({ color: '#b77b4b', metalness: .86, roughness: .23, emissive: '#ff9662', emissiveIntensity: .3, side: THREE.DoubleSide });
    material.onBeforeCompile = shader => {
      shader.uniforms.uHelixTime = clock;
      shader.uniforms.uHelixEnergy = energy;
      shader.uniforms.uHelixPhase = { value: i * 2.399963 };
      shader.vertexShader = `
        uniform float uHelixTime, uHelixEnergy, uHelixPhase;
        varying vec2 vHelixUv;
        vec3 branch(float t) {
          // Each stem has its own 3D growth direction and curling plane.
          // Continuous time deformation keeps paused/thumbnail redraws deterministic.
          float phase = uHelixPhase;
          float elevation = sin(phase * 1.73) * .9;
          vec3 outward = normalize(vec3(cos(phase), elevation, sin(phase)));
          vec3 side = normalize(cross(outward, vec3(0.,1.,0.)));
          vec3 up = cross(side, outward);
          float curl = t * (5. + sin(phase * 2.3) * 1.4 + sin(uHelixTime * .21 + phase) * .65);
          float length = 11. + sin(phase * 1.37) * 4. + uHelixEnergy * 1.5;
          float bend = 3.8 + sin(phase * 2.13 + uHelixTime * .16) * 1.3;
          float reach = t * length + sin(curl) * bend;
          float roll = phase * 1.61 + sin(uHelixTime * .17 + phase) * .5;
          vec3 curlAxis = side * cos(roll) + up * sin(roll);
          vec3 driftAxis = up * cos(roll) - side * sin(roll);
          return outward * (1.2 + reach)
            + curlAxis * ((1. - cos(curl)) * bend)
            + driftAxis * (sin(t * 7. + phase + uHelixTime * .24) * t * 2.5);
        }
        vec3 tube(vec2 p) {
          vec3 tangent = normalize(branch(p.y + .001) - branch(p.y - .001));
          vec3 axis = abs(tangent.y) > .95 ? vec3(1.,0.,0.) : vec3(0.,1.,0.);
          vec3 side = normalize(cross(tangent, axis));
          vec3 up = cross(side, tangent);
          float radius = (.035 + .15 * (1. - p.y) + .08 * max(0.,sin(p.y * 3.14159))) * (1. + uHelixEnergy * .22);
          return branch(p.y) + (side * cos(p.x * 6.28318) + up * sin(p.x * 6.28318)) * radius;
        }
      ` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `
        vec3 tx = tube(uv + vec2(.0005,0.)) - tube(uv - vec2(.0005,0.));
        vec3 ty = tube(uv + vec2(0.,.0005)) - tube(uv - vec2(0.,.0005));
        vec3 objectNormal = normalize(cross(tx,ty));
      `);
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = tube(uv); vHelixUv = uv;');
      shader.fragmentShader = 'varying vec2 vHelixUv; uniform float uHelixTime, uHelixEnergy, uHelixPhase;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        float pulse = pow(.5 + .5 * sin(vHelixUv.y * 36. - uHelixTime * 3.5 + uHelixPhase * 2.), 18.);
        vec3 hot = mix(vec3(1.,.32,.12),vec3(1.,.82,.35), .5 + .5 * sin(uHelixTime * .2));
        totalEmissiveRadiance = hot * (.035 + pulse * (1.6 + uHelixEnergy * 1.8));
      `);
    };
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    system.add(mesh);
  }
  addGlow(scene, texture, '#8233a6', [0, 0, -25], 45, .32);
  const dust = addDust(scene, texture, '#e5bda5', 900, 65, 777);
  return {
    scene,
    update(time, signal, camera) {
      clock.value = time;
      energy.value = signal.bass + signal.impact;
      rim.intensity = 130 + signal.treble * 140;
      system.rotation.set(Math.sin(time * .1) * .28, time * .11, Math.sin(time * .13) * .17);
      dust.rotation.y = time * -.035;
      camera.position.set(Math.sin(time * .13) * 10, Math.sin(time * .15) * 6, 21 + Math.sin(time * .18) * 6);
      camera.lookAt(0, 0, 0);
      camera.rotateZ(Math.sin(time * .1) * .27);
      camera.fov = 72;
    }
  };
}
