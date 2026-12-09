// Grade the composed HDR image so all worlds (including custom shaders, fog and
// glow) share the theme. HSV preserves neutral highlights, black and HDR peaks.
export const ColorThemeShader = {
  uniforms: {
    tDiffuse: { value: null }, hue: { value: 0 },
    saturation: { value: 1 }, amount: { value: 0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float hue, saturation, amount;
    varying vec2 vUv;
    vec3 toHSV(vec3 c) {
      vec4 k = vec4(0., -1./3., 2./3., -1.);
      vec4 p = mix(vec4(c.bg, k.wz), vec4(c.gb, k.xy), step(c.b, c.g));
      vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
      float d = q.x - min(q.w, q.y);
      return vec3(abs(q.z + (q.w - q.y) / (6. * d + 1.e-8)), d / (q.x + 1.e-8), q.x);
    }
    vec3 toRGB(vec3 c) {
      vec3 p = abs(fract(c.xxx + vec3(0., 2./3., 1./3.)) * 6. - 3.);
      return c.z * mix(vec3(1.), clamp(p - 1., 0., 1.), c.y);
    }
    void main() {
      vec4 original = texture2D(tDiffuse, vUv);
      vec3 hsv = toHSV(max(original.rgb, vec3(0.)));
      hsv.x = fract(hsv.x + hue);
      hsv.y = clamp(hsv.y * saturation, 0., 1.);
      gl_FragColor = vec4(mix(original.rgb, toRGB(hsv), amount), original.a);
    }
  `
};
