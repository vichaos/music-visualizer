import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createParticles } from '../particles.mjs';

test('particle shaders follow the actual buffer scale without advancing frozen trails', () => {
  // The display remains Retina when the selected render buffer is only 720p.
  globalThis.window = { devicePixelRatio: 2 };
  try {
    const world = createParticles(null);
    const camera = new THREE.PerspectiveCamera();
    const signal = { bass: .2, mid: .2, treble: .2, level: .2, impact: 0 };
    const points = world.scene.children.filter(object => object.isPoints && object.material.isShaderMaterial);
    assert.equal(points.length, 2);
    world.update(8, signal, camera, false, 1);
    const positions = points.map(object => object.geometry.attributes.position.array.slice());
    for (const scale of [1, 2 / 3, 2]) {
      world.update(8, signal, camera, false, scale);
      points.forEach((object, index) => {
        assert.equal(object.material.uniforms.uPixelRatio.value, scale);
        assert.deepEqual(object.geometry.attributes.position.array, positions[index]);
      });
    }
  } finally {
    delete globalThis.window;
  }
});
