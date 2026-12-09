// Themes follow slowly averaged spectral balance, not a genre/BPM classifier.
const families = {
  warm: [.07, .97, .87],
  cool: [.55, .68, .46],
  melodic: [.81, .47, .92],
  quiet: [.67, .76, .57],
  balanced: [.48, .9, .12]
};
const neutral = Object.freeze({ hue: 0, saturation: 1, mix: 0 });
const bands = ['bass', 'mid', 'treble', 'level'];
const wrap = value => ((value % 1) + 1) % 1;

export function createAudioTheme() {
  const output = { ...neutral };
  const average = { bass: 0, mid: 0, treble: 0, level: 0 };
  const visits = { warm: 0, cool: 0, melodic: 0, quiet: 0, balanced: 0 };
  let previousTime;
  let age = 0;
  let selected = false;
  let targetHue = 0;
  let targetSaturation = 1;

  return {
    update(time, signal, calm = false) {
      // Frozen snapshots must not change the live clock or palette history.
      if (calm) return neutral;
      if (previousTime === undefined) previousTime = time;
      const delta = Math.max(0, Math.min(.1, time - previousTime));
      previousTime = time;
      if (delta === 0) return output;
      const smoothing = 1 - Math.exp(-delta / 1.8);
      for (const band of bands) {
        average[band] += (signal[band] - average[band]) * smoothing;
      }
      // Don't cycle through unrelated colors when the microphone is silent.
      if (Math.max(signal.level, signal.bass, signal.mid, signal.treble) < .025) return output;
      age += delta;
      if ((!selected && age >= .8) || (selected && age >= 12 && (signal.impact > .18 || age >= 16))) {
        const bass = average.bass;
        const mid = average.mid * .95;
        const treble = average.treble * 1.5;
        const sum = Math.max(.001, bass + mid + treble);
        const family = Math.max(average.level, bass, mid, treble) < .14 ? 'quiet'
          : bass / sum > .44 ? 'warm'
          : treble / sum > .44 ? 'cool'
          : mid / sum > .44 ? 'melodic' : 'balanced';
        const variants = families[family];
        targetHue = variants[visits[family]++ % variants.length];
        targetSaturation = family === 'quiet' ? .92 : 1.05 + Math.min(.16, average.level * .2);
        selected = true;
        age = 0;
      }
      if (selected) {
        const blend = 1 - Math.exp(-delta / 2.8);
        const turn = wrap(targetHue - output.hue + .5) - .5;
        output.hue = wrap(output.hue + turn * blend);
        output.saturation += (targetSaturation - output.saturation) * blend;
        output.mix += (1 - output.mix) * blend;
      }
      return output;
    }
  };
}
