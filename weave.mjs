import * as THREE from 'three';
import { addDust, addGlow } from './world-common.mjs';

export function createWeave(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#070f19');
  scene.fog = new THREE.FogExp2('#10212e', .018);
  scene.environment = environment;
  scene.environmentIntensity = .48;
  scene.add(new THREE.HemisphereLight('#d2f8ff', '#241328', .65));
  const key = new THREE.DirectionalLight('#e5fcff', 1.6);
  key.position.set(-7, 12, 14);
  const fill = new THREE.DirectionalLight('#79dfe8', 1.2);
  fill.position.set(10, -5, -18);
  const rim = new THREE.PointLight('#ff83be', 190, 95, 1.5);
  rim.position.set(0, 3, -24);
  scene.add(key, fill, rim);

  const clock = { value: 0 }, energy = { value: 0 }, palette = { value: 0 };
  const geometry = new THREE.PlaneGeometry(1, 1, 10, 128);
  const layers = 16, count = layers * 4;
  const parameters = new Float32Array(count * 3);
  for (let layer = 0; layer < layers; layer++) {
    for (let strand = 0; strand < 4; strand++) {
      const index = (layer * 4 + strand) * 3;
      parameters[index] = layer;
      parameters[index + 1] = strand % 2 === 0 ? -1 : 1;
      parameters[index + 2] = Math.floor(strand / 2);
    }
  }
  geometry.setAttribute('aWeave', new THREE.InstancedBufferAttribute(parameters, 3));
  const material = new THREE.MeshStandardMaterial({
    color: '#7bdee4', metalness: .82, roughness: .22,
    emissive: '#ff65ba', emissiveIntensity: 1
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.uWeaveTime = clock;
    shader.uniforms.uWeaveEnergy = energy;
    shader.uniforms.uWeavePalette = palette;
    shader.vertexShader = `
      attribute vec3 aWeave;
      uniform float uWeaveTime, uWeaveEnergy;
      varying vec2 vWeaveUv;
      varying vec3 vWeaveParameters;
      vec3 weavePath(float along) {
        float theta = along * 6.2831853;
        float layer = aWeave.x, side = aWeave.y, lane = aWeave.z;
        float opening = .5 + .5 * sin(uWeaveTime * .27 + layer * .38);
        float rx = 10.2 + lane * .8 + sin(uWeaveTime * .17 + layer * .31) * 1.2;
        float ry = 4.7 + opening * 2.8 + lane * .55 + uWeaveEnergy * .6;
        float angle = side * (.35 + opening * .42);
        vec2 p = vec2(cos(theta) * rx, sin(theta) * ry);
        p = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * p;
        // Both crossing strands are reflections of one another. Their saddle
        // depths make the over/under weave physical, including at close range.
        float saddle = sin(theta * 2.) * side * (1.6 + lane * .45);
        float depth = 24. - mod(layer * 8. - uWeaveTime * 1.65 + 8192., 128.);
        return vec3(p, depth + saddle + lane * .7);
      }
    ` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `
      vec3 weaveTangent = normalize(weavePath(uv.y + .0005) - weavePath(uv.y - .0005));
      vec3 weaveSide = normalize(cross(weaveTangent, vec3(0., 0., 1.)));
      vec3 weaveUp = cross(weaveTangent, weaveSide);
      vec3 objectNormal = weaveSide * cos(uv.x * 6.2831853) + weaveUp * sin(uv.x * 6.2831853);
    `);
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      float weaveRadius = (.26 + aWeave.z * .075) * (1. + uWeaveEnergy * .16);
      vec3 transformed = weavePath(uv.y) + objectNormal * weaveRadius;
      vWeaveUv = uv;
      vWeaveParameters = aWeave;
    `);
    shader.fragmentShader = `
      uniform float uWeaveTime, uWeaveEnergy, uWeavePalette;
      varying vec2 vWeaveUv;
      varying vec3 vWeaveParameters;
      float weaveBand() {
        // Traveling light is independent of the slower opening/flattening arcs.
        float phase = vWeaveUv.y * 18.849556
          - uWeaveTime * (2.3 + .18 * sin(vWeaveParameters.x * .8))
          + vWeaveParameters.x * .73 + vWeaveParameters.z * 2.2;
        return pow(.5 + .5 * sin(phase), 9.);
      }
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 weaveMetal = mix(vec3(.15,.66,.72), vec3(.86,.76,.66), uWeavePalette);
      vec3 weavePink = mix(vec3(.9,.16,.48), vec3(1.,.43,.47), uWeavePalette);
      diffuseColor.rgb = mix(weaveMetal, weavePink, weaveBand() * .82) * .52;
      diffuseColor.rgb *= .94 + .06 * cos(vWeaveUv.y * 804.2477);
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      float thread = smoothstep(.975, .998, cos(vWeaveUv.x * 18.849556 + vWeaveUv.y * 12.56637));
      vec3 glowColor = mix(vec3(1.,.13,.48), vec3(1.,.4,.34), uWeavePalette);
      totalEmissiveRadiance = glowColor * weaveBand() * (.5 + uWeaveEnergy * .65)
        + vec3(.68,.92,1.) * thread * .14;
    `);
  };
  const tubes = new THREE.InstancedMesh(geometry, material, count);
  const identity = new THREE.Matrix4();
  for (let index = 0; index < count; index++) tubes.setMatrixAt(index, identity);
  tubes.instanceMatrix.needsUpdate = true;
  tubes.frustumCulled = false;
  scene.add(tubes);

  const glow = addGlow(scene, texture, '#73c9f0', [0, 0, -102], 48, .2);
  const dust = addDust(scene, texture, '#a1d3df', 550, 110, 6182);
  dust.position.z = -32;
  dust.material.opacity = .3;
  const coldFog = new THREE.Color('#10212e'), warmFog = new THREE.Color('#2b1b2b');
  const coldGlow = new THREE.Color('#73c9f0'), warmGlow = new THREE.Color('#f5bba1');
  const coldFill = new THREE.Color('#79dfe8'), warmFill = new THREE.Color('#f6c4b5');
  return {
    scene,
    update(time, signal, camera, calm) {
      const t = calm ? 8 : time;
      const bass = calm ? .2 : signal.bass;
      const mid = calm ? .15 : signal.mid;
      const treble = calm ? .1 : signal.treble;
      const impact = calm ? 0 : signal.impact;
      clock.value = t;
      energy.value = bass * .65 + mid * .2 + impact * .5;
      palette.value = Math.pow(.5 + .5 * Math.sin(t * .095 - 1.4), 2);
      scene.fog.color.copy(coldFog).lerp(warmFog, palette.value);
      glow.material.color.copy(coldGlow).lerp(warmGlow, palette.value);
      fill.color.copy(coldFill).lerp(warmFill, palette.value);
      rim.intensity = 150 + treble * 100 + impact * 50;
      dust.rotation.z = Math.sin(t * .08) * .08;
      camera.position.set(0, Math.sin(t * .16) * 1.1, 11 + Math.sin(t * .19) * 4);
      camera.lookAt(0, Math.sin(t * .13) * .45, -36);
      camera.fov = 73 + Math.sin(t * .17) * 3 + bass * 2;
    }
  };
}
