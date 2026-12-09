import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SunRaysShader } from './sun-rays.mjs';
import { BilateralShader } from './bilateral.mjs';
import { ColorThemeShader } from './color-theme.mjs';
import { createAudioTheme } from './audio-theme.mjs';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { glowTexture } from './world-common.mjs';
import { getRenderSize } from './render-size.mjs';
import { createForest } from './forest.mjs';
import { createCrystals } from './crystals.mjs';
import { createParticles } from './particles.mjs';
import { createShattered } from './shattered.mjs';
import { createLiquid } from './liquid.mjs';
import { createRibbons } from './ribbons.mjs';
import { createFracture } from './fracture.mjs';
import { createRift } from './rift.mjs';
import { createPetals } from './petals.mjs';
import { createAuric } from './auric.mjs';
import { createLattice } from './lattice.mjs';
import { createHelix } from './helix.mjs';
import { createCircuit } from './circuit.mjs';
import { createHalo } from './halo.mjs';
import { createSanctuary } from './sanctuary.mjs';
import { createVault } from './vault.mjs';
import { createReef } from './reef.mjs';
import { createMirror } from './mirror.mjs';
import { createWeave } from './weave.mjs';
import { createSonic } from './sonic.mjs';
import { createEclipse } from './eclipse.mjs';

export const scenes = [
  { name: 'Amber Forest', accent: '#f1cf8b', bloom: .48, exposure: 1.12 },
  { name: 'Obsidian Bloom', accent: '#ff986d', bloom: .55, exposure: 1.15 },
  { name: 'Stellar Drift', accent: '#a9ccff', bloom: .8, exposure: 1.18 },
  { name: 'Shattered Orbit', accent: '#d8e1e8', bloom: .55, exposure: 1.05 },
  { name: 'Mercury Forms', accent: '#f7b9d0', bloom: .5, exposure: 1.12 },
  { name: 'Ribbon Passage', accent: '#e6d6bd', bloom: .65, exposure: 1.0 },
  { name: 'Fracture Field', accent: '#e9acc9', bloom: .65, exposure: 1.05 },
  { name: 'Crystal Rift', accent: '#a8ddfa', bloom: .7, exposure: 1.0 },
  { name: 'Velvet Petals', accent: '#e6bcab', bloom: .6, exposure: 1.12 },
  { name: 'Auric Garden', accent: '#edcd86', bloom: .45, exposure: 1.05 },
  { name: 'Luminous Lattice', accent: '#a4e8ed', bloom: .58, exposure: 1.0 },
  { name: 'Helix Bloom', accent: '#edb397', bloom: .7, exposure: 1.05 },
  { name: 'Circuit Tide', accent: '#8ce2dd', bloom: .6, exposure: 1.0 },
  { name: 'Orbital Halo', accent: '#a4e4e3', bloom: .45, exposure: 1.0 },
  { name: 'Prism Sanctuary', accent: '#c6c2f5', bloom: .45, exposure: 1.05 },
  { name: 'Kaleido Vault', accent: '#95dfff', bloom: .5, exposure: 1.0 },
  { name: 'Ion Reef', accent: '#c3dfff', bloom: .65, exposure: 1.0 },
  { name: 'Mirror Engine', accent: '#c3d5ee', bloom: .45, exposure: 1.0 },
  { name: 'Neon Weave', accent: '#f19aca', bloom: .4, exposure: 1.0 },
  { name: 'Sonic Orbit', accent: '#d5b7f5', bloom: .6, exposure: 1.05 },
  { name: 'Event Horizon', accent: '#e9b280', bloom: .2, exposure: 1.0 }
];

