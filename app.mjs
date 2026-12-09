import { demoSignal, openMicrophone, silence } from './audio.mjs';
import { advanceImpact } from './world-common.mjs';

const byId = id => document.getElementById(id);
const stage = byId('stage');
const canvas = byId('visual');
const microphone = byId('mic');
const fullscreen = byId('fullscreen');
const pause = byId('pause');
const quality = byId('quality');
const auto = byId('auto');
const notice = byId('notice');
const loading = byId('loading');
const veil = byId('transition');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const meters = ['bass', 'mid', 'treble'].map(name => [name, byId(name)]);
const bars = Array.from(document.querySelectorAll('.signal span'));
const signal = { ...silence };
const dynamics = { floor: .3, impact: 0 };
const thumbnails = [];
let renderer;
let scenes = [];
let microphoneInput = null;
let inputGeneration = 0;
let currentScene = 0;
let transition = null;
let previousTime;
let elapsed = 8;
let sceneAge = 0;
const sceneOrder = [0, 9, 15, 10, 3, 16, 11, 2, 19, 20, 7, 12, 17, 5, 18, 13, 4, 6, 14, 8, 1];
const shotLength = [30, 23, 25, 20, 28, 25, 23, 20, 30, 30, 28, 30, 25, 30, 28, 25, 28, 23, 25, 30, 30];
let paused = false;
let automatic = !reducedMotion.matches;
let gain = 1;
let pixelDensity = window.devicePixelRatio || 1;
let idleTimer;

try {
  const savedQuality = localStorage.getItem('vie-visualizer-quality');
  if (savedQuality === '720p' || savedQuality === '1080p') quality.value = savedQuality;
} catch { /* Storage may be unavailable in private or embedded browsers. */ }

quality.addEventListener('change', () => {
  if (!renderer) return;
  renderer.setQuality(quality.value);
  resizeVisuals();
  try { localStorage.setItem('vie-visualizer-quality', quality.value); } catch { /* Optional preference. */ }
});

function showNotice(message = '') {
  notice.hidden = !message;
  notice.textContent = message;
}

function updateSceneLabels() {
  const scene = scenes[currentScene];
  byId('scene-title').textContent = scene.name;
  byId('scene-index').textContent = `WORLD ${String(currentScene + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')}`;
  stage.style.setProperty('--scene', scene.accent);
  thumbnails.forEach(({ button }, index) => {
    button.setAttribute('aria-pressed', String(index === currentScene));
  });
}

function chooseScene(index, manual = true) {
  if (!renderer) return;
  if (manual) {
    automatic = false;
    auto.setAttribute('aria-pressed', 'false');
  }
  if (transition) {
    transition = null;
    veil.style.opacity = '0';
  }
  if (index === currentScene) return;
  if (reducedMotion.matches || paused || (!manual && dynamics.impact > .24)) {
    currentScene = index;
    sceneAge = 0;
    updateSceneLabels();
    renderer.render(currentScene, elapsed, { ...signal, impact: 0 }, reducedMotion.matches);
    return;
  }
  transition = { next: index, age: 0, switched: false };
}

function updateInput() {
  const live = Boolean(microphoneInput);
  byId('source-label').textContent = live ? 'Microphone live' : 'Demo mode';
  byId('status-light').toggleAttribute('data-live', live);
  byId('input-label').textContent = live ? 'LIVE MICROPHONE' : 'DEMO SIGNAL';
  byId('mic-label').textContent = live ? 'Disable microphone' : 'Enable microphone';
  microphone.setAttribute('aria-pressed', String(live));
}

function stopMicrophone() {
  microphoneInput?.stop();
  microphoneInput = null;
  Object.assign(signal, silence);
  dynamics.floor = demoSignal(elapsed).bass;
  dynamics.impact = 0;
  updateInput();
}

