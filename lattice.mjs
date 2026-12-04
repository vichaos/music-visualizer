import * as THREE from 'three';
import { addDust, addGlow } from './world-common.mjs';

export function createLattice(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#060c1a');
  scene.fog = new THREE.FogExp2('#0c1d33', .011);
  scene.environment = environment;
  scene.environmentIntensity = .9;
  scene.add(new THREE.HemisphereLight('#b4dbff', '#1a0e16', 1));
  const key = new THREE.DirectionalLight('#ffe8b6', 3);
  key.position.set(-10, 15, 10);
  scene.add(key);
  const clock = { value: 0 }, energy = { value: 0 };
  function tiledMaterial(columns, rows, sheet = -1) {
    const material = new THREE.MeshStandardMaterial({ color: '#48738c', metalness: .85, roughness: .22, emissive: '#5ecacb', emissiveIntensity: 1, side: THREE.DoubleSide });
    material.onBeforeCompile = shader => {
      shader.uniforms.uLatticeTime = clock;
      shader.uniforms.uLatticeEnergy = energy;
      shader.vertexShader = 'varying vec2 vTileUv;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvTileUv = uv;');
      if (sheet >= 0) {
        shader.vertexShader = `
          uniform float uLatticeTime;
          vec3 sheetPosition(vec2 p) {
            float z = p.y * 120. - 85.;
            float angle = ${sheet.toFixed(1)} * 1.256637 + sin(z * .04 + uLatticeTime * .18) * .85;
            float radius = 15. + sin(z * .08 + ${sheet.toFixed(1)}) * 3.;
            float across = (p.x - .5) * 15.;
            return vec3(cos(angle) * radius - sin(angle) * across, sin(angle) * radius + cos(angle) * across, z);
          }
        ` + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `
          vec3 tx = sheetPosition(uv + vec2(.001,0.)) - sheetPosition(uv - vec2(.001,0.));
          vec3 ty = sheetPosition(uv + vec2(0.,.001)) - sheetPosition(uv - vec2(0.,.001));
          vec3 objectNormal = normalize(cross(tx,ty));
        `);
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = sheetPosition(uv);');
      }
      shader.fragmentShader = `
        varying vec2 vTileUv;
        uniform float uLatticeTime, uLatticeEnergy;
        float tileMask() {
          vec2 cell = abs(fract(vTileUv * vec2(${columns.toFixed(1)}, ${rows.toFixed(1)})) - .5);
          return 1. - smoothstep(.39, .47, max(cell.x, cell.y));
        }
      ` + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        diffuseColor.rgb *= .08 + tileMask() * .92;
      `);
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        float sweep = pow(.5 + .5 * sin(vTileUv.y * 22. - uLatticeTime * 1.1 + vTileUv.x * 5.), 8.);
        vec3 tileColor = mix(vec3(.18,.75,1.), vec3(1.,.64,.22), .5 + .5 * sin(uLatticeTime * .12));
        totalEmissiveRadiance = tileColor * tileMask() * (.025 + sweep * (1.1 + uLatticeEnergy * 1.4));
      `);
    };
    material.customProgramCacheKey = () => `${columns}-${rows}-${sheet}`;
    return material;
  }
  const sheetGeometry = new THREE.PlaneGeometry(1, 1, 12, 100);
  for (let i = 0; i < 5; i++) {
    const sheet = new THREE.Mesh(sheetGeometry, tiledMaterial(10, 65, i));
    sheet.frustumCulled = false;
    scene.add(sheet);
  }
  const sphereMaterial = tiledMaterial(44, 28);
  const sphereGeometry = new THREE.SphereGeometry(1, 64, 40);
  const spheres = [[0,0,-12,6],[-9,6,-42,4],[11,-4,-58,5],[1,8,-82,6]].map(([x,y,z,size]) => {
    const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
    sphere.position.set(x,y,z);
    sphere.scale.setScalar(size);
    scene.add(sphere);
    return sphere;
  });
  addGlow(scene, texture, '#83bbff', [0, 2, -90], 48, .45);
  addDust(scene, texture, '#c3e2ef', 550, 100, 865);
  return {
    scene,
    update(time, signal, camera) {
      clock.value = time;
      energy.value = signal.mid + signal.impact;
      spheres.forEach((sphere, i) => { sphere.rotation.set(time * .09 + i, time * .17 + i, Math.sin(time * .2) * .15); });
      camera.position.set(Math.sin(time * .17) * 7, Math.sin(time * .13) * 5, 11 + Math.sin(time * .14) * 5);
      camera.lookAt(Math.sin(time * .12) * 2, 0, -22);
      camera.rotateZ(Math.sin(time * .16) * .38);
      camera.fov = 76;
    }
  };
}
