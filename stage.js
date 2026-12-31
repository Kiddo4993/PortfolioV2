// The painting stage: one full-screen WebGL quad that draws the current
// painting (cover-fit, pushed in toward a focal point), and, between chapters,
// dissolves it: an orb of light opens, the painting burns down to white
// line-work and sparks, a field of stars, then the next painting draws itself
// back in from its own lines.

const VERT = `
attribute vec2 p;
varying vec2 vUv;
void main() { vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5); gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uA, uB;
uniform vec2 uRes, uSizeA, uSizeB;
uniform vec3 uCamA, uCamB;      // zoom, focus x, focus y
uniform vec2 uPan;              // pointer parallax, in screen fractions
uniform float uDimA, uDimB, uT, uFade, uTime, uHasB;
uniform vec2 uOrb;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }

// where this screen pixel lands in the painting
vec2 cover(vec2 uv, vec2 img, vec3 cam) {
  float sr = uRes.x / uRes.y, ir = img.x / img.y;
  vec2 vis = (sr > ir ? vec2(1.0, ir / sr) : vec2(sr / ir, 1.0)) / cam.x;
  vec2 c = mix(vec2(0.5), cam.yz, clamp((cam.x - 1.0) * 1.6, 0.0, 1.0)) + uPan * vis;
  c = clamp(c, vis * 0.5, 1.0 - vis * 0.5);
  return c + (uv - 0.5) * vis;
}
float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
// Catmull-Rom through nine bilinear taps. The paintings are magnified two to four times on a
// retina screen; plain bilinear smears them, this keeps the brushwork's edges.
vec3 tex(sampler2D t, vec2 uv, vec2 size) {
  vec2 sp = uv * size, tc = floor(sp - 0.5) + 0.5, f = sp - tc;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2;
  vec2 t0 = (tc - 1.0) / size, t3 = (tc + 2.0) / size, tm = (tc + w2 / w12) / size;
  vec3 c = (texture2D(t, vec2(t0.x, t0.y)).rgb * w0.x + texture2D(t, vec2(tm.x, t0.y)).rgb * w12.x + texture2D(t, vec2(t3.x, t0.y)).rgb * w3.x) * w0.y
         + (texture2D(t, vec2(t0.x, tm.y)).rgb * w0.x + texture2D(t, vec2(tm.x, tm.y)).rgb * w12.x + texture2D(t, vec2(t3.x, tm.y)).rgb * w3.x) * w12.y
         + (texture2D(t, vec2(t0.x, t3.y)).rgb * w0.x + texture2D(t, vec2(tm.x, t3.y)).rgb * w12.x + texture2D(t, vec2(t3.x, t3.y)).rgb * w3.x) * w3.y;
  return clamp(c, 0.0, 1.0);
}
// white line-work, like the painting redrawn in chalk
float etch(sampler2D t, vec2 uv, vec2 px) {
  float tl = lum(texture2D(t, uv + px * vec2(-1, -1)).rgb), tc = lum(texture2D(t, uv + px * vec2(0, -1)).rgb), tr = lum(texture2D(t, uv + px * vec2(1, -1)).rgb);
  float ml = lum(texture2D(t, uv + px * vec2(-1, 0)).rgb), mr = lum(texture2D(t, uv + px * vec2(1, 0)).rgb);
  float bl = lum(texture2D(t, uv + px * vec2(-1, 1)).rgb), bc = lum(texture2D(t, uv + px * vec2(0, 1)).rgb), br = lum(texture2D(t, uv + px * vec2(1, 1)).rgb);
  float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br, gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
  return smoothstep(0.1, 0.45, length(vec2(gx, gy)));
}
vec3 shade(vec3 c, vec2 uv, float dim) {
  c *= 1.0 - dim;
  c *= 1.0 - 0.55 * smoothstep(0.35, 1.0, uv.y);   // under the chapter word
  c *= 1.0 - 0.42 * (1.0 - smoothstep(0.0, 0.55, uv.x));
  return c;
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  float t = uT;

  // the painting being left pushes on into the light
  vec3 camA = uCamA; camA.x *= 1.0 + 0.35 * t * t; camA.yz = mix(camA.yz, uOrb, 0.5 * t);
  vec2 ua = cover(uv, uSizeA, camA);
  vec3 a = tex(uA, ua, uSizeA);
  vec3 col = shade(a, uv, uDimA);

  if (uHasB > 0.5 && t > 0.0) {
    vec2 ub = cover(uv, uSizeB, uCamB);
    vec3 b = shade(tex(uB, ub, uSizeB), uv, uDimB);
    float eA = etch(uA, ua, 1.2 / uRes / camA.x);
    float eB = etch(uB, ub, 1.2 / uRes / uCamB.x);

    vec2 q = (uv - uOrb) * vec2(aspect, 1.0);
    float d = length(q);
    float n = fbm(uv * vec2(aspect, 1.0) * 3.2 + uTime * 0.02);
    float field = d * 0.75 + n * 0.45;                 // the burn spreads out from the orb

    // night with stars
    float star = step(0.9965, hash(floor(gl_FragCoord.xy / 1.5))) * (0.5 + 0.5 * sin(uTime * 3.0 + hash(floor(gl_FragCoord.xy)) * 40.0));
    vec3 night = vec3(0.02, 0.022, 0.035) + star * vec3(0.9, 0.92, 1.0);

    // A: colour -> line-work -> gone
    float toLines = smoothstep(0.05, 0.4, t);
    vec3 cA = mix(col, vec3(eA) * 0.82 + col * 0.12, toLines);
    float burnA = smoothstep(0.15, 0.62, t) * 1.5;
    float keepA = smoothstep(burnA - 0.04, burnA + 0.04, field);
    // B: line-work -> colour, growing back in from the orb
    float growB = smoothstep(0.42, 0.95, t) * 1.5;
    float showB = 1.0 - smoothstep(growB - 0.06, growB + 0.06, field);
    vec3 cB = mix(vec3(eB) * 0.82 + b * 0.1, b, smoothstep(0.72, 1.0, t));

    col = mix(night, cB, showB);
    col = mix(col, cA, keepA);
    // sparks along both edges
    float sparkle = step(0.6, hash(floor(gl_FragCoord.xy / 2.0) + floor(uTime * 12.0)));
    float edge = (1.0 - smoothstep(0.0, 0.05, abs(field - burnA))) * step(0.01, burnA) * (1.0 - step(1.49, burnA))
               + (1.0 - smoothstep(0.0, 0.05, abs(field - growB))) * step(0.01, growB) * (1.0 - step(1.49, growB)) * 0.7;
    col += vec3(1.0, 0.93, 0.8) * edge * (0.35 + sparkle * 0.9);
    // the orb
    float orb = sin(3.14159 * smoothstep(0.0, 0.7, t));
    float r = mix(0.012, 0.15, smoothstep(0.0, 0.55, t));
    col += vec3(1.0, 0.97, 0.9) * orb * (exp(-d * d / (r * r)) * 1.6 + exp(-d * d / (r * r * 9.0)) * 0.35);
  }

  col *= uFade;
  gl_FragColor = vec4(col, 1.0);
}`;