export function createVisualizer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  // Size the drawing buffer explicitly; CSS fills the display independently.
  // Renderer and composer keep pixelRatio=1 so DPR cannot multiply the budget.
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const camera = new THREE.PerspectiveCamera(65, 1, .1, 500);
  const texture = glowTexture();
  const generator = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = generator.fromScene(room, .04);
  room.dispose();
  generator.dispose();

  const worlds = [
    createForest(texture, environment.texture),
    createCrystals(texture, environment.texture),
    createParticles(texture),
    createShattered(texture, environment.texture),
    createLiquid(texture, environment.texture),
    createRibbons(texture, environment.texture),
    createFracture(texture, environment.texture),
    createRift(texture, environment.texture),
    createPetals(texture, environment.texture),
    createAuric(texture, environment.texture),
    createLattice(texture, environment.texture),
    createHelix(texture, environment.texture),
    createCircuit(texture, environment.texture),
    createHalo(texture, environment.texture),
    createSanctuary(texture, environment.texture),
    createVault(texture, environment.texture),
    createReef(texture, environment.texture),
    createMirror(texture, environment.texture),
    createWeave(texture, environment.texture),
    createSonic(texture, environment.texture),
    createEclipse(texture, environment.texture)
  ];
  // Canvas antialiasing does not affect the offscreen scene used by postprocessing.
  // Keep HDR highlights and multisample that scene before bloom and tone mapping.
  const gl = renderer.getContext();
  const colorSamples = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES);
  const depthSamples = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, gl.SAMPLES);
  const samples = Math.max(0, ...Array.from(colorSamples).filter(count => count <= 4 && depthSamples.includes(count)));
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples });
  const composer = new EffectComposer(renderer, target);
  const renderPass = new RenderPass(worlds[0].scene, camera);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .5, .35, 1.0);
  composer.addPass(renderPass);
  const rays = new ShaderPass(SunRaysShader);
  composer.addPass(rays);
  const bilateral = new ShaderPass(BilateralShader);
  composer.addPass(bilateral);
  composer.addPass(bloom);
  const colorTheme = new ShaderPass(ColorThemeShader);
  composer.addPass(colorTheme);
  const theme = createAudioTheme();
  const baseHues = scenes.map(scene => new THREE.Color(scene.accent).getHSL({}).h);
  let previewing = false;
  const projectedSun = new THREE.Vector3();
  composer.addPass(new OutputPass());
  let width = 1;
  let height = 1;
  let quality = '1080p';
  let renderWidth = 0;
  let renderHeight = 0;
  let disposed = false;

  function resize(nextWidth = canvas.clientWidth, nextHeight = canvas.clientHeight) {
    width = Math.max(1, nextWidth);
    height = Math.max(1, nextHeight);
    const size = getRenderSize(width, height, window.devicePixelRatio, quality);
    if (size.width !== renderWidth || size.height !== renderHeight) {
      renderWidth = size.width;
      renderHeight = size.height;
      renderer.setSize(renderWidth, renderHeight, false);
      composer.setSize(renderWidth, renderHeight);
    }
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function render(index, time, signal, calm = false) {
    if (disposed || renderer.getContext().isContextLost()) return;
    const world = worlds[index];
    const activity = calm ? { bass: .25, mid: .2, treble: .2, level: .2, impact: 0 } : signal;
    world.update(calm ? 8 : time, activity, camera, calm, renderHeight / height);
    camera.updateProjectionMatrix();
    renderPass.scene = world.scene;
    bilateral.enabled = Boolean(world.mirror);
    rays.enabled = Boolean(world.raySource);
    if (rays.enabled) {
      camera.updateMatrixWorld();
      projectedSun.copy(world.raySource).project(camera);
      rays.uniforms.lightPosition.value.set(projectedSun.x * .5 + .5, projectedSun.y * .5 + .5);
      rays.uniforms.aspect.value = width / height;
      rays.uniforms.strength.value = (world.rayStrength ?? .5) * (1 + activity.bass * .2);
      rays.enabled = projectedSun.z > -1 && projectedSun.z < 1;
    }
    bloom.strength = scenes[index].bloom * .9 + activity.impact * .12;
    const palette = theme.update(time, activity, calm || previewing);
    colorTheme.enabled = palette.mix > .0001;
    colorTheme.uniforms.hue.value = palette.hue - baseHues[index];
    colorTheme.uniforms.saturation.value = palette.saturation;
    colorTheme.uniforms.amount.value = palette.mix;
    renderer.toneMappingExposure = scenes[index].exposure;
    composer.render();
  }

  return {
    resize,
    render,
    setQuality(value) { quality = value; },
    previews(canvases) {
      const originalWidth = width;
      const originalHeight = height;
      resize(320, 160);
      previewing = true;
      canvases.forEach((preview, index) => {
        render(index, 8, { bass: .3, mid: .2, treble: .25, level: .2, impact: 0 });
        preview.width = 320;
        preview.height = 160;
        preview.getContext('2d').drawImage(canvas, 0, 0, 320, 160);
      });
      previewing = false;
      resize(originalWidth, originalHeight);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      const geometries = new Set();
      const materials = new Set();
      for (const world of worlds) {
        world.scene.traverse(object => {
          // Instance attributes and shadow targets are not owned by geometry/materials.
          if (object.isInstancedMesh) object.dispose();
          if (object.isLight) object.shadow?.dispose();
          if (object.geometry) geometries.add(object.geometry);
          if (object.material) {
            const list = Array.isArray(object.material) ? object.material : [object.material];
            list.forEach(material => materials.add(material));
          }
        });
      }
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
      texture.dispose();
      environment.dispose();
      bloom.dispose();
      composer.passes.forEach(pass => { if (pass !== bloom) pass.dispose(); });
      composer.dispose();
      renderer.dispose();
    }
  };
}
