import { Vector2 } from 'three';

export const SunRaysShader = {
  uniforms: {
    tDiffuse: { value: null }, lightPosition: { value: new Vector2(.5, .8) },
    strength: { value: .22 }, aspect: { value: 1 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 lightPosition;
    uniform float strength, aspect;
    varying vec2 vUv;
    void main() {
      vec4 source = texture2D(tDiffuse, vUv);
      vec2 direction = lightPosition - vUv;
      vec3 shafts = vec3(0.);
      float attenuation = 1.;
      float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
      for (int i = 0; i < 64; i++) {
        float fraction = (float(i) + jitter) / 64.;
        vec2 sampleUv = vUv + direction * fraction;
        float radius = length((sampleUv - lightPosition) * vec2(aspect, 1.));
        float emitterMask = exp(-radius * radius * 95.);
        vec3 sampleColor = texture2D(tDiffuse, clamp(sampleUv, .001, .999)).rgb;
        shafts += min(max(sampleColor - vec3(1.), vec3(0.)), vec3(5.)) * emitterMask * attenuation;
        attenuation *= .985;
      }
      gl_FragColor = vec4(source.rgb + shafts * strength / 64., source.a);
    }
  `
};