microphone.addEventListener('click', async () => {
  showNotice();
  if (microphoneInput) {
    stopMicrophone();
    return;
  }
  microphone.disabled = true;
  byId('mic-label').textContent = 'Waiting for microphone…';
  const generation = ++inputGeneration;
  try {
    const input = await openMicrophone(() => {
      if (generation !== inputGeneration) return;
      stopMicrophone();
      showNotice('Microphone disconnected. Demo mode resumed.');
    });
    if (generation !== inputGeneration) {
      input.stop();
      return;
    }
    microphoneInput = input;
    Object.assign(signal, silence);
    dynamics.floor = input.read().bass;
    dynamics.impact = 0;
  } catch (error) {
    const messages = {
      NotAllowedError: 'Microphone access was blocked. Allow it in your browser and try again.',
      NotFoundError: 'No microphone was found.',
      NotReadableError: 'The microphone is unavailable. Check your device and try again.'
    };
    showNotice(messages[error.name] || error.message || 'Could not open the microphone.');
  } finally {
    microphone.disabled = false;
    updateInput();
  }
});

byId('sensitivity').addEventListener('input', event => {
  gain = Number(event.target.value);
  byId('gain-value').textContent = gain.toFixed(1) + '×';
});
auto.setAttribute('aria-pressed', String(automatic));
auto.addEventListener('click', () => {
  automatic = !automatic;
  sceneAge = 0;
  auto.setAttribute('aria-pressed', String(automatic));
});
function togglePause() {
  paused = !paused;
  pause.textContent = paused ? 'Resume' : 'Pause';
  pause.setAttribute('aria-pressed', String(paused));
}
pause.addEventListener('click', togglePause);
reducedMotion.addEventListener('change', () => {
  automatic = false;
  auto.setAttribute('aria-pressed', 'false');
});

function isExpanded() {
  return document.fullscreenElement === stage || stage.classList.contains('expanded');
}
function updateFullscreen() {
  fullscreen.setAttribute('aria-label', isExpanded() ? 'Exit fullscreen' : 'Enter fullscreen');
  document.body.classList.toggle('expanded-view', stage.classList.contains('expanded'));
  revealControls();
}
async function toggleFullscreen() {
  if (stage.classList.contains('expanded')) {
    stage.classList.remove('expanded');
  } else if (document.fullscreenElement === stage) {
    await document.exitFullscreen();
  } else {
    try {
      await stage.requestFullscreen();
    } catch {
      stage.classList.add('expanded');
    }
  }
  updateFullscreen();
}
fullscreen.addEventListener('click', event => {
  if (event.detail > 0) fullscreen.blur();
  void toggleFullscreen();
});
function revealControls() {
  stage.classList.remove('immersive-idle');
  clearTimeout(idleTimer);
  if (isExpanded()) {
    idleTimer = setTimeout(() => {
      if (!stage.contains(document.activeElement)) stage.classList.add('immersive-idle');
    }, 3000);
  }
}
stage.addEventListener('pointermove', revealControls);
stage.addEventListener('pointerdown', revealControls);
stage.addEventListener('focusin', revealControls);
document.addEventListener('fullscreenchange', updateFullscreen);
document.addEventListener('keydown', event => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target.matches('input, textarea, select, [contenteditable="true"]')) return;
  if (/^[1-9]$/.test(event.key) && Number(event.key) <= scenes.length) chooseScene(Number(event.key) - 1);
  if (renderer && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    chooseScene(((transition?.next ?? currentScene) + direction + scenes.length) % scenes.length);
  }
  if (event.key.toLowerCase() === 'f' && !fullscreen.hidden) void toggleFullscreen();
  if (event.key === 'Escape' && stage.classList.contains('expanded')) void toggleFullscreen();
  if (event.code === 'Space' && !event.target.closest('button')) {
    event.preventDefault();
    togglePause();
  }
  revealControls();
});
window.addEventListener('pagehide', () => {
  inputGeneration++;
  stopMicrophone();
});
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  loading.hidden = false;
  loading.textContent = 'Graphics interrupted. Waiting for recovery…';
});
canvas.addEventListener('webglcontextrestored', () => {
  // Rebuild all render targets after the browser restores the GPU context.
  window.location.reload();
});

