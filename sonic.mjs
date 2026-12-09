import * as THREE from 'three';
import { addGlow, randomSequence } from './world-common.mjs';

// Both the filament vertices and their bright tips sample this same head path.
// Older vertices retain the path at their emission time, including before a fan opens.
const headPath = `
  vec3 sonicPath(vec4 seed, float t) {
    float angle = t * (.27 + seed.z * .23) + seed.x;
    float radius = seed.y + sin(angle * .71 + t * .13) * 1.2;
    vec3 p = vec3(cos(angle), sin(angle), sin(angle * .63 + seed.x) * .2) * radius;
    float tilt = seed.w + sin(t * .071 + seed.x) * .28;
    p.yz = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * p.yz;
    float turn = t * .063 + seed.x * .37;
    p.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p.xz;
    float opening = smoothstep(.1, .8, sin(t * .23 - 2.1));
    vec3 fan = normalize(vec3(cos(angle * .47 + seed.x),
      sin(angle * .37 + seed.x) * .85, .35 + sin(seed.x * .67 + .4)));
    p = mix(p, p * .55 + fan * (12. + seed.y * .85) + vec3(0., 0., 9.), opening);
    p += vec3(sin(t * .17 + seed.x * 2.) * 2., cos(t * .13 + seed.x) * 1.2,
      sin(t * .11 + seed.x) * 3.);
    return p;
  }
`;

