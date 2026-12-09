import * as THREE from 'three';
import { addDust, addGlow, randomSequence } from './world-common.mjs';

export function createReef(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#101c29');
  scene.fog = new THREE.FogExp2('#152638', .018);
  scene.environment = environment;
  scene.environmentIntensity = .58;
  scene.add(new THREE.HemisphereLight('#b6d8ef', '#161625', .85));
  const key = new THREE.DirectionalLight('#c5edff', 1.8);
  key.position.set(-18, 26, 4);
  const rim = new THREE.PointLight('#3bbfff', 230, 95, 1.3);
  rim.position.set(12, 9, -30);
  const back = new THREE.DirectionalLight('#637ff1', 1.4);
  back.position.set(18, 10, -65);
  scene.add(key, rim, back);

  const random = randomSequence(161221);
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  const clock = { value: 0 }, energy = { value: 0 };
  const terrainMaterial = new THREE.MeshStandardMaterial({
    color: '#a5bdd0', metalness: .92, roughness: .29, flatShading: true
  });
  terrainMaterial.onBeforeCompile = shader => {
    shader.uniforms.uReefTime = clock;
    shader.uniforms.uReefEnergy = energy;
    shader.vertexShader = 'uniform float uReefTime, uReefEnergy;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = position;
      vec2 field = instanceMatrix[3].xz;
      float wave = sin(field.x * .21 + uReefTime * .42) * cos(field.y * .17 - uReefTime * .31);
      float pulse = pow(.5 + .5 * sin(length(field - vec2(0., -30.)) * .39 - uReefTime * 1.2), 4.);
      transformed.y += (wave * .35 + pulse * uReefEnergy * 1.35) / instanceMatrix[1].y;
    `);
  };
  terrainMaterial.customProgramCacheKey = () => 'ion-reef-terrain';
  const terrain = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), terrainMaterial, 58 * 80);
  for (let i = 0; i < terrain.count; i++) {
    const x = (i % 58 - 28.5) * 1.05 + (random() - .5) * .7;
    const z = 25 - Math.floor(i / 58) * 1.3 + (random() - .5) * .6;
    const ridge = Math.sin(x * .22 + z * .09) * .75 + Math.cos(z * .18) * .65;
    const bank = Math.pow(Math.min(1, Math.abs(x) / 26), 2) * 3.6;
    transform.position.set(x, -5.1 + ridge + bank, z);
    transform.rotation.set(0, random() * Math.PI * 2, 0);
    transform.scale.set(.58 + random() * .6, .6 + random() * 1.9, .65 + random() * .7);
    transform.updateMatrix();
    terrain.setMatrixAt(i, transform.matrix);
    color.setHSL(.56 + random() * .055, .08 + random() * .2, .23 + random() * .51);
    terrain.setColorAt(i, color);
  }
  terrain.frustumCulled = false;
  scene.add(terrain);

  // Low-poly enclosing slabs preserve large angular silhouettes behind the small facets.
  const wallMaterial = new THREE.MeshStandardMaterial({
    color: '#344656', metalness: .86, roughness: .3, flatShading: true
  });
  const bedGeometry = new THREE.PlaneGeometry(68, 116, 34, 58);
  bedGeometry.rotateX(-Math.PI / 2);
  const bedPositions = bedGeometry.attributes.position;
  for (let i = 0; i < bedPositions.count; i++) {
    const x = bedPositions.getX(i), z = bedPositions.getZ(i) - 30;
    bedPositions.setY(i, -6.3 + Math.sin(x * .22 + z * .09) * .75 + Math.cos(z * .18) * .65);
  }
  bedGeometry.computeVertexNormals();
  const bed = new THREE.Mesh(bedGeometry, wallMaterial);
  bed.position.z = -30;
  scene.add(bed);
  const walls = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), wallMaterial, 76);
  for (let i = 0; i < walls.count; i++) {
    const side = i % 2 ? 1 : -1;
    const z = 15 - Math.floor(i / 2) * 2.9;
    transform.position.set(side * (26 + random() * 7), 5 + random() * 9, z);
    transform.rotation.set((random() - .5) * .7, random() * 1.3, side * (.2 + random() * .4));
    transform.scale.set(3 + random() * 5, 10 + random() * 10, 4 + random() * 6);
    transform.updateMatrix();
    walls.setMatrixAt(i, transform.matrix);
    color.setHSL(.59, .12, .25 + random() * .45);
    walls.setColorAt(i, color);
  }
  walls.computeBoundingSphere();
  scene.add(walls);

  const jewelMaterial = new THREE.MeshPhysicalMaterial({
    color: '#8ccce8', metalness: .86, roughness: .17, clearcoat: .6,
    emissive: '#3e91a9', emissiveIntensity: .035, flatShading: true
  });
  const jewels = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), jewelMaterial, 540);
  jewels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  jewels.frustumCulled = false;
  const seeds = Array.from({ length: jewels.count }, (_, i) => {
    const near = i < 48;
    let x = (random() - .5) * 48;
    const z = near ? 15 - random() * 40 : 20 - random() * 108;
    const y = near ? -1 + random() * 5 : (i % 3 === 0 ? 8 : -.5) + random() * 7;
    if (Math.abs(z + 30) < 10 && Math.abs(x) < 10) x += x < 0 ? -11 : 11;
    const size = near ? .7 + random() * 1.25 : .22 + random() * .9;
    color.setHSL(.55 + random() * .08, .08 + random() * .25, .4 + random() * .45);
    jewels.setColorAt(i, color);
    return { x, y, z, size, phase: random() * Math.PI * 2, stretch: 1.2 + random() * 1.8 };
  });
  scene.add(jewels);

  const coreMaterial = new THREE.MeshPhysicalMaterial({
    color: '#c1e4ef', metalness: .52, roughness: .22, clearcoat: .55,
    emissive: '#8ed7eb', emissiveIntensity: .65
  });
  coreMaterial.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vReefCorePosition;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvReefCorePosition = position;');
    shader.fragmentShader = 'varying vec3 vReefCorePosition;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 panelNormal = normalize(vReefCorePosition);
      float seamDistance = min(abs(panelNormal.x * .9 + panelNormal.y * .35),
        min(abs(panelNormal.z), abs(panelNormal.y + .16)));
      float panel = smoothstep(.045, .073, seamDistance);
      float fineLines = .95 + .05 * sin(panelNormal.y * 135. + panelNormal.x * 18.);
      diffuseColor.rgb *= mix(.018, fineLines, panel);
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.8, roughnessFactor, panel);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= panel;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= panel;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= panel;\n#endif');
  };
  coreMaterial.customProgramCacheKey = () => 'ion-reef-seamed-core';
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), coreMaterial);
  core.position.set(0, 4.2, -30);
  core.scale.setScalar(6.7);
  scene.add(core);

  const raySource = new THREE.Vector3(-12, 12, -62);
  const distantGlow = addGlow(scene, texture, '#78b9e6', raySource.toArray(), 38, .36);
  const streaks = [];
  for (let i = 0; i < 5; i++) {
    const streak = addGlow(scene, texture, i % 2 ? '#9cdff1' : '#c6b5f2',
      [i % 2 ? -13 : 15, 2 + i * 2.4, -23 - i * 13], 1, .21);
    streak.scale.set(27 + i * 4, .12 + i * .025, 1);
    streaks.push(streak);
  }
  const dust = addDust(scene, texture, '#b1ccdf', 480, 110, 3402);
  dust.material.opacity = .35;

  const silver = new THREE.Color('#a5bdd0'), roseSilver = new THREE.Color('#bd9fb4');
  const ice = new THREE.Color('#8ccce8'), magenta = new THREE.Color('#d383b1');
  const coldFog = new THREE.Color('#152638'), warmFog = new THREE.Color('#291d31');
  const coldKey = new THREE.Color('#c5edff'), warmKey = new THREE.Color('#f2d39c');
  const coldRim = new THREE.Color('#3bbfff'), warmRim = new THREE.Color('#ec5dad');
  const coldCore = new THREE.Color('#8ed7eb'), warmCore = new THREE.Color('#e9cab4');

  return {
    scene, raySource, rayStrength: .28,
    update(time, signal, camera, calm = false) {
      const t = calm ? 8 : time;
      const bass = calm ? .3 : signal.bass;
      const mid = calm ? .25 : signal.mid;
      const treble = calm ? .2 : signal.treble;
      const impact = calm ? 0 : signal.impact;
      clock.value = t;
      energy.value = bass * .75 + impact * .65;
      const palette = .5 - .5 * Math.cos(t * .095);
      terrainMaterial.color.copy(silver).lerp(roseSilver, palette);
      jewelMaterial.color.copy(ice).lerp(magenta, palette);
      jewelMaterial.emissive.copy(coldRim).lerp(warmRim, palette);
      jewelMaterial.emissiveIntensity = .025 + treble * .09;
      key.color.copy(coldKey).lerp(warmKey, palette);
      rim.color.copy(coldRim).lerp(warmRim, palette);
      rim.intensity = 190 + mid * 90 + impact * 80;
      scene.fog.color.copy(coldFog).lerp(warmFog, palette);
      scene.background.copy(scene.fog.color).multiplyScalar(.6);
      coreMaterial.emissive.copy(coldCore).lerp(warmCore, palette);
      coreMaterial.emissiveIntensity = .55 + bass * .28 + impact * .25;
      core.rotation.set(Math.sin(t * .075) * .32, t * .085, -.2 + Math.sin(t * .11) * .25);
      core.position.y = 4.2 + Math.sin(t * .24) * .5 + bass * .35;
      core.scale.setScalar(6.7 * (1 + bass * .035 + impact * .025));
      for (let i = 0; i < seeds.length; i++) {
        const seed = seeds[i];
        const wave = Math.sin(t * .42 + seed.phase);
        transform.position.set(seed.x + Math.sin(t * .19 + seed.phase) * .55,
          seed.y + wave * .7 + bass * (.5 + .5 * wave) * 1.5 + impact * .55, seed.z);
        transform.rotation.set(seed.phase + t * .1, t * .15 + seed.phase * .7, Math.sin(t * .17 + seed.phase) * .8);
        const size = seed.size * (1 + impact * .055);
        transform.scale.set(size, size * seed.stretch, size * .75);
        transform.updateMatrix();
        jewels.setMatrixAt(i, transform.matrix);
      }
      jewels.instanceMatrix.needsUpdate = true;
      distantGlow.material.color.copy(coldRim).lerp(warmRim, palette);
      for (let i = 0; i < streaks.length; i++) {
        streaks[i].material.opacity = .14 + treble * .12 + .035 * Math.sin(t * .35 + i);
      }
      dust.rotation.y = Math.sin(t * .025) * .15;
      // Approach the core, then descend beside the near fractured banks without entering it.
      camera.position.set(Math.sin(t * .12) * 8, 4.5 + Math.cos(t * .18) * 2.8,
        5 + Math.cos(t * .16) * 14);
      camera.lookAt(Math.sin(t * .09) * 2, 1.6 + Math.sin(t * .13) * 1.1, -31);
      camera.rotateZ(Math.sin(t * .14) * .2);
      camera.fov = 66 + impact * 2;
    }
  };
}
