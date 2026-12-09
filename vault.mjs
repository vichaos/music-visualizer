import * as THREE from 'three';
import { addDust, addGlow } from './world-common.mjs';

// Hexagonal tile walls form a breathing, twisted passage around the camera.
export function createVault(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#030813');
  scene.fog = new THREE.FogExp2('#071021', .022);
  scene.environment = environment;
  scene.environmentIntensity = .42;
  scene.add(new THREE.HemisphereLight('#b7dfff', '#201033', .45));
  const key = new THREE.PointLight('#75ecff', 150, 55, 1.2);
  key.position.set(0, 2, 4);
  const deep = new THREE.PointLight('#ffbb63', 230, 75, 1.3);
  deep.position.set(0, -2, -40);
  scene.add(key, deep);
  const clock = { value: 8 }, energy = { value: 0 };
  const material = new THREE.MeshStandardMaterial({
    color: '#294b65', metalness: .88, roughness: .32,
    emissive: '#59caff', emissiveIntensity: .3, flatShading: true
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.uVaultTime = clock;
    shader.uniforms.uVaultEnergy = energy;
    shader.vertexShader = 'varying vec3 vVaultCell;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vVaultCell = vec3(instanceMatrix[3].xy, modelMatrix[3].z);
    `);
    shader.fragmentShader = `
      varying vec3 vVaultCell;
      uniform float uVaultTime, uVaultEnergy;
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      float sweep = pow(.5 + .5 * sin(vVaultCell.z * .23 + uVaultTime * 1.3
        + atan(vVaultCell.y, vVaultCell.x) * 3.), 7.);
      float palette = .5 + .5 * sin(uVaultTime * .14 + vVaultCell.z * .035);
      vec3 tint = mix(vec3(.035,.52,.9), vec3(.8,.16,.035), palette);
      totalEmissiveRadiance = tint * (.06 + sweep * (.85 + uVaultEnergy * .85));
    `);
  };
  material.customProgramCacheKey = () => 'vault-tiles';
  const geometry = new THREE.CylinderGeometry(.78, .7, .48, 6, 1);
  const transform = new THREE.Object3D();
  const rings = [];
  // Alternating rows interlock like honeycomb; shared geometry/material avoids
  // per-cell draw calls, and only each complete row changes pose during playback.
  for (let layer = 0; layer < 84; layer++) {
    const tiles = new THREE.InstancedMesh(geometry, material, 42);
    for (let side = 0; side < 6; side++) {
      const angle = side * Math.PI / 3;
      for (let column = 0; column < 7; column++) {
        const across = (column - 3) * 1.36 + (layer % 2 ? .34 : -.34);
        transform.position.set(Math.cos(angle) * 8 - Math.sin(angle) * across,
          Math.sin(angle) * 8 + Math.cos(angle) * across, 0);
        transform.rotation.set(0, 0, angle - Math.PI / 2);
        transform.updateMatrix();
        tiles.setMatrixAt(side * 7 + column, transform.matrix);
      }
    }
    tiles.frustumCulled = false;
    scene.add(tiles);
    rings.push(tiles);
  }
  const raySource = new THREE.Vector3(0, 0, -105);
  const glow = addGlow(scene, texture, '#a7dfff', raySource.toArray(), 24, .5);
  const dust = addDust(scene, texture, '#a3c3f1', 300, 85, 1774);
  const quiet = { bass: .25, mid: .2, treble: .2, level: .2, impact: 0 };
  return {
    scene, raySource, rayStrength: .24,
    update(time, signal, camera, calm = false) {
      if (calm) { time = 8; signal = quiet; }
      clock.value = time;
      energy.value = signal.bass + signal.impact * .6;
      const advance = time * 3.2;
      for (let i = 0; i < rings.length; i++) {
        const row = rings[i];
        const z = 20 - ((i * 1.22 - advance % 102.48 + 102.48) % 102.48);
        row.position.z = z;
        const breathe = 1 + Math.sin(z * .095 + time * .55) * .17 + signal.bass * .10;
        const fold = Math.sin(time * .24 + z * .035) * .32;
        row.scale.set(breathe * (1 + fold), breathe * (1 - fold), 1);
        row.rotation.z = Math.sin(time * .17 + z * .024) * .55;
      }
      key.color.setHSL(.52 + Math.sin(time * .12) * .15, .65, .72);
      key.intensity = 35 + signal.mid * 25;
      deep.intensity = 50 + signal.impact * 40;
      glow.material.opacity = .35 + signal.treble * .14;
      dust.rotation.z = time * .025;
      camera.position.set(Math.sin(time * .19) * 1.3, Math.cos(time * .14) * 1.1, 7 + Math.sin(time * .29) * 6);
      camera.lookAt(0, 0, -60);
      camera.rotateZ(Math.sin(time * .13) * .38);
      camera.fov = 76 + Math.sin(time * .31) * 5 + signal.bass * 3;
    }
  };
}
