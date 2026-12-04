export const silence = { bass: 0, mid: 0, treble: 0, level: 0 };

export function analyze(spectrum, samples, sampleRate) {
  const hertzPerBin = sampleRate / (spectrum.length * 2);
  function band(low, high) {
    const first = Math.max(1, Math.ceil(low / hertzPerBin));
    const last = Math.min(spectrum.length, Math.ceil(high / hertzPerBin));
    let power = 0;
    for (let bin = first; bin < last; bin++) power += (spectrum[bin] / 255) ** 2;
    return last > first ? Math.sqrt(power / (last - first)) : 0;
  }

  let power = 0;
  for (const sample of samples) power += sample * sample;
  return {
    bass: band(35, 155),
    mid: band(155, 2400),
    treble: band(2400, 9500),
    level: Math.min(1, Math.sqrt(power / samples.length) * 1.75)
  };
}

export function demoSignal(time) {
  const beat = time * (108 / 60);
  const kick = Math.exp(-7 * (beat % 1));
  return {
    bass: 0.24 + kick * 0.62,
    mid: 0.29 + 0.13 * Math.sin(beat * Math.PI * 1.5) + kick * 0.1,
    treble: 0.19 + 0.24 * Math.exp(-5 * ((beat * 2 + 0.3) % 1)),
    level: 0.2 + kick * 0.56
  };
}

export async function openMicrophone(onEnded) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Microphone access requires HTTPS or localhost.');
  }
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
  });
  let context;
  try {
    context = new AudioContext();
    await context.resume();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.68;
    source.connect(analyser);
    const spectrum = new Uint8Array(analyser.frequencyBinCount);
    const samples = new Float32Array(analyser.fftSize);
    const tracks = stream.getTracks();
    for (const track of tracks) track.addEventListener('ended', onEnded, { once: true });

    return {
      read() {
        analyser.getByteFrequencyData(spectrum);
        analyser.getFloatTimeDomainData(samples);
        return analyze(spectrum, samples, context.sampleRate);
      },
      stop() {
        for (const track of tracks) {
          track.removeEventListener('ended', onEnded);
          track.stop();
        }
        source.disconnect();
        void context.close();
      }
    };
  } catch (error) {
    for (const track of stream.getTracks()) track.stop();
    if (context) void context.close();
    throw error;
  }
}