export function createStage(canvas) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  for (const n of ["uA", "uB", "uRes", "uSizeA", "uSizeB", "uCamA", "uCamB", "uPan", "uDimA", "uDimB", "uT", "uFade", "uTime", "uHasB", "uOrb"]) U[n] = gl.getUniformLocation(prog, n);
  gl.uniform1i(U.uA, 0);
  gl.uniform1i(U.uB, 1);

  // one texture per image, uploaded once (morph frames are re-uploaded into a shared one)
  const cache = new Map();
  function texture(img, key = img) {
    let t = cache.get(key);
    if (t && t.img === img) return t;
    if (!t) {
      t = { tex: gl.createTexture(), img: null };
      cache.set(key, t);
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    t.img = img;
    return t;
  }

  const ready = (img) => img && img.complete && img.naturalWidth > 0;

  return {
    resize(w, h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); },
    // a, b: { img, key, zoom, fx, fy, dim }; t: 0..1 transition from a to b
    draw({ a, b, t = 0, orb = [0.5, 0.45], fade = 1, pan = [0, 0], time = 0 }) {
      if (!a || !ready(a.img)) { gl.clearColor(0.05, 0.055, 0.067, 1); gl.clear(gl.COLOR_BUFFER_BIT); return false; }
      const hasB = b && ready(b.img) && t > 0;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture(a.img, a.key).tex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texture(hasB ? b.img : a.img, hasB ? b.key : a.key).tex);
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform2f(U.uSizeA, a.img.naturalWidth, a.img.naturalHeight);
      gl.uniform3f(U.uCamA, a.zoom, a.fx, a.fy);
      gl.uniform1f(U.uDimA, a.dim);
      if (hasB) {
        gl.uniform2f(U.uSizeB, b.img.naturalWidth, b.img.naturalHeight);
        gl.uniform3f(U.uCamB, b.zoom, b.fx, b.fy);
        gl.uniform1f(U.uDimB, b.dim);
      } else {
        gl.uniform2f(U.uSizeB, a.img.naturalWidth, a.img.naturalHeight);
        gl.uniform3f(U.uCamB, a.zoom, a.fx, a.fy);
        gl.uniform1f(U.uDimB, a.dim);
      }
      gl.uniform1f(U.uHasB, hasB ? 1 : 0);
      gl.uniform1f(U.uT, hasB ? t : 0);
      gl.uniform2f(U.uOrb, orb[0], orb[1]);
      gl.uniform2f(U.uPan, pan[0], pan[1]);
      gl.uniform1f(U.uFade, fade);
      gl.uniform1f(U.uTime, time);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return true;
    },
  };
}
