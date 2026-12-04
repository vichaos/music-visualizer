import * as THREE from 'three';

export function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const glow = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(.08, '#ffffff');
  glow.addColorStop(.2, 'rgba(255,255,255,.5)');
  glow.addColorStop(.5, 'rgba(255,255,255,.12)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

export function addGlow(scene, texture, color, position, size, opacity = 1) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture, color, opacity, blending: THREE.AdditiveBlending,
    transparent: true, depthWrite: false, toneMapped: false, fog: false
  }));
  sprite.position.set(...position);
  sprite.scale.set(size, size, 1);
  scene.add(sprite);
  return sprite;
}

export function addDust(scene, texture, color, count, spread, seed) {
  const random = randomSequence(seed);
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index++) {
    positions[index * 3] = (random() - .5) * spread;
    positions[index * 3 + 1] = (random() - .25) * spread * .5;
    positions[index * 3 + 2] = (random() - .5) * spread;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    map: texture, size: .14, color, transparent: true, opacity: .7,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  scene.add(points);
  return points;
}

export function advanceImpact(state, bass, delta) {
  if (delta <= 0) return;
  const onset = Math.max(0, (bass - state.floor - .065) * 2.7);
  state.floor += (bass - state.floor) * (1 - Math.exp(-delta * 8));
  state.impact = Math.min(1, Math.max(onset, state.impact * Math.exp(-delta * 4.5)));
}