function frame(timestamp) {
  const delta = previousTime === undefined ? 0 : Math.min(.06, (timestamp - previousTime) / 1000);
  previousTime = timestamp;
  if (!document.hidden && renderer) {
    // Some hosts change DPR without firing resize or resolution media-query events.
    if (pixelDensity !== (window.devicePixelRatio || 1)) resizeVisuals();
    const raw = microphoneInput?.read() ?? demoSignal(elapsed);
    const smoothing = 1 - Math.exp(-delta * 14);
    for (const band of Object.keys(signal)) {
      const target = Math.min(1, raw[band] * gain);
      signal[band] += (target - signal[band]) * smoothing;
    }
    advanceImpact(dynamics, Math.min(1, raw.bass * gain), delta);
    if (!paused) {
      elapsed += delta;
      sceneAge += delta;
    }
    const hold = shotLength[currentScene] ?? 25;
    if (automatic && !paused && !transition && sceneAge > hold &&
        (dynamics.impact > .16 || sceneAge > hold + 3)) {
      const next = sceneOrder[(sceneOrder.indexOf(currentScene) + 1) % sceneOrder.length];
      chooseScene(next, false);
    }
    if (transition) {
      transition.age += delta;
      veil.style.opacity = String(Math.sin(Math.min(1, transition.age / .55) * Math.PI));
      if (transition.age >= .275 && !transition.switched) {
        currentScene = transition.next;
        transition.switched = true;
        sceneAge = 0;
        updateSceneLabels();
      }
      if (transition.age >= .55) {
        transition = null;
        veil.style.opacity = '0';
      }
    }
    const calm = reducedMotion.matches;
    if (!paused || transition || calm) {
      renderer.render(currentScene, elapsed, { ...signal, impact: dynamics.impact }, calm);
    }
    meters.forEach(([band, element]) => { element.style.transform = `scaleX(${signal[band]})`; });
    bars.forEach((bar, index) => {
      const energy = signal[index < 5 ? 'bass' : index < 10 ? 'mid' : 'treble'];
      const phase = .45 + .55 * Math.abs(Math.sin(index * 1.73 + (calm ? 0 : elapsed * 4)));
      bar.style.transform = `scaleY(${.08 + Math.min(.92, energy * phase * 1.4)})`;
    });
  }
  requestAnimationFrame(frame);
}

function resizeVisuals() {
  if (!renderer) return;
  pixelDensity = window.devicePixelRatio || 1;
  renderer.resize();
  renderer.render(currentScene, elapsed, { ...signal, impact: 0 }, reducedMotion.matches);
}

async function start() {
  try {
    const module = await import('./visual.mjs');
    scenes = module.scenes;
    renderer = module.createVisualizer(canvas);
    renderer.setQuality(quality.value);
    scenes.forEach((scene, index) => {
      const button = document.createElement('button');
      button.className = 'preset';
      button.type = 'button';
      button.setAttribute('aria-label', scene.name);
      const preview = document.createElement('canvas');
      preview.className = 'preview';
      preview.setAttribute('aria-hidden', 'true');
      const caption = document.createElement('span');
      caption.className = 'preset-caption';
      caption.textContent = scene.name;
      button.append(preview, caption);
      button.addEventListener('click', () => chooseScene(index));
      byId('presets').append(button);
      thumbnails.push({ button, preview });
    });
    renderer.resize();
    renderer.previews(thumbnails.map(({ preview }) => preview));
    renderer.render(0, elapsed, { ...demoSignal(elapsed), impact: 0 }, reducedMotion.matches);
    new ResizeObserver(resizeVisuals).observe(stage);
    loading.hidden = true;
    quality.disabled = false;
    stage.setAttribute('aria-busy', 'false');
    updateSceneLabels();
    requestAnimationFrame(frame);
  } catch (error) {
    renderer?.dispose();
    renderer = null;
    loading.textContent = /fetch|import/i.test(error.message)
      ? 'The visualizer could not load. Check that the local server is running, then reload.'
      : 'The 3D visuals could not start. Enable hardware acceleration in your browser, then reload.';
    stage.setAttribute('aria-busy', 'false');
    console.error('Visualizer startup failed', error);
  }
}

void start();
