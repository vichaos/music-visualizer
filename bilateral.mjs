// Fold only the requested world's image, before bloom, for an exact bilateral
// composition. Other worlds bypass this pass entirely.
export const BilateralShader = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    void main() {
      gl_FragColor = texture2D(tDiffuse, vec2(.5 + abs(vUv.x - .5), vUv.y));
    }
  `
};
