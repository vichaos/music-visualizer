import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

const quiet = { bass: 0, mid: 0, treble: 0, level: 0, impact: 0 };
const loud = { bass: 1, mid: 1, treble: 1, level: 1, impact: 1 };
const entries = [
  ['auric', 'createAuric'], ['lattice', 'createLattice'], ['helix', 'createHelix'],
  ['circuit', 'createCircuit'], ['halo', 'createHalo'], ['sanctuary', 'createSanctuary'],
  ['vault', 'createVault'], ['reef', 'createReef'], ['mirror', 'createMirror'], ['weave', 'createWeave'],
  ['sonic', 'createSonic'], ['eclipse', 'createEclipse']
];
function snapshot(world, camera) {
  world.scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  const state = [...camera.matrix.elements, camera.fov];
  world.scene.traverse(object => {
    state.push(...object.matrixWorld.elements);
    if (object.instanceMatrix) state.push(...object.instanceMatrix.array);
    if (object.isLight) state.push(object.intensity);
  });
  return state;
}
for (const [file, name] of entries) {
  test(`${file}: deterministic frozen poses, finite animation and stable resources`, async () => {
    const module = await import(`../${file}.mjs`).catch(() => null);
    assert.ok(module?.[name], `${file} world is not implemented`);
    const world = module[name](new THREE.Texture(), new THREE.Texture());
    const camera = new THREE.PerspectiveCamera(65, 16 / 9, .1, 500);
    const resources = () => {
      const objects = [], geometries = new Set(), materials = new Set();
      world.scene.traverse(object => {
        objects.push(object);
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) materials.add(object.material);
      });
      return { objects, geometries, materials };
    };
    const original = resources();
    world.update(8, quiet, camera);
    const first = snapshot(world, camera);
    world.update(8, quiet, camera);
    assert.deepEqual(snapshot(world, camera), first, 'same-time redraw must not drift');
    for (const time of [0, .016, 12, 45, 120, 3600]) {
      world.update(time, loud, camera);
      assert.ok(snapshot(world, camera).every(Number.isFinite), `invalid pose at ${time}`);
      assert.ok(camera.fov > 20 && camera.fov < 110);
    }
    assert.deepEqual(resources(), original, 'animation must reuse GPU resources');
    world.update(8, quiet, camera);
    assert.deepEqual(snapshot(world, camera), first, 'returning to a frozen time restores the pose');
    world.scene.traverse(object => {
      const positions = object.geometry?.attributes.position?.array;
      if (positions) assert.ok(positions.every(Number.isFinite), 'geometry contains invalid coordinates');
    });
  });
}
