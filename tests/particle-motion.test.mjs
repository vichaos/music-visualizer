import test from 'node:test';
import assert from 'node:assert/strict';
import { createParticleMotion } from '../particle-motion.mjs';
const quiet = { bass: 0, level: 0, mid: 0, treble: 0 };
const loud = { bass: 1, level: 1, mid: 1, treble: 1 };
test('zero delta freezes both heads and historical dust', () => {
  const sim = createParticleMotion();
  const history = sim.trails.slice(), dust = sim.positions.slice(), clock = sim.time;
  sim.advance(0, loud);
  assert.equal(sim.time, clock);
  assert.deepEqual(sim.trails, history);
  assert.deepEqual(sim.positions, dust);
});
test('old emissions retain their birth positions while heads advance', () => {
  const sim = createParticleMotion();
  const oldBirth = sim.births[0], oldPosition = sim.positions.slice(0, 3);
  const head = sim.trails.slice(0, 3);
  sim.advance(.05, loud);
  assert.equal(sim.births[0], oldBirth);
  assert.deepEqual(sim.positions.slice(0, 3), oldPosition);
  assert.notDeepEqual(sim.trails.slice(0, 3), head);
});
test('fixed steps give the same paths at 30 and 60 fps', () => {
  const a = createParticleMotion(), b = createParticleMotion();
  for (let i = 0; i < 300; i++) a.advance(1 / 30, quiet);
  for (let i = 0; i < 600; i++) b.advance(1 / 60, quiet);
  assert.deepEqual(a.trails, b.trails);
  assert.deepEqual(a.births, b.births);
});
test('louder audio increases head travel', () => {
  const a = createParticleMotion(), b = createParticleMotion();
  const startA = a.trails.slice(0, 3), startB = b.trails.slice(0, 3);
  a.advance(.1, quiet); b.advance(.1, loud);
  const distance = (sim, start) => Math.hypot(...start.map((v, i) => sim.trails[i] - v));
  assert.ok(distance(b, startB) > distance(a, startA));
});
test('long-running emission stays finite and bounded; inactive gaps are clamped', () => {
  const sim = createParticleMotion();
  for (let i = 0; i < 1800; i++) sim.advance(1 / 30, loud);
  for (const value of sim.trails) assert.ok(Number.isFinite(value) && Math.abs(value) < 35);
  for (const value of sim.positions) assert.ok(Number.isFinite(value) && Math.abs(value) < 35);
  const before = sim.time;
  sim.advance(120, loud);
  assert.ok(sim.time - before <= .101);
  assert.ok(Math.max(...sim.births) > sim.time - .02);
});
