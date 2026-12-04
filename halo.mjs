import * as THREE from 'three';
import { addDust, addGlow } from './world-common.mjs';

export function createHalo(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#07111d');
  scene.fog = new THREE.FogExp2('#10202d', .009);
  scene.environment = environment;
  scene.environmentIntensity = .6;
  scene.add(new THREE.HemisphereLight('#bcd5de', '#1c1721', .5));
  const key = new THREE.DirectionalLight('#bbecff', 2.5);
  key.position.set(-10, 20, -18);
  scene.add(key);
  const light = new THREE.PointLight('#58ddd9', 170, 100, 1.3);
  light.position.set(0, 5, 0);
  scene.add(light);
  const system = new THREE.Group();
  scene.add(system);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(3.5, 3), new THREE.MeshPhysicalMaterial({ color: '#080f18', metalness: 1, roughness: .38, clearcoat: .05, envMapIntensity: .3 }));
  system.add(core);
  const rings = [];
  for (let i = 0; i < 7; i++) {
    const radius = 5.2 + i * 2.5;
    const profile = [
      new THREE.Vector2(radius, -.12), new THREE.Vector2(radius + .1, -.22),
      new THREE.Vector2(radius + 1.45, -.22), new THREE.Vector2(radius + 1.55, -.08),
      new THREE.Vector2(radius + 1.55, .08), new THREE.Vector2(radius + 1.45, .22),
      new THREE.Vector2(radius + .1, .22), new THREE.Vector2(radius, .12), new THREE.Vector2(radius, -.12)
    ];
    const material = new THREE.MeshStandardMaterial({ color: '#5a8795', metalness: .9, roughness: .22, emissive: '#1a666b', emissiveIntensity: .15 });
    const ring = new THREE.Group();
    ring.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 128), material));
    const edgeMaterial = new THREE.MeshBasicMaterial({ color: '#7df5e3', toneMapped: false });
    for (const r of [radius + .07, radius + 1.48]) {
      const edge = new THREE.Mesh(new THREE.TorusGeometry(r, .04, 5, 128), edgeMaterial);
      edge.rotation.x = Math.PI / 2;
      edge.position.y = .2;
      ring.add(edge);
    }
    system.add(ring);
    rings.push({ ring, material, edgeMaterial });
  }
  const orbiters = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#98aab6', metalness: .92, roughness: .19 }), 32);
  orbiters.frustumCulled = false;
  system.add(orbiters);
  const transform = new THREE.Object3D();
  const cool = new THREE.Color('#65e4ed'), warm = new THREE.Color('#ffa664');
  const hue = new THREE.Color();
  const raySource = new THREE.Vector3(-4, 4, -35);
  const glow = addGlow(scene, texture, '#58bce3', raySource.toArray(), 65, .4);
  addDust(scene, texture, '#aec6e9', 1200, 120, 861);
  return {
    scene, raySource, rayStrength: .2,
    update(time, signal, camera) {
      hue.copy(cool).lerp(warm, .5 + Math.sin(time * .09) * .5);
      glow.material.color.copy(hue);
      light.color.copy(hue);
      light.intensity = 35 + signal.impact * 40;
      core.rotation.set(time * .13, time * .18, time * .07);
      system.rotation.set(Math.sin(time * .11) * .18, time * .05, Math.sin(time * .09) * .12);
      rings.forEach(({ ring, material, edgeMaterial }, i) => {
        ring.position.y = Math.sin(time * .65 - i * .7) * (1 + signal.bass * 1.6);
        ring.rotation.set(Math.sin(time * .21 + i * .3) * .13, 0, Math.cos(time * .17 + i * .4) * .13);
        material.emissive.copy(hue);
        material.emissiveIntensity = .05 + signal.mid * .15;
        edgeMaterial.color.copy(hue).multiplyScalar(.55 + .55 * (.5 + .5 * Math.sin(time * 1.5 - i)) + signal.impact * .6);
      });
      for (let i = 0; i < orbiters.count; i++) {
        const angle = i * 2.39996 + time * (.07 + (i % 3) * .015);
        const radius = 23 + (i % 5) * 2;
        transform.position.set(Math.cos(angle) * radius, Math.sin(angle * 2 + i) * 4, Math.sin(angle) * radius);
        transform.rotation.set(time * .2 + i, time * .12 + i, i);
        transform.scale.setScalar(.3 + (i % 4) * .22);
        transform.updateMatrix();
        orbiters.setMatrixAt(i, transform.matrix);
      }
      orbiters.instanceMatrix.needsUpdate = true;
      camera.position.set(Math.sin(time * .12) * 13, 13 + Math.sin(time * .16) * 7, 27 + Math.sin(time * .11) * 6);
      camera.lookAt(0, 0, 0);
      camera.rotateZ(Math.sin(time * .14) * .28);
      camera.fov = 72;
    }
  };
}
