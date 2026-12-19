/* Chinese 101 Ink & Archival Silk WebGL Shader Engine (2026-12)
 * GPU-accelerated GLSL fluid shaders crafted from Chinese 101's exact palette:
 *   Archival Paper (#FCFBF8) · Cinnabar Seal (#B4301A) · Warm Ember (#F08B62)
 *   Obsidian Lacquer (#14110D) · Misty Jade (#3E8E68) · Warm Gold (#D9A441)
 * Modes:
 *   - paper-mist       : Flowing sunlit rice-paper & subtle cinnabar/jade ink wash (Hero Continuous Lesson)
 *   - obsidian-lacquer : Deep warm lacquer with smoldering cinnabar-gold aurora (Live Workspace & 4-Tone Studio)
 *   - silk-caustics    : Luminous warm parchment & amber light ribbons reacting to scroll + pointer (Feature Gallery)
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

    const vec3 PAPER      = vec3(0.988, 0.984, 0.973); // #FCFBF8
    const vec3 PARCHMENT  = vec3(0.957, 0.941, 0.910); // #F4F0E8
    const vec3 SEAL       = vec3(0.706, 0.188, 0.102); // #B4301A
    const vec3 EMBER      = vec3(0.941, 0.545, 0.384); // #F08B62
    const vec3 GOLD       = vec3(0.851, 0.643, 0.255); // #D9A441
    const vec3 JADE       = vec3(0.243, 0.557, 0.408); // #3E8E68
    const vec3 NIGHT      = vec3(0.078, 0.067, 0.051); // #14110D
    const vec3 LACQUER    = vec3(0.145, 0.122, 0.098); // #251F19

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
      float t = u_time * 0.18;

      // Mode 0: paper-mist (Warm archival silk wash for Full-Viewport Continuous Lesson Hero)
      if (u_mode == 0) {
        vec2 q = vec2(fbm(p * 1.5 + vec2(t * 0.45, -t * 0.25)), fbm(p * 1.8 + vec2(-t * 0.35, t * 0.4)));
        float w = fbm(p * 1.9 + q * 1.2 + m * 0.22);

        vec3 col = mix(PARCHMENT, PAPER, smoothstep(0.1, 0.9, uv.y + (w - 0.5) * 0.35));
        float sealBloom = exp(-length((uv - vec2(0.82, 0.78) - m * 0.08) * aspect) * 2.1);
        col = mix(col, mix(PAPER, EMBER, 0.24), sealBloom * (0.45 + 0.35 * w));

        float jadeMist = exp(-length((uv - vec2(0.16, 0.24) + m * 0.06) * aspect) * 2.2);
        col = mix(col, mix(PAPER, JADE, 0.15), jadeMist * (0.45 + 0.35 * w));

        float ribbon = exp(-pow((uv.y - 0.52 - (w - 0.5) * 0.32) * 5.0, 2.0));
        col = mix(col, mix(PAPER, GOLD, 0.20), ribbon * 0.35);

        gl_FragColor = vec4(col, 1.0);
        return;
      }

      // Mode 1: obsidian-lacquer (Deep lacquer with smoldering cinnabar-gold aurora)
      if (u_mode == 1) {
        vec2 q = vec2(fbm(p * 1.5 + vec2(t * 0.4, -t * 0.3)), fbm(p * 1.8 + vec2(-t * 0.35, t * 0.45)));
        float w = fbm(p * 2.0 + q * 1.3 + m * 0.24 + vec2(0.0, u_scroll * 0.4));

        vec3 col = mix(NIGHT, LACQUER, smoothstep(0.05, 0.95, uv.x * 0.45 + w * 0.55));
        float aurora = exp(-pow((uv.y - 0.48 - (w - 0.5) * 0.34) * 4.0, 2.0));
        col += SEAL * aurora * 0.34;
        col += EMBER * pow(aurora, 2.0) * 0.22;

        float goldGlow = exp(-length((uv - vec2(0.78, 0.74) - m * 0.1) * aspect) * 2.1);
        col += GOLD * goldGlow * 0.22;

        float jadeEdge = exp(-length((uv - vec2(0.18, 0.22)) * aspect) * 2.5);
        col += JADE * jadeEdge * 0.16;

        gl_FragColor = vec4(col, 1.0);
        return;
      }

      // Mode 2: silk-caustics (Warm rice-paper & amber silk ribbons reacting to scroll)
      vec2 q = vec2(fbm(p * 1.7 + vec2(t * 0.4, u_scroll * 0.35)), fbm(p * 2.0 - vec2(t * 0.3, -t * 0.25)));
      float w = fbm(p * 2.2 + q * 1.25 + m * 0.2);
      vec3 col = mix(PARCHMENT, PAPER, smoothstep(0.1, 0.95, w));
      float silk = exp(-pow((uv.y - 0.54 - (w - 0.5) * 0.4) * 4.6, 2.0));
      col = mix(col, mix(PAPER, EMBER, 0.28), silk * 0.42);
      float sunCorner = exp(-length((uv - vec2(0.88, 0.85)) * aspect) * 2.0);
      col = mix(col, mix(PAPER, GOLD, 0.26), sunCorner * 0.45);
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const MODE_MAP = {
    'paper-mist': 0,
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
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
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
