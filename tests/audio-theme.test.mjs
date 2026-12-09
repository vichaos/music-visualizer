import test from 'node:test';
import assert from 'node:assert/strict';

const { createAudioTheme } = await import('../audio-theme.mjs').catch(() => ({}));
const bass = { bass: .8, mid: .1, treble: .05, level: .65, impact: .6 };
const treble = { bass: .06, mid: .12, treble: .8, level: .65, impact: .3 };
const silence = { bass: 0, mid: 0, treble: 0, level: 0, impact: 0 };
function make() {
  assert.equal(typeof createAudioTheme, 'function', 'audio-driven themes are not implemented');
  return createAudioTheme();
}
function play(theme, from, to, signal, fps = 60) {
  let result;
  for (let i = Math.round(from * fps); i <= Math.round(to * fps); i++) {
    result = theme.update(i / fps, typeof signal === 'function' ? signal(i / fps) : signal);
  }
  return { ...result };
}
const hueDistance = (a, b) => Math.abs(((a - b + 1.5) % 1) - .5);

test('bass and treble lead to distinct color families', () => {
  const warm = play(make(), 0, 8, bass);
  const cool = play(make(), 0, 8, treble);
  assert.ok(warm.mix > .8 && cool.mix > .8);
  assert.ok(hueDistance(warm.hue, cool.hue) > .2);
});

test('sustained audio varies its palette without abrupt frame changes', () => {
  const theme = make();
  let previous = { ...theme.update(0, bass) };
  let reference;
  let changed = false;
  for (let i = 1; i <= 40 * 60; i++) {
    const next = { ...theme.update(i / 60, bass) };
    assert.ok(hueDistance(previous.hue, next.hue) < .006, 'colors must crossfade');
    if (i === 8 * 60) reference = next.hue;
    if (i > 20 * 60 && hueDistance(reference, next.hue) > .08) changed = true;
    previous = next;
  }
  assert.ok(changed, 'one song must not stay on one fixed palette');
});

test('same-time redraws and silence do not advance colors', () => {
  const theme = make();
  const before = play(theme, 0, 8, bass);
  for (let i = 0; i < 100; i++) assert.deepEqual(theme.update(8, treble), before);
  assert.deepEqual(play(theme, 8, 28, silence), before);
});

test('theme changes wait for a beat after the hold, with a timeout for beatless music', () => {
  const beats = make(), beatless = make();
  const noBeat = { ...bass, impact: 0 };
  const heldA = play(beats, 0, 11, bass);
  const heldB = play(beatless, 0, 11, noBeat);
  assert.deepEqual(heldA, heldB, 'beats must not switch themes before the minimum hold');
  const onBeat = play(beats, 11, 15, bass);
  const waiting = play(beatless, 11, 15, noBeat);
  assert.ok(hueDistance(onBeat.hue, waiting.hue) > .03);
  const afterTimeout = play(beatless, 15, 22, noBeat);
  assert.ok(hueDistance(waiting.hue, afterTimeout.hue) > .06, 'beatless tracks still get color variations');
});

test('reduced motion returns neutral grading without changing live state', () => {
  const theme = make();
  const before = play(theme, 0, 8, bass);
  const calm = { ...theme.update(100, treble, true) };
  assert.equal(calm.mix, 0);
  assert.deepEqual(theme.update(999, bass, true), calm);
  assert.deepEqual(theme.update(8, bass), before);
});

test('color progression is consistent at 30 and 60 fps and clamps inactive gaps', () => {
  const a = play(make(), 0, 10, bass, 30);
  const bTheme = make();
  const b = play(bTheme, 0, 10, bass, 60);
  assert.ok(hueDistance(a.hue, b.hue) < .005);
  assert.ok(Math.abs(a.mix - b.mix) < .005);
  const later = bTheme.update(3600, treble);
  assert.ok(hueDistance(b.hue, later.hue) < .025);
  assert.ok([later.hue, later.saturation, later.mix].every(Number.isFinite));
});
