import { randomSequence } from './world-common.mjs';

// Fixed-step emission preserves the path already travelled; only new particles follow the head.
export function createParticleMotion({ count = 22000, heads = 3, samples = 120, seed = 176 } = {}) {
  const random = randomSequence(seed);
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const births = new Float32Array(count).fill(-100);
  const seeds = new Float32Array(count);
  const branches = new Float32Array(count);
  const trails = new Float32Array(heads * samples * 3);
  const states = Array.from({ length: heads }, (_, index) => ({
    p: [Math.cos(index * 2.1) * 5, Math.sin(index * 2.1) * 4, index - 1],
    v: [Math.sin(index + 1) * 4, Math.cos(index) * 4, 1],
    force: [0, 0, 0], nextTurn: 0, history: new Float32Array(samples * 3), cursor: 0
  }));
  let clock = 0, cursor = 0, accumulator = 0;
  const step = 1 / 90;
  for (let i = 0; i < count; i++) seeds[i] = random();
  function tick(signal) {
    clock += step;
    states.forEach((head, branch) => {
      if (clock >= head.nextTurn) {
        head.force = [(random() - .5) * 26, (random() - .5) * 26, (random() - .5) * 14];
        head.nextTurn = clock + .18 + random() * .48;
      }
      const speed = 7 + signal.level * 6 + signal.bass * 5;
      for (let axis = 0; axis < 3; axis++) {
        const limit = axis === 0 ? 11 : axis === 1 ? 7 : 5;
        const position = head.p[axis];
        const restoring = position * .7 + Math.sign(position) * Math.max(0, Math.abs(position) - limit) ** 2 * 5;
        head.v[axis] += (head.force[axis] - restoring) * step * 3;
      }
      const magnitude = Math.hypot(...head.v) || 1;
      for (let axis = 0; axis < 3; axis++) {
        head.v[axis] *= 1 + (speed / magnitude - 1) * .07;
        head.p[axis] += head.v[axis] * step;
        head.history[head.cursor * 3 + axis] = head.p[axis];
      }
      head.cursor = (head.cursor + 1) % samples;
      for (let particle = 0; particle < 9; particle++) {
        const base = cursor * 3;
        for (let axis = 0; axis < 3; axis++) {
          positions[base + axis] = head.p[axis] + (random() - .5) * .06;
          velocities[base + axis] = (random() - .5) * (1.3 + signal.treble * 2) + head.v[axis] * .025;
        }
        births[cursor] = clock;
        branches[cursor] = branch;
        cursor = (cursor + 1) % count;
      }
    });
  }
  function updateTrails() {
    states.forEach((head, branch) => {
      for (let sample = 0; sample < samples; sample++) {
        const source = ((head.cursor - 1 - sample + samples) % samples) * 3;
        const target = (branch * samples + sample) * 3;
        for (let axis = 0; axis < 3; axis++) trails[target + axis] = head.history[source + axis];
      }
    });
  }
  function advance(delta, signal) {
    accumulator += Math.max(0, Math.min(delta, .1));
    while (accumulator + 1e-9 >= step) {
      tick(signal);
      accumulator -= step;
    }
    updateTrails();
  }
  // Populate both historical dust and filaments before thumbnail / first render.
  const resting = { bass: .2, mid: .2, treble: .2, level: .2 };
  for (let i = 0; i < 360; i++) tick(resting);
  updateTrails();
  return { positions, velocities, births, seeds, branches, trails, advance, get time() { return clock; } };
}
