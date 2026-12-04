import * as THREE from 'three';
import { addDust, addGlow } from './world-common.mjs';
import { createParticleMotion } from './particle-motion.mjs';

export function createParticles(texture) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#03060c');
  const motion = createParticleMotion();
  const still = createParticleMotion();
  const geometry = new THREE.BufferGeometry();
  const uniforms = {
    uTime: { value: motion.time }, uTreble: { value: 0 }, uImpact: { value: 0 },
    uPixelRatio: { value: 1 }
  };
  for (const [name, values, size] of [
    ['position', motion.positions, 3], ['velocity', motion.velocities, 3],
    ['birth', motion.births, 1], ['seed', motion.seeds, 1], ['branch', motion.branches, 1]
  ]) geometry.setAttribute(name, new THREE.BufferAttribute(values, size).setUsage(THREE.DynamicDrawUsage));
  const fragmentShader = `
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      float radius = length(gl_PointCoord - .5) * 2.;
      if (radius > 1.) discard;
      gl_FragColor = vec4(vColor, pow(1. - radius, 1.6) * vAlpha);
    }
  `;
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 velocity;
      attribute float birth, seed, branch;
      uniform float uTime, uTreble, uImpact, uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float age = max(0., uTime - birth);
        float life = 3.8 + seed * 2.8;
        float living = step(age, life) * step(0., birth);
        float spread = age * age * .1;
        vec3 drift = vec3(sin(age * .8 + seed * 40.), cos(age * .65 + seed * 20.), sin(age * .5 + seed * 10.));
        vec3 p = position + velocity * age + drift * spread;
        vec4 view = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp((30. + seed * 24. + uTreble * 6.) * uPixelRatio / max(1., -view.z), .7, 5.);
        vec3 rose = vec3(1., .38, .45);
        vec3 ice = vec3(.5, .72, 1.);
        vColor = mix(rose, ice, step(1.5, branch)) * (3.1 + uImpact);
        vColor = mix(vColor, vec3(2.7, 2.55, 2.4), exp(-age * 4.));
        vAlpha = living * pow(max(0., 1. - age / life), 1.5) * (.65 + seed * .5);
      }
    `, fragmentShader
  });
  const dustCloud = new THREE.Points(geometry, material);
  dustCloud.frustumCulled = false;
  scene.add(dustCloud);
  const trailGeometry = new THREE.BufferGeometry();
  trailGeometry.setAttribute('position', new THREE.BufferAttribute(motion.trails, 3).setUsage(THREE.DynamicDrawUsage));
  const tail = new Float32Array(360);
  for (let index = 0; index < tail.length; index++) tail[index] = (index % 120) / 119;
  trailGeometry.setAttribute('tail', new THREE.BufferAttribute(tail, 1));
  const trailMaterial = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float tail;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp((80. - tail * 40.) * uPixelRatio / max(1., -view.z), 1.5, 7.);
        vColor = vec3(3., 2.85, 2.7);
        vAlpha = pow(1. - tail, 2.5) * .95;
      }
    `, fragmentShader
  });
  const filaments = new THREE.Points(trailGeometry, trailMaterial);
  filaments.frustumCulled = false;
  scene.add(filaments);
  addGlow(scene, texture, '#1b314c', [-12, 5, -27], 65, .24);
  addGlow(scene, texture, '#4c242d', [10, -5, -30], 60, .3);
  const stars = addDust(scene, texture, '#b5c8dd', 700, 100, 184);
  let previousTime;
  let showingStill = false;
  function bind(source) {
    for (const [attribute, field] of [['position','positions'],['velocity','velocities'],['birth','births'],['seed','seeds'],['branch','branches']]) {
      geometry.attributes[attribute].array = source[field];
      geometry.attributes[attribute].needsUpdate = true;
    }
    trailGeometry.attributes.position.array = source.trails;
    trailGeometry.attributes.position.needsUpdate = true;
  }
  return {
    scene,
    update(time, signal, camera, calm = false) {
      const delta = previousTime === undefined ? 0 : Math.max(0, Math.min(.06, time - previousTime));
      previousTime = time;
      if (calm !== showingStill) { showingStill = calm; bind(calm ? still : motion); }
      if (!calm && delta > 0) {
        motion.advance(delta, signal);
        for (const attribute of ['position', 'velocity', 'birth', 'branch']) geometry.attributes[attribute].needsUpdate = true;
        trailGeometry.attributes.position.needsUpdate = true;
      }
      uniforms.uTime.value = (calm ? still : motion).time;
      uniforms.uTreble.value = signal.treble;
      uniforms.uImpact.value = signal.impact;
      uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 1.5);
      stars.rotation.y = time * .008;
      camera.position.set(Math.sin(time * .08) * 3, 1 + Math.sin(time * .11), 23 + Math.sin(time * .16) * 3);
      camera.lookAt(0, 0, 0);
      camera.rotateZ(Math.sin(time * .07) * .07);
      camera.fov = 61 + signal.impact * 2;
    }
  };
}
