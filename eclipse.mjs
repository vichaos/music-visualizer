import * as THREE from 'three';

// Analytic ray intersections and a deliberately approximate far-side disk image:
// no full-screen raymarch, volumetric integration, or external texture assets.
export function createEclipse(texture, environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#02030a');
  const uniforms = {
    uTime: { value: 8 }, uBass: { value: .25 }, uMid: { value: .2 },
    uTreble: { value: .2 }, uImpact: { value: 0 },
    uEye: { value: new THREE.Vector3() },
    uRight: { value: new THREE.Vector3(1, 0, 0) },
    uUp: { value: new THREE.Vector3(0, 1, 0) },
    uForward: { value: new THREE.Vector3(0, 0, -1) },
    uAspect: { value: 16 / 9 }, uTanFov: { value: .55 }
  };
  const material = new THREE.ShaderMaterial({
    uniforms, depthWrite: false, depthTest: false, toneMapped: false,
    vertexShader: `
      varying vec2 vScreen;
      void main() {
        vScreen = position.xy;
        gl_Position = vec4(position.xy, 0., 1.);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec2 vScreen;
      uniform float uTime, uBass, uMid, uTreble, uImpact, uAspect, uTanFov;
      uniform vec3 uEye, uRight, uUp, uForward;
      const float PI = 3.14159265;
      const float TAU = 6.2831853;
      const float HORIZON = 3.65;

      float hash(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * .1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      float noise(vec2 p) {
        vec2 cell = floor(p), f = fract(p);
        f = f * f * (3. - 2. * f);
        return mix(mix(hash(cell), hash(cell + vec2(1.,0.)), f.x),
          mix(hash(cell + vec2(0.,1.)), hash(cell + 1.), f.x), f.y);
      }
      float cloud(vec2 p) {
        return noise(p) * .54 + noise(p * 2.07 + 9.3) * .28
          + noise(p * 4.31 + 17.7) * .13 + noise(p * 8.7) * .05;
      }
      vec2 skyCoordinates(vec3 direction) {
        return vec2(atan(direction.z, direction.x) / TAU,
          asin(clamp(direction.y,-1.,1.)) / PI);
      }
      vec3 stars(vec2 uv, float density, float seed) {
        vec2 grid = uv * density;
        vec2 cell = floor(grid);
        float h = hash(cell + seed);
        vec2 center = vec2(hash(cell + 2.7 + seed), hash(cell + 17.3 + seed));
        vec2 q = fract(grid) - (.18 + center * .64);
        float radius = .014 + h * .016;
        float aa = max(fwidth(grid.x), fwidth(grid.y)) * .7;
        float point = 1. - smoothstep(radius, radius + aa, length(q));
        float glow = exp(-dot(q,q) * 450.) * .13;
        float enabled = step(.963, h);
        float flicker = .75 + .25 * sin(uTime * (.3 + h) + h * 167.);
        vec3 tint = mix(vec3(.55,.72,1.), vec3(1.,.73,.46), center.x);
        return tint * (point + glow) * enabled * (1.2 + h * 2.)
          * (flicker + uTreble * .35);
      }
      vec3 sky(vec3 ray) {
        vec2 uv = skyCoordinates(ray);
        vec2 p = uv * vec2(10., 8.) + vec2(1.2, .4);
        float structure = cloud(p);
        float ridge = 1. - abs(cloud(p * 1.9 + structure * 2.) * 2. - 1.);
        float band = exp(-pow((uv.y + .06 - uv.x * .28
          + (structure - .5) * .22) * 4.2, 2.));
        float density = pow(max(0., structure - .24) * 1.4, 2.) * band;
        vec3 color = vec3(.0015,.0025,.008);
        vec3 gas = mix(vec3(.11,.025,.25), vec3(.015,.19,.29),
          smoothstep(.28,.75,noise(p * .7 + 10.)));
        color += gas * density * (.3 + ridge * ridge * 1.1);
        color += vec3(.08,.015,.13) * pow(ridge, 12.) * band * .25;
        color += stars(uv, 230., 2.1) + stars(uv + .17, 480., 29.7) * .58;
        return color;
      }

      vec3 diskLight(float radius, float angle) {
        float radial = clamp((radius - 4.) / 10.5, 0., 1.);
        float flow = angle + uTime * (1.4 / pow(max(radius * .2,.1),1.5));
        // Periodic angular coordinates avoid a seam across the disk. Broad gas
        // clumps break up the fine shearing rings instead of drawing solid hoops.
        vec2 orbit = vec2(cos(flow), sin(flow));
        float turbulence = noise(orbit * radius * 1.7 + vec2(radius * 1.3, uTime * .16));
        float clumps = noise(orbit * 3. + vec2(radius * .65, radius * .21));
        float rings = .5 + .5 * sin(radius * 21. + turbulence * (3. + uBass * 4.)
          + sin(flow * 5. + radius) * 1.3);
        float threads = pow(.5 + .5 * sin(radius * 54. + flow * 8.
          + turbulence * 7.), 5.);
        float inner = exp(-(radius - 4.) * .26);
        vec3 hot = mix(vec3(1.6,.22,.035), vec3(3.7,2.5,1.25), pow(1. - radial,.8));
        hot = mix(hot, vec3(4.7,4.,2.9), exp(-pow((radius - 4.7) / .65,2.)) * .65);
        float edge = smoothstep(4.,4.35,radius) * (1. - smoothstep(12.,14.5,radius));
        return hot * edge * (.12 + inner * .38) * (.32 + rings * .26 + threads * .18)
          * (.35 + clumps * 1.3 + turbulence * .35)
          * (1. + uImpact * .35);
      }

      vec3 supernova(vec3 ray) {
        vec3 center = vec3(10.8, 4.8, -9.);
        vec3 toStar = center - uEye;
        float along = dot(toStar, ray);
        if (along <= 0.) return vec3(0.);
        vec3 offset = ray * along - toStar;
        float b = length(offset);
        float phase = fract((uTime + 5.) / 48.);
        float expansion = max(0., phase - .17);
        float shellRadius = .55 + expansion * 9.;
        float visibility = smoothstep(.16,.24,phase) * (1. - smoothstep(.73,.98,phase));
        float burst = exp(-pow((phase - .205) / .047, 2.));
        float core = exp(-b * b * 35.) * (5. + burst * 10.);
        float aura = .18 / (1. + b * b * 7.) * (1. + burst * 2.);
        vec3 color = vec3(1., .72, .43) * (core + aura);
        float sx = dot(offset, uRight), sy = dot(offset, uUp);
        color += vec3(.4,.65,1.) * exp(-abs(sy) * 65. - abs(sx) * 1.5)
          * (.14 + burst * .8);
        float theta = atan(sy, sx);
        float jets = pow(max(0., sin(theta * 37. + sin(theta * 11.) * 2.)), 26.);
        float ejecta = exp(-pow((b - shellRadius * 1.17) / (shellRadius * .37 + .05), 2.));
        color += mix(vec3(.7,.15,1.),vec3(1.6,.45,.1),.5+.5*sin(theta*9.))
          * jets * ejecta * visibility * (.35 + uImpact * .5);
        if (visibility > .001 && b < shellRadius + .65) {
          float surfaceDepth = sqrt(max(.02, shellRadius * shellRadius - b * b));
          vec3 normal = normalize(offset - ray * surfaceDepth);
          vec2 uv = vec2(atan(normal.z, normal.x), asin(clamp(normal.y,-1.,1.)));
          float n = noise(uv * 5.3 + expansion * 2.);
          float fine = noise(uv * 16. + n * 3.);
          float filaments = pow(1. - abs(fine * 2. - 1.), 12.);
          float edge = exp(-pow((b - shellRadius * (.77 + n * .2)) / (shellRadius * .21 + .04),2.));
          float interior = (1. - smoothstep(shellRadius * .55, shellRadius, b)) * .22;
          float gas = (edge * (.12 + filaments * 1.2 + fine * .3) + interior * filaments)
            * visibility * (.75 + uMid * .65 + uBass * .2);
          vec3 gasTint = mix(vec3(.6,.025,.35), vec3(.035,.7,1.35), n);
          color += gasTint * gas;
          float shockRadius = shellRadius + .18 + sin(theta * 7. + n * 4.) * (.05 + expansion * .26);
          float width = max(fwidth(b), .027 + expansion * .055);
          float shock = exp(-pow((b - shockRadius) / width,2.));
          color += vec3(.21,.7,1.3) * shock * visibility * (.2 + fine * .4 + uImpact * .6);
        }
        return color;
      }

      void main() {
        vec3 ray = normalize(uForward + uRight * vScreen.x * uAspect * uTanFov
          + uUp * vScreen.y * uTanFov);
        float nearCenter = -dot(uEye, ray);
        vec3 closest = uEye + ray * nearCenter;
        float b = length(closest);
        vec2 q = vec2(dot(closest,uRight), dot(closest,uUp));
        float lens = HORIZON * HORIZON / max(b * b, 1.);
        vec3 bent = normalize(ray - closest * lens * .045);
        vec3 color = sky(bent) + supernova(bent);
        float shadowEdge = max(fwidth(b), .008);
        float shadow = 1. - smoothstep(HORIZON - shadowEdge, HORIZON + shadowEdge,b);
        if (nearCenter > 0.) color *= 1. - shadow;

        // Secondary image of the rear disk wraps above and below the shadow.
        // This is image-space lensing, not a general-relativity solver.
        float arcWidth = .23 + .9 * pow(abs(q.y) / max(b,.01), .7);
        float arcRadius = (b - HORIZON - .045) / arcWidth;
        if (nearCenter > 0. && arcRadius > 0. && arcRadius < 1.) {
          float rear = smoothstep(-.25,.45,q.y / max(b,.01));
          float arcAngle = atan(q.y,q.x);
          vec3 arc = diskLight(4.1 + arcRadius * 9.7, arcAngle * 2.);
          color += arc * (.21 + rear * .9) * smoothstep(0.,.12,arcRadius)
            * (1. - smoothstep(.78,1.,arcRadius));
        }
        float photonWidth = max(fwidth(b) * .8, .017);
        float photon = exp(-pow((b - HORIZON - .018) / photonWidth,2.));
        color += vec3(2.9,1.7,.65) * photon * (.65 + .35 * q.x / max(b,.01));

        // Direct disk rays are occluded by the hole except when they cross the
        // near-side disk first; this produces the foreground band over its base.
        if (ray.y < -.0001) {
          float distance = -uEye.y / ray.y;
          vec3 diskPoint = uEye + ray * distance;
          float radius = length(diskPoint.xz);
          float nearShadow = nearCenter - sqrt(max(0.,HORIZON * HORIZON - b * b));
          bool hidden = b < HORIZON && distance > nearShadow;
          if (distance > 0. && radius > 4. && radius < 14.5 && !hidden) {
            float angle = atan(diskPoint.z,diskPoint.x);
            vec3 tangent = vec3(-diskPoint.z,0.,diskPoint.x) / radius;
            float doppler = 1. + dot(tangent,normalize(uEye-diskPoint)) * .48;
            float opacity = smoothstep(4.,4.2,radius) * (1. - smoothstep(12.8,14.5,radius));
            vec3 disk = diskLight(radius,angle) * doppler;
            color = mix(color, disk, opacity);
          }
        }
        float halo = exp(-max(0.,b-HORIZON) * .6) * (1. - shadow);
        color += vec3(.06,.018,.005) * halo;
        float vignette = 1. - .22 * smoothstep(.5,1.8,length(vScreen));
        gl_FragColor = vec4(max(vec3(0.),color) * vignette,1.);
      }
    `
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  screen.frustumCulled = false;
  scene.add(screen);
  return {
    scene,
    update(time, signal, camera, calm = false) {
      const t = calm ? 8 : time;
      const bass = calm ? .25 : signal.bass;
      const impact = calm ? 0 : signal.impact;
      uniforms.uTime.value = t;
      uniforms.uBass.value = bass;
      uniforms.uMid.value = calm ? .2 : signal.mid;
      uniforms.uTreble.value = calm ? .2 : signal.treble;
      uniforms.uImpact.value = impact;
      const orbit = Math.sin(t * .055) * .32;
      const distance = 18 + Math.sin(t * .12 - 1.4) * 3.4;
      camera.position.set(Math.sin(orbit) * distance,
        1.5 + Math.sin(t * .09) * .8, Math.cos(orbit) * distance);
      camera.lookAt(1.3, .4, -1.5);
      camera.rotateZ(Math.sin(t * .065) * .075);
      camera.fov = 60 + bass * .7 + impact * .5;
      uniforms.uEye.value.copy(camera.position);
      uniforms.uRight.value.set(1, 0, 0).applyQuaternion(camera.quaternion);
      uniforms.uUp.value.set(0, 1, 0).applyQuaternion(camera.quaternion);
      uniforms.uForward.value.set(0, 0, -1).applyQuaternion(camera.quaternion);
      uniforms.uAspect.value = camera.aspect;
      uniforms.uTanFov.value = Math.tan(camera.fov * Math.PI / 360);
    }
  };
}
