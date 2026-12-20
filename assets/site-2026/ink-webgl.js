/* Chinese 101 Sunlit Silk & Morning Sky WebGL Shader Engine (2026-12)
 * Bulletproof light-first GPU fluid shaders:
 *   - alpha: true + CSS opacity: 0 until first verified gl.drawArrays frame (NEVER renders black!)
 *   - Removes .is-ready on webglcontextlost so CSS sunlit mesh fallback stays seamlessly visible
 *   - IntersectionObserver-gated (zero off-screen GPU work), DPR-clamped, reduced-motion safe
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
    precision mediump float;
    varying vec2 v_uv;
    uniform float u_time;
    uniform vec2 u_res;
    uniform vec2 u_mouse;
    uniform float u_scroll;
    uniform int u_mode;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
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
      vec3 PAPER    = vec3(1.000, 0.996, 0.984);
      vec3 CREAM    = vec3(0.992, 0.976, 0.949);
      vec3 APRICOT  = vec3(1.000, 0.894, 0.796);
      vec3 CORAL    = vec3(0.949, 0.440, 0.310);
      vec3 HONEY    = vec3(0.988, 0.898, 0.660);
      vec3 SKY      = vec3(0.855, 0.933, 1.000);
      vec3 SKY_BASE = vec3(0.960, 0.980, 1.000);
      vec3 MINT     = vec3(0.835, 0.955, 0.898);

      vec2 uv = v_uv;
      vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
      vec2 p = (uv - 0.5) * aspect;
      vec2 m = (u_mouse - 0.5) * aspect;
      float t = u_time * 0.16;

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

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function mount(canvas) {
    const mode = MODE_MAP[canvas.dataset.inkWebgl || 'paper-mist'] ?? 0;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
    if (!gl) return;

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, 'a_pos');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');
    const uScroll = gl.getUniformLocation(prog, 'u_scroll');
    const uMode = gl.getUniformLocation(prog, 'u_mode');

    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = false;
    let lost = false;
    let painted = false;
    let mx = 0.5;
    let my = 0.5;
    let tmx = 0.5;
    let tmy = 0.5;
    const start = performance.now();

    const ac = new AbortController();
    const { signal } = ac;

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      lost = true;
      canvas.classList.remove('is-ready');
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { signal });

    const host = canvas.parentElement;
    if (host) {
      host.addEventListener('pointermove', (e) => {
        const r = host.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          tmx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
          tmy = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height));
        }
      }, { passive: true, signal });
    }

    function draw(now) {
      if (lost) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const nw = Math.max(2, Math.floor(rect.width * dpr * 0.72));
      const nh = Math.max(2, Math.floor(rect.height * dpr * 0.72));
      if (nw !== w || nh !== h) {
        w = nw;
        h = nh;
        canvas.width = w;
        canvas.height = h;
      }

      mx += (tmx - mx) * 0.06;
      my += (tmy - my) * 0.06;
      const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const scrollProg = Math.min(1, Math.max(0, window.scrollY / maxS));

      gl.viewport(0, 0, w, h);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(uTime, (now - start) * 0.001);
      gl.uniform2f(uRes, w, h);
      gl.uniform2f(uMouse, mx, my);
      gl.uniform1f(uScroll, scrollProg);
      gl.uniform1i(uMode, mode);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!painted) {
        painted = true;
        if (gl.getError() === gl.NO_ERROR) canvas.classList.add('is-ready');
      }
      if (visible) {
        raf = requestAnimationFrame(draw);
      } else {
        raf = 0;
      }
    }

    const io = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible && !raf && !lost) raf = requestAnimationFrame(draw);
      else if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { rootMargin: '140px 0px' });
    io.observe(canvas);
    requestAnimationFrame(draw);

    return () => {
      lost = true;
      io.disconnect();
      ac.abort();
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    };
  }

  let teardownAll = null;

  function mountAll() {
    if (teardownAll) { teardownAll(); teardownAll = null; }
    const canvases = Array.from(document.querySelectorAll('canvas[data-ink-webgl]'));
    if (!canvases.length) return;
    const cleanups = [];
    canvases.forEach((c) => {
      const stop = mount(c);
      if (stop) cleanups.push(stop);
    });
    teardownAll = () => { cleanups.forEach((fn) => fn()); };
  }

  window.__c101MountWebGL = mountAll;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll);
  else mountAll();
})();
