import * as THREE from 'three';
import { addDust, addGlow, randomSequence } from './world-common.mjs';

export function createForest(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#334c63');
  scene.fog = new THREE.FogExp2('#526b83', .021);
  scene.environment = environment;
  scene.environmentIntensity = .65;
  scene.add(new THREE.HemisphereLight('#c9e2f4', '#111820', .8));
  const sun = new THREE.DirectionalLight('#fff0d1', 5);
  sun.position.set(-18, 35, -38);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, near: .5, far: 180 });
  sun.shadow.bias = -.0004;
  sun.shadow.normalBias = .04;
  sun.target.position.set(0, 0, -40);
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight('#91caff', 3);
  rim.position.set(18, 10, 12);
  scene.add(rim);

  const sky = new THREE.Mesh(new THREE.SphereGeometry(240, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { zenith: { value: new THREE.Color('#263c57') }, horizon: { value: new THREE.Color('#b4b8aa') } },
    vertexShader: `varying vec3 vDirection;
      void main() { vDirection = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec3 vDirection; uniform vec3 zenith; uniform vec3 horizon;
      void main() {
        float height = normalize(vDirection).y;
        vec3 color = mix(horizon, zenith, smoothstep(-.1, .7, height));
        gl_FragColor = vec4(color, 1.);
      }`
  }));
  scene.add(sky);
  const sunlight = addGlow(scene, texture, '#ffdb8f', [-8, 25, -85], 80, .85);
  sunlight.material.color.multiplyScalar(3.5);
  const sunCore = addGlow(scene, texture, '#fff4c4', [-8, 25, -84], 16, 1.1);
  sunCore.material.color.multiplyScalar(5);

  const groundGeometry = new THREE.PlaneGeometry(160, 220, 55, 75);
  groundGeometry.rotateX(-Math.PI / 2);
  const groundPositions = groundGeometry.attributes.position;
  for (let index = 0; index < groundPositions.count; index++) {
    const x = groundPositions.getX(index);
    const z = groundPositions.getZ(index);
    groundPositions.setY(index, Math.sin(x * .17) * .52 + Math.cos(z * .1 + x * .09) * .3 - 1);
  }
  groundGeometry.computeVertexNormals();
  const ground = new THREE.Mesh(groundGeometry, new THREE.MeshStandardMaterial({
    color: '#1c3227', roughness: .94, metalness: .1
  }));
  ground.position.z = -65;
  ground.receiveShadow = true;
  scene.add(ground);

  const profile = [
    [0, 1.32], [.35, 1.31], [.9, 1.23], [1.45, 1.04],
    [1.95, .73], [2.3, .36], [2.45, .09], [2.4, -.04],
    [1.95, -.16], [1.2, -.25], [.4, -.27], [0, -.25]
  ].map(([radius, height]) => new THREE.Vector2(radius, height));
  const capGeometry = new THREE.LatheGeometry(profile, 32);
  const capMaterial = new THREE.MeshStandardMaterial({
    color: '#131923', metalness: .94, roughness: .17, emissive: '#b87538', emissiveIntensity: .55
  });
  capMaterial.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vForm;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvForm = position;');
    shader.fragmentShader = 'varying vec3 vForm;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float grain = sin(vForm.x * 7. + sin(vForm.z * 10.)) * sin(vForm.z * 13. + vForm.y * 11.);
      diffuseColor.rgb *= .65 + .45 * grain;
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      float vein = pow(1. - abs(sin(vForm.x * 5. + sin(vForm.z * 5.5) * 2. + vForm.y * 6.)), 8.);
      float breaks = smoothstep(-.1, .65, sin(vForm.z * 6. + vForm.x * 4.));
      totalEmissiveRadiance *= .05 + vein * breaks * 3.;
    `);
  };
  const stemGeometry = new THREE.CylinderGeometry(.17, .65, 6, 14, 16);
  stemGeometry.translate(0, 3, 0);
  const positions = stemGeometry.attributes.position;
  for (let index = 0; index < positions.count; index++) {
    const height = positions.getY(index);
    positions.setX(index, positions.getX(index) + Math.sin(height * .55) * .55);
  }
  stemGeometry.computeVertexNormals();
  const count = 210;
  const caps = new THREE.InstancedMesh(capGeometry, capMaterial, count);
  const stems = new THREE.InstancedMesh(stemGeometry, capMaterial, count);
  caps.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  stems.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  caps.frustumCulled = stems.frustumCulled = false;
  caps.castShadow = stems.castShadow = true;
  caps.receiveShadow = stems.receiveShadow = true;
  scene.add(caps, stems);
  const random = randomSequence(490);
  const mushrooms = Array.from({ length: count }, (_, index) => {
    const side = index % 2 ? 1 : -1;
    return {
      x: side * (5.5 + random() ** 1.6 * 65),
      z: random() * 220, scale: 1 + random() ** 2 * 2.6,
      height: 1.3 + random() * 1.6, angle: random() * Math.PI * 2,
      phase: random() * Math.PI * 2
    };
  });
  const transform = new THREE.Object3D();
  const dust = addDust(scene, texture, '#ffe7a3', 650, 85, 145);
  dust.position.z = -35;

  return {
    scene, raySource: new THREE.Vector3(-8, 25, -85), rayStrength: 1,
    update(time, signal, camera, calm) {
      const travel = time * 5.2;
      for (let index = 0; index < count; index++) {
        const mushroom = mushrooms[index];
        const z = 24 - ((mushroom.z + travel) % 220);
        const sway = calm ? 0 : Math.sin(time * .55 + mushroom.phase) * .025 * (1 + signal.mid);
        const groundY = Math.sin(mushroom.x * .17) * .52 + Math.cos((z + 65) * .1 + mushroom.x * .09) * .3 - 1;
        transform.position.set(mushroom.x, groundY, z);
        transform.rotation.set(sway, mushroom.angle, sway * .7);
        transform.scale.set(mushroom.scale, mushroom.scale * mushroom.height, mushroom.scale);
        transform.updateMatrix();
        stems.setMatrixAt(index, transform.matrix);
        const growth = calm ? 1 : 1 + signal.bass * .055;
        transform.position.y = groundY + 6 * mushroom.scale * mushroom.height;
        transform.scale.set(mushroom.scale * growth, mushroom.scale * 1.25, mushroom.scale * growth);
        transform.updateMatrix();
        caps.setMatrixAt(index, transform.matrix);
      }
      caps.instanceMatrix.needsUpdate = stems.instanceMatrix.needsUpdate = true;
      capMaterial.emissiveIntensity = .45 + signal.mid * 1.5 + signal.impact * .8;
      sunlight.material.opacity = .68 + signal.bass * .12;
      sun.intensity = 4.2 + signal.impact * 1.5;
      dust.rotation.y = time * .015;
      dust.position.y = Math.sin(time * .22) * 1.2;
      dust.material.opacity = .45 + signal.treble * .45;
      camera.position.set(Math.sin(time * .13) * 2, 2.2 + Math.sin(time * .22) * .65, 10);
      camera.lookAt(Math.sin(time * .16) * 7, 12 + Math.sin(time * .15) * 9, -28);
      camera.rotateZ(Math.sin(time * .12) * .13);
      camera.fov = 76 + signal.impact * 2;
    }
  };
}