export function createSonic(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#010205');
  scene.environment = environment;
  scene.environmentIntensity = .18;
  const key = new THREE.DirectionalLight('#b1c8dd', .55);
  key.position.set(-12, 15, 12);
  scene.add(key, new THREE.HemisphereLight('#6c8295', '#010103', .12));

  const uniforms = {
    uTime: { value: 8 }, uBass: { value: 0 }, uTreble: { value: 0 }, uImpact: { value: 0 },
    uDensity: { value: 1 }, uPixelRatio: { value: 1 }, uTint: { value: new THREE.Color('#94e1a4') }
  };
  const random = randomSequence(200201);
  const count = 200, samples = 48;
  const pathSeeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    pathSeeds.set([random() * Math.PI * 2, 8.2 + random() * 15, random(), random() * Math.PI], i * 4);
  }
  const positions = new Float32Array(count * samples * 3);
  const seeds = new Float32Array(count * samples * 4);
  const tails = new Float32Array(count * samples);
  const indices = new Uint16Array(count * (samples - 1) * 2);
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < samples; j++) {
      const vertex = i * samples + j;
      for (let c = 0; c < 4; c++) seeds[vertex * 4 + c] = pathSeeds[i * 4 + c];
      tails[vertex] = j / (samples - 1);
      if (j < samples - 1) {
        const index = (i * (samples - 1) + j) * 2;
        indices[index] = vertex;
        indices[index + 1] = vertex + 1;
      }
    }
  }
  const trailGeometry = new THREE.BufferGeometry();
  trailGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  trailGeometry.setAttribute('pathSeed', new THREE.BufferAttribute(seeds, 4));
  trailGeometry.setAttribute('tail', new THREE.BufferAttribute(tails, 1));
  trailGeometry.setIndex(new THREE.BufferAttribute(indices, 1));
  const trailMaterial = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 pathSeed;
      attribute float tail;
      uniform float uTime, uBass, uTreble, uImpact, uDensity;
      uniform vec3 uTint;
      varying vec3 vColor;
      varying float vAlpha;
      ${headPath}
      void main() {
        float age = tail * (1.9 + pathSeed.z * 2.5);
        vec3 p = sonicPath(pathSeed, uTime - age);
        vec4 view = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * view;
        float visible = smoothstep(pathSeed.z - .09, pathSeed.z + .09, uDensity);
        float taper = pow(1. - tail, 2.2);
        float shimmer = .7 + .3 * sin(uTime * 1.9 + pathSeed.x * 9. - tail * 5.);
        vColor = mix(uTint, vec3(.95, 1., .93), pow(1. - tail, 12.) * .8);
        vColor *= 1.1 + uBass * .8 + uImpact * .7;
        vAlpha = visible * taper * shimmer * (.28 + pathSeed.z * .35 + uTreble * .15);
        vAlpha *= smoothstep(.7, 3., -view.z);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() { gl_FragColor = vec4(vColor, vAlpha); }
    `
  });
  const trails = new THREE.LineSegments(trailGeometry, trailMaterial);
  trails.frustumCulled = false;
  scene.add(trails);

  const tipGeometry = new THREE.BufferGeometry();
  tipGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  tipGeometry.setAttribute('pathSeed', new THREE.BufferAttribute(pathSeeds, 4));
  const tipMaterial = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 pathSeed;
      uniform float uTime, uBass, uTreble, uImpact, uDensity, uPixelRatio;
      uniform vec3 uTint;
      varying vec3 vColor;
      varying float vAlpha;
      ${headPath}
      void main() {
        vec4 view = modelViewMatrix * vec4(sonicPath(pathSeed, uTime), 1.);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp((38. + pathSeed.z * 35. + uTreble * 16.) / max(1., -view.z), 1., 6.) * uPixelRatio;
        vAlpha = smoothstep(pathSeed.z - .09, pathSeed.z + .09, uDensity) * smoothstep(.7, 3., -view.z);
        vColor = mix(uTint, vec3(1., .98, .91), .65) * (2.4 + uBass * .8 + uImpact * 1.2);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float radius = length(gl_PointCoord - .5) * 2.;
        if (radius > 1.) discard;
        gl_FragColor = vec4(vColor, pow(1. - radius, 1.5) * vAlpha);
      }
    `
  });
  const tips = new THREE.Points(tipGeometry, tipMaterial);
  tips.frustumCulled = false;
  scene.add(tips);

  const coreMaterial = new THREE.MeshPhysicalMaterial({
    color: '#04070b', metalness: .95, roughness: .35, clearcoat: .12, envMapIntensity: .15
  });
  coreMaterial.onBeforeCompile = shader => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uBass = uniforms.uBass;
    shader.uniforms.uTint = uniforms.uTint;
    shader.vertexShader = 'varying vec3 vSonicPosition;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSonicPosition = position;');
    shader.fragmentShader = `
      uniform float uTime, uBass;
      uniform vec3 uTint;
      varying vec3 vSonicPosition;
      float sonicHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      vec3 localNormal = normalize(vSonicPosition);
      vec2 cells = vec2(atan(localNormal.z, localNormal.x) / 6.283185 + .5,
        asin(clamp(localNormal.y, -1., 1.)) / 3.141593 + .5) * vec2(340., 180.);
      vec2 cell = floor(cells);
      float selected = step(.968, sonicHash(cell));
      vec2 offset = vec2(sonicHash(cell + 4.), sonicHash(cell + 17.)) * .4 + .3;
      float fleck = selected * (1. - smoothstep(.06, .32, length(fract(cells) - offset)));
      float shimmer = pow(.5 + .5 * sin(uTime * 2.1 + sonicHash(cell + 39.) * 6.283185), 5.);
      float rim = pow(1. - max(0., dot(normal, normalize(vViewPosition))), 5.);
      vec3 fleckColor = mix(uTint, vec3(1., .74, .28), sonicHash(cell + 71.) * .65);
      totalEmissiveRadiance += fleckColor * fleck * (.15 + shimmer * (2.5 + uBass));
      totalEmissiveRadiance += uTint * rim * (.55 + uBass * .65);
    `);
  };
  coreMaterial.customProgramCacheKey = () => 'sonic-flecked-sphere';
  const sphereGeometry = new THREE.SphereGeometry(1, 80, 56);
  const core = new THREE.Mesh(sphereGeometry, coreMaterial);
  core.scale.setScalar(6.7);
  const satellite = new THREE.Mesh(sphereGeometry, coreMaterial);
  satellite.scale.setScalar(3.2);
  scene.add(core, satellite);

  const orbGeometry = new THREE.SphereGeometry(1, 20, 14);
  const orbMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 2, 1.8), toneMapped: false });
  const orbs = [];
  for (let i = 0; i < 3; i++) {
    const orb = new THREE.Mesh(orbGeometry, orbMaterial);
    const flare = addGlow(scene, texture, '#f3fff1', [0, 0, 0], 2, .8);
    const halo = addGlow(scene, texture, '#91c6bc', [0, 0, 0], 18, .14);
    halo.material.onBeforeCompile = shader => {
      shader.uniforms.uSonicTime = uniforms.uTime;
      shader.fragmentShader = `
        uniform float uSonicTime;
        float sonicCloudHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float sonicCloud(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3. - 2. * f);
          return mix(mix(sonicCloudHash(i), sonicCloudHash(i + vec2(1., 0.)), f.x),
            mix(sonicCloudHash(i + vec2(0., 1.)), sonicCloudHash(i + 1.), f.x), f.y);
        }
      ` + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        vec2 drift = vec2(uSonicTime * .035, -uSonicTime * .021);
        float cloud = sonicCloud(vMapUv * 7. + drift) * .65 + sonicCloud(vMapUv * 17. - drift) * .35;
        diffuseColor.a *= .3 + cloud * 1.4;
        float radius = length(vMapUv - .5) * 2.;
        float ring = exp(-pow((radius - .34) * 28., 2.));
        diffuseColor.a += ring * opacity * .14;
      `);
    };
    halo.material.customProgramCacheKey = () => 'sonic-orb-cloud';
    scene.add(orb);
    orbs.push({ orb, flare, halo });
  }
  const distantGlow = addGlow(scene, texture, '#162b32', [-4, 3, -34], 48, .1);
  const starPositions = new Float32Array(900 * 3), starSeeds = new Float32Array(900);
  for (let i = 0; i < 900; i++) {
    starPositions[i * 3] = (random() - .5) * 210;
    starPositions[i * 3 + 1] = (random() - .5) * 140;
    starPositions[i * 3 + 2] = -20 - random() * 150;
    starSeeds[i] = random();
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeometry.setAttribute('seed', new THREE.BufferAttribute(starSeeds, 1));
  const starMaterial = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float seed;
      uniform float uTime, uPixelRatio;
      varying float vAlpha;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        gl_PointSize = (.7 + seed * 1.2) * uPixelRatio;
        vAlpha = (.08 + seed * .35) * (.7 + .3 * sin(uTime * .4 + seed * 30.));
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - .5) * 2.;
        if (d > 1.) discard;
        gl_FragColor = vec4(.65, .77, .91, (1. - d) * vAlpha);
      }
    `
  });
  const stars = new THREE.Points(starGeometry, starMaterial);
  scene.add(stars);
  const green = new THREE.Color('#91d68a'), pink = new THREE.Color('#ef79b1');
  const ivory = new THREE.Color('#eadbad');

  return {
    scene,
    update(time, signal, camera, calm = false, pixelRatio = 1) {
      const t = calm ? 8 : time;
      const bass = calm ? .3 : signal.bass;
      const treble = calm ? .25 : signal.treble;
      const impact = calm ? 0 : signal.impact;
      uniforms.uTime.value = t;
      uniforms.uBass.value = bass;
      uniforms.uTreble.value = treble;
      uniforms.uImpact.value = impact;
      uniforms.uPixelRatio.value = pixelRatio;
      const release = THREE.MathUtils.smoothstep(Math.sin(t * .23 - 2.1), .1, .8);
      uniforms.uTint.value.copy(green).lerp(pink, release).lerp(ivory, (.5 + .5 * Math.sin(t * .067)) * .28);
      const density = Math.pow(.5 + .5 * Math.sin(t * .19 - .6), 1.8);
      uniforms.uDensity.value = .06 + density * .88 + bass * .08 + impact * .14;
      core.rotation.set(t * .041, t * .073, Math.sin(t * .09) * .1);
      satellite.position.set(13 + Math.sin(t * .08) * 3, -6 + Math.cos(t * .11) * 2, -9 + Math.sin(t * .065) * 5);
      satellite.rotation.set(t * .033, -t * .056, .4);
      for (let i = 0; i < orbs.length; i++) {
        const item = orbs[i], phase = i * 2.39996;
        const angle = t * (.13 + i * .025) + phase;
        const radius = 10.5 + i * 4.5;
        item.orb.position.set(Math.cos(angle) * radius, Math.sin(angle * .79 + phase) * (7 + i * 2), Math.sin(angle) * radius * .7);
        item.orb.scale.setScalar((.25 + i * .065) * (1 + bass * .25 + impact * .18));
        item.flare.position.copy(item.orb.position);
        item.halo.position.copy(item.orb.position);
        item.flare.scale.setScalar(1.7 + i * .45 + bass * .5 + impact * .4);
        item.flare.material.opacity = .7 + treble * .2;
        item.halo.scale.setScalar(15 + i * 4 + bass * 4);
        item.halo.material.color.copy(uniforms.uTint.value).lerp(ivory, i * .18);
        item.halo.material.opacity = .09 + bass * .065;
      }
      distantGlow.material.color.copy(uniforms.uTint.value).multiplyScalar(.15);
      distantGlow.material.opacity = .06 + density * .05;
      stars.rotation.y = Math.sin(t * .015) * .12;
      camera.position.set(Math.sin(t * .1) * 7, 2 + Math.sin(t * .13) * 5,
        30 + Math.cos(t * .145) * 17);
      camera.lookAt(0, 0, 0);
      camera.rotateZ(Math.sin(t * .12) * .33);
      camera.fov = 59 + impact * 3;
    }
  };
}
