/* Chinese 101 Sunlit Silk & Morning Sky WebGL Shader Engine (2026-12)
 * Light, cheerful, airy GPU fluid shaders built for effortless beginner clarity:
 *   Pure Sunlit Paper (#FFFEFB) · Warm Apricot (#FFE3C8) · Cheerful Coral (#F26A4B)
 *   Morning Sky (#D8ECFF) · Fresh Jade Mint (#D4F2E4) · Soft Honey Gold (#F9DE9B)
 * Modes:
 *   - paper-mist    : Sunlit ivory with joyful coral-apricot & mint breeze (60s Lesson Hero)
 *   - sunlit-sky    : Crisp morning sky-blue & soft peach-gold daylight glow (Live App & 4-Tone Studio)
 *   - silk-caustics : Warm sunlit cream & honey-coral ribbons reacting to scroll (3-Beat Story & CTA)
 * IntersectionObserver-gated (zero off-screen GPU work), DPR-clamped, reduced-motion safe.
 */
(() => {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  const VERT = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const FRAG = `
    precision highp float;
    varying vec2 v_uv;
    uniform float u_time;
    uniform vec2 u_res;
    uniform vec2 u_mouse;
    uniform float u_scroll;
    uniform int u_mode;

    const vec3 PAPER    = vec3(1.000, 0.996, 0.984); // #FFFEFB
    const vec3 CREAM    = vec3(0.992, 0.976, 0.949); // #FDF9F2
    const vec3 APRICOT  = vec3(1.000, 0.890, 0.784); // #FFE3C8
    const vec3 CORAL    = vec3(0.949, 0.416, 0.294); // #F26A4B
    const vec3 HONEY    = vec3(0.984, 0.878, 0.620); // #FBE09E
    const vec3 SKY      = vec3(0.847, 0.925, 1.000); // #D8ECFF
    const vec3 SKY_BASE = vec3(0.957, 0.978, 1.000); // #F4F9FF
    const vec3 MINT     = vec3(0.824, 0.949, 0.890); // #D2F2E3

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.52;
      mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = rot * p * 2.02 + vec2(1.7, 9.2);
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 uv = v_uv;
      vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
      vec2 p = (uv - 0.5) * aspect;
      vec2 m = (u_mouse - 0.5) * aspect;
      float t = u_time * 0.16;

      // Mode 0: paper-mist (Bright sunlit paper with cheerful peach & mint daylight wash)
      if (u_mode == 0) {
        vec2 q = vec2(fbm(p * 1.4 + vec2(t * 0.42, -t * 0.25)), fbm(p * 1.7 + vec2(-t * 0.32, t * 0.36)));
        float w = fbm(p * 1.8 + q * 1.15 + m * 0.18);

        vec3 col = mix(CREAM, PAPER, smoothstep(0.08, 0.92, uv.y + (w - 0.5) * 0.32));
        float peachBloom = exp(-length((uv - vec2(0.84, 0.80) - m * 0.07) * aspect) * 1.9);
        col = mix(col, APRICOT, peachBloom * (0.42 + 0.30 * w));

        float mintBloom = exp(-length((uv - vec2(0.14, 0.22) + m * 0.06) * aspect) * 2.0);
        col = mix(col, MINT, mintBloom * (0.38 + 0.25 * w));

        float ribbon = exp(-pow((uv.y - 0.52 - (w - 0.5) * 0.30) * 4.8, 2.0));
        col = mix(col, mix(PAPER, HONEY, 0.42), ribbon * 0.42);

        gl_FragColor = vec4(col, 1.0);
        return;
      }

      // Mode 1: sunlit-sky (Airy, crisp morning sky-pearl with soft apricot & mint sunshine)
      if (u_mode == 1) {
        vec2 q = vec2(fbm(p * 1.45 + vec2(t * 0.38, -t * 0.28)), fbm(p * 1.75 + vec2(-t * 0.32, t * 0.40)));
        float w = fbm(p * 1.9 + q * 1.2 + m * 0.2 + vec2(0.0, u_scroll * 0.32));

        vec3 col = mix(SKY_BASE, PAPER, smoothstep(0.12, 0.95, uv.y * 0.6 + w * 0.4));
        float skyWash = exp(-length((uv - vec2(0.18, 0.78) + m * 0.06) * aspect) * 1.75);
        col = mix(col, SKY, skyWash * (0.48 + 0.28 * w));

        float sunGlow = exp(-length((uv - vec2(0.84, 0.72) - m * 0.08) * aspect) * 1.85);
        col = mix(col, APRICOT, sunGlow * (0.50 + 0.28 * w));

        float mintWash = exp(-length((uv - vec2(0.55, 0.14)) * aspect) * 2.1);
        col = mix(col, MINT, mintWash * 0.38);

        gl_FragColor = vec4(col, 1.0);
        return;
      }

      // Mode 2: silk-caustics (Joyful warm sunlight & coral-honey silk ribbons)
      vec2 q = vec2(fbm(p * 1.6 + vec2(t * 0.36, u_scroll * 0.3)), fbm(p * 1.9 - vec2(t * 0.28, -t * 0.24)));
      float w = fbm(p * 2.0 + q * 1.2 + m * 0.18);
      vec3 col = mix(CREAM, PAPER, smoothstep(0.1, 0.94, w));
      float silk = exp(-pow((uv.y - 0.50 - (w - 0.5) * 0.36) * 4.2, 2.0));
      col = mix(col, mix(APRICOT, CORAL, 0.18), silk * 0.46);
      float sunCorner = exp(-length((uv - vec2(0.86, 0.84)) * aspect) * 1.9);
      col = mix(col, HONEY, sunCorner * 0.34);
      float skyCorner = exp(-length((uv - vec2(0.14, 0.20)) * aspect) * 2.0);
      col = mix(col, SKY, skyCorner * 0.32);
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const MODE_MAP = {
    'paper-mist': 0,
    'sunlit-sky': 1,
    'obsidian-lacquer': 1,
    'silk-caustics': 2,
  };

  const canvases = Array.from(document.querySelectorAll('canvas[data-ink-webgl]'));
  if (!canvases.length) return;

  let mouseX = 0.5;
  let mouseY = 0.5;
  let targetMX = 0.5;
  let targetMY = 0.5;
  window.addEventListener('pointermove', (e) => {
    targetMX = e.clientX / Math.max(1, window.innerWidth);
    targetMY = 1 - e.clientY / Math.max(1, window.innerHeight);
  }, { passive: true });

  const instances = [];

  canvases.forEach((canvas) => {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: false });
    if (!gl) return;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const modeName = canvas.dataset.inkWebgl || 'paper-mist';
    const inst = {
      canvas,
      gl,
      prog,
      mode: MODE_MAP[modeName] ?? 0,
      visible: false,
      uTime: gl.getUniformLocation(prog, 'u_time'),
      uRes: gl.getUniformLocation(prog, 'u_res'),
      uMouse: gl.getUniformLocation(prog, 'u_mouse'),
      uScroll: gl.getUniformLocation(prog, 'u_scroll'),
      uMode: gl.getUniformLocation(prog, 'u_mode'),
      resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
        const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          gl.viewport(0, 0, w, h);
        }
      },
    };
    inst.resize();
    instances.push(inst);
  });

  if (!instances.length) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const hit = instances.find((i) => i.canvas === entry.target);
      if (hit) hit.visible = entry.isIntersecting;
    });
  }, { rootMargin: '120px' });
  instances.forEach((i) => io.observe(i.canvas));

  window.addEventListener('resize', () => instances.forEach((i) => i.resize()), { passive: true });

  const start = performance.now();
  const render = (now) => {
    const t = (now - start) * 0.001;
    mouseX += (targetMX - mouseX) * 0.06;
    mouseY += (targetMY - mouseY) * 0.06;
    const scrollNorm = window.scrollY / Math.max(1, document.body.scrollHeight - window.innerHeight);

    for (const inst of instances) {
      if (!inst.visible) continue;
      inst.resize();
      const { gl } = inst;
      gl.uniform1f(inst.uTime, t);
      gl.uniform2f(inst.uRes, inst.canvas.width, inst.canvas.height);
      gl.uniform2f(inst.uMouse, mouseX, mouseY);
      gl.uniform1f(inst.uScroll, scrollNorm);
      gl.uniform1i(inst.uMode, inst.mode);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);
})();
