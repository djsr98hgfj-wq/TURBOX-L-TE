/* TURBOX LİTE engine: a small WebGL renderer for a world made of boxes.
   Level geometry is baked into vertex buffers once; things that move (avatars, platforms, coins,
   particles) are written into one dynamic buffer every frame. Light: sky/ground ambient plus a sun
   with a packed-depth shadow map, dark box edges for the toy look, fog into a gradient sky. */
(function () {
  'use strict';
  const TB = window.TB;

  // ---------------------------------------------------------------- math: column-major mat4
  const M = (TB.M = {
    persp(o, fovy, asp, n, f) {
      const t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f);
      o.fill(0); o[0] = t / asp; o[5] = t; o[10] = (f + n) * nf; o[11] = -1; o[14] = 2 * f * n * nf;
      return o;
    },
    ortho(o, l, r, b, t, n, f) {
      o.fill(0); o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n);
      o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1;
      return o;
    },
    lookAt(o, ex, ey, ez, tx, ty, tz) {
      let zx = ex - tx, zy = ey - ty, zz = ez - tz;
      let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
      let xx = zz, xy = 0, xz = -zx;
      l = Math.hypot(xx, xz);
      if (l < 1e-5) { xx = 1; xz = 0; l = 1; }
      xx /= l; xz /= l;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0;
      o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0;
      o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
      o[12] = -(xx * ex + xy * ey + xz * ez); o[13] = -(yx * ex + yy * ey + yz * ez); o[14] = -(zx * ex + zy * ey + zz * ez); o[15] = 1;
      return o;
    },
    mul(o, a, b) {
      const t = M._t;
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
        t[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
      o.set(t);
      return o;
    },
    inv(o, m) {
      const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3], a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
      const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11], a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
      const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11;
      const b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12, b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30;
      const b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
      let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
      if (!det) return o;
      det = 1 / det;
      o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
      o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
      o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
      o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
      o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
      o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
      o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
      o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
      return o;
    },
    _t: new Float32Array(16),
  });

  // ---------------------------------------------------------------- 3x4 transforms [ax ay az bx by bz cx cy cz tx ty tz]
  // a, b, c are where the local x, y, z axes end up; t is the translation. Yaw a turns local -z (forward) to (-sin a, 0, -cos a).
  const T = (TB.T = {
    id: (x, y, z) => [1, 0, 0, 0, 1, 0, 0, 0, 1, x || 0, y || 0, z || 0],
    yaw(a, x, y, z) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c, x || 0, y || 0, z || 0]; },
    rx(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0]; },
    rz(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1, 0, 0, 0]; },
    tr: (x, y, z) => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z],
    mul(A, B) {
      const o = new Array(12);
      for (let i = 0; i < 4; i++) {
        const x = B[i * 3], y = B[i * 3 + 1], z = B[i * 3 + 2];
        o[i * 3] = A[0] * x + A[3] * y + A[6] * z;
        o[i * 3 + 1] = A[1] * x + A[4] * y + A[7] * z;
        o[i * 3 + 2] = A[2] * x + A[5] * y + A[8] * z;
      }
      o[9] += A[9]; o[10] += A[10]; o[11] += A[11];
      return o;
    },
    // A * translate(x,y,z): move along A's own axes
    at(A, x, y, z) {
      return [A[0], A[1], A[2], A[3], A[4], A[5], A[6], A[7], A[8],
        A[0] * x + A[3] * y + A[6] * z + A[9], A[1] * x + A[4] * y + A[7] * z + A[10], A[2] * x + A[5] * y + A[8] * z + A[11]];
    },
    pt(A, x, y, z) {
      return [A[0] * x + A[3] * y + A[6] * z + A[9], A[1] * x + A[4] * y + A[7] * z + A[10], A[2] * x + A[5] * y + A[8] * z + A[11]];
    },
  });

  // ---------------------------------------------------------------- colours: '#rrggbb' -> [r,g,b] in 0..1
  const colCache = new Map();
  TB.col = function (hex) {
    if (typeof hex !== 'string') return hex;
    let c = colCache.get(hex);
    if (c) return c;
    const n = parseInt(hex.slice(1), 16);
    c = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    colCache.set(hex, c);
    return c;
  };
  TB.mix = (a, b, t) => { a = TB.col(a); b = TB.col(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  TB.shadeC = (a, k) => { a = TB.col(a); return k < 0 ? [a[0] * (1 + k), a[1] * (1 + k), a[2] * (1 + k)] : [a[0] + (1 - a[0]) * k, a[1] + (1 - a[1]) * k, a[2] + (1 - a[2]) * k]; };

  // ---------------------------------------------------------------- box geometry
  const STRIDE = 14, BOXV = 24, MAXB = 2730; // 2730 boxes * 24 vertices fit 16-bit indices
  // per face: normal n, axis a, axis b with a x b = n (counter-clockwise from outside); b is "up" on side faces
  const FACES = [
    [1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0],
    [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1],
    [0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0],
  ];
  const SA = [-1, 1, 1, -1], SB = [-1, -1, 1, 1];
  function writeBox(buf, vi, T, hx, hy, hz, r, g, b, em) {
    let o = vi * STRIDE;
    for (let f = 0; f < 6; f++) {
      const F = FACES[f];
      const nx = F[0], ny = F[1], nz = F[2], ax = F[3], ay = F[4], az = F[5], bx = F[6], by = F[7], bz = F[8];
      const ha = (ax ? hx : ay ? hy : hz), hb = (bx ? hx : by ? hy : hz), hn = (nx ? hx : ny ? hy : hz);
      const wnx = T[0] * nx + T[3] * ny + T[6] * nz, wny = T[1] * nx + T[4] * ny + T[7] * nz, wnz = T[2] * nx + T[5] * ny + T[8] * nz;
      for (let k = 0; k < 4; k++) {
        const sa = SA[k], sb = SB[k];
        const lx = nx * hn + ax * ha * sa + bx * hb * sb, ly = ny * hn + ay * ha * sa + by * hb * sb, lz = nz * hn + az * ha * sa + bz * hb * sb;
        buf[o] = T[0] * lx + T[3] * ly + T[6] * lz + T[9];
        buf[o + 1] = T[1] * lx + T[4] * ly + T[7] * lz + T[10];
        buf[o + 2] = T[2] * lx + T[5] * ly + T[8] * lz + T[11];
        buf[o + 3] = wnx; buf[o + 4] = wny; buf[o + 5] = wnz;
        buf[o + 6] = r; buf[o + 7] = g; buf[o + 8] = b; buf[o + 9] = em;
        buf[o + 10] = (sa + 1) * ha; buf[o + 11] = (sb + 1) * hb; buf[o + 12] = 2 * ha; buf[o + 13] = 2 * hb;
        o += STRIDE;
      }
    }
  }

  // ---------------------------------------------------------------- shaders
  const HP = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  const VS = 'attribute vec3 p;attribute vec3 n;attribute vec4 c;attribute vec4 e;uniform mat4 vp;uniform mat4 svp;' +
    'varying vec3 vN;varying vec4 vC;varying vec4 vE;varying vec3 vW;varying vec4 vS;' +
    'void main(){vN=n;vC=c;vE=e;vW=p;vS=svp*vec4(p,1.0);gl_Position=vp*vec4(p,1.0);}';
  const FS = HP +
    'uniform vec3 sunDir;uniform vec3 sunCol;uniform vec3 skyAmb;uniform vec3 gndAmb;uniform vec3 fogCol;uniform vec2 fogR;uniform vec3 cam;' +
    'uniform sampler2D sm;uniform float smOn;uniform float smTx;' +
    'varying vec3 vN;varying vec4 vC;varying vec4 vE;varying vec3 vW;varying vec4 vS;' +
    'float unpack(vec4 c){return dot(c,vec4(1.0,1.0/255.0,1.0/65025.0,1.0/16581375.0));}' +
    'float tap(vec3 q,vec2 o){return step(q.z,unpack(texture2D(sm,q.xy+o*smTx)));}' +
    'void main(){' +
    ' vec3 N=normalize(vN);' +
    ' float ed=min(min(vE.x,vE.z-vE.x),min(vE.y,vE.w-vE.y));' +
    ' float line=smoothstep(0.02,0.075,ed);' +
    ' float ao=abs(N.y)<0.5?mix(0.78,1.0,smoothstep(0.0,0.9,vE.y)):1.0;' +
    ' float dif=max(dot(N,-sunDir),0.0);' +
    ' float s=1.0;' +
    ' if(smOn>0.5&&dif>0.0){vec3 q=vS.xyz/vS.w*0.5+0.5;' +
    '  if(q.x>0.0&&q.x<1.0&&q.y>0.0&&q.y<1.0&&q.z<1.0){q.z-=0.0022;' +
    '   s=(tap(q,vec2(-0.7,-0.7))+tap(q,vec2(0.7,-0.7))+tap(q,vec2(-0.7,0.7))+tap(q,vec2(0.7,0.7)))*0.25;}}' +
    ' vec3 amb=mix(gndAmb,skyAmb,N.y*0.5+0.5);' +
    ' vec3 col=vC.rgb*(amb*ao+sunCol*dif*s);' +
    ' col=mix(col,vC.rgb*1.12,vC.a);' +
    ' col*=mix(0.58,1.0,line);' +
    ' float f=clamp((distance(vW,cam)-fogR.x)/(fogR.y-fogR.x),0.0,1.0);' +
    ' gl_FragColor=vec4(mix(col,fogCol,f*f),1.0);}';
  const SKY_VS = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.9999,1.0);}';
  const SKY_FS = HP +
    'uniform mat4 ivp;uniform vec3 cam;uniform vec3 top;uniform vec3 hor;uniform vec3 bot;uniform vec3 sunDir;uniform vec3 glow;varying vec2 v;' +
    'void main(){vec4 w=ivp*vec4(v,1.0,1.0);vec3 d=normalize(w.xyz/w.w-cam);' +
    ' vec3 c=d.y>0.0?mix(hor,top,pow(d.y,0.6)):mix(hor,bot,pow(-d.y,0.45));' +
    ' float sd=max(dot(d,-sunDir),0.0);' +
    ' c+=glow*(pow(sd,600.0)*1.4+pow(sd,14.0)*0.22);' +
    ' gl_FragColor=vec4(c,1.0);}';
  const SH_VS = 'attribute vec3 p;uniform mat4 svp;void main(){gl_Position=svp*vec4(p,1.0);}';
  const SH_FS = HP +
    'vec4 pack(float d){vec4 e=fract(vec4(1.0,255.0,65025.0,16581375.0)*d);e-=e.yzww*vec4(1.0/255.0,1.0/255.0,1.0/255.0,0.0);return e;}' +
    'void main(){gl_FragColor=pack(gl_FragCoord.z);}';

  // ---------------------------------------------------------------- renderer
  const R = (TB.R = {
    gl: null, canvas: null, lost: false, ok: false,
    cssW: 1, cssH: 1, w: 1, h: 1, dpr: 1,
    quality: 1, // 0 low (no shadow map, 1x), 1 medium, 2 high
    vp: new Float32Array(16), view: new Float32Array(16), proj: new Float32Array(16), ivp: new Float32Array(16),
    svp: new Float32Array(16), sview: new Float32Array(16), sproj: new Float32Array(16),
    eye: [0, 5, 10], target: [0, 0, 0], fov: 1.05,
    shadowAt: [0, 0, 0], shadowR: 30,
    statics: new Set(),
    env: null,
    stats: { boxes: 0, calls: 0 },
  });
  let gl, P = null, PS = null, PK = null, ibo = null, skyBuf = null, dynVbo = null;
  let smTex = null, smFbo = null, smRb = null, smSize = 0;

  function compile(vs, fs) {
    const mk = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + gl.getShaderInfoLog(s));
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('link: ' + gl.getProgramInfoLog(p));
    const prog = { p, a: {}, u: {} };
    const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < na; i++) { const a = gl.getActiveAttrib(p, i); prog.a[a.name] = gl.getAttribLocation(p, a.name); }
    const nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < nu; i++) { const u = gl.getActiveUniform(p, i); prog.u[u.name] = gl.getUniformLocation(p, u.name); }
    return prog;
  }

  function setup() {
    P = compile(VS, FS);
    PS = compile(SKY_VS, SKY_FS);
    PK = compile(SH_VS, SH_FS);
    const idx = new Uint16Array(MAXB * 36);
    for (let b = 0, o = 0; b < MAXB; b++) {
      for (let f = 0; f < 6; f++) {
        const v = b * 24 + f * 4;
        idx[o++] = v; idx[o++] = v + 1; idx[o++] = v + 2; idx[o++] = v; idx[o++] = v + 2; idx[o++] = v + 3;
      }
    }
    ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    skyBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    dynVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, dynVbo);
    gl.bufferData(gl.ARRAY_BUFFER, dyn.buf.byteLength, gl.DYNAMIC_DRAW);
    smSize = 0; smTex = smFbo = smRb = null;
    R.ok = true;
  }

  function ensureShadowMap(size) {
    if (smSize === size && smTex) return;
    if (smTex) { gl.deleteTexture(smTex); gl.deleteFramebuffer(smFbo); gl.deleteRenderbuffer(smRb); }
    smSize = size;
    smTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, smTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    smRb = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, smRb);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, size, size);
    smFbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, smFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, smTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, smRb);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { R.noShadows = true; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  R.init = function (canvas) {
    R.canvas = canvas;
    const opts = { antialias: true, alpha: false, depth: true, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
    try { gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts); } catch (e) { gl = null; }
    if (!gl) return false;
    R.gl = gl;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); R.lost = true; R.ok = false; }, false);
    canvas.addEventListener('webglcontextrestored', () => {
      R.lost = false;
      try { setup(); R.statics.forEach((s) => { s.chunks = []; s.dirty = true; }); } catch (e) { console.error(e); }
    }, false);
    try { setup(); } catch (e) { console.error(e); return false; }
    return true;
  };

  // ---------------------------------------------------------------- static meshes (one per level)
  class Static {
    constructor() { this.list = []; this.chunks = []; this.dirty = true; R.statics.add(this); }
    box(T, hx, hy, hz, col, em) { col = TB.col(col); this.list.push([T, hx, hy, hz, col[0], col[1], col[2], em || 0]); this.dirty = true; }
    // axis-aligned box from min/max corners
    aabb(x0, y0, z0, x1, y1, z1, col, em) { this.box(T.id((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, col, em); }
    clear() { this.list.length = 0; this.free(); this.dirty = true; }
    free() { if (gl && !R.lost) for (const c of this.chunks) gl.deleteBuffer(c.vbo); this.chunks = []; }
    build() {
      if (!R.ok) return;
      this.free();
      const L = this.list;
      for (let s = 0; s < L.length; s += MAXB) {
        const n = Math.min(MAXB, L.length - s);
        const buf = new Float32Array(n * BOXV * STRIDE);
        for (let i = 0; i < n; i++) { const b = L[s + i]; writeBox(buf, i * BOXV, b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7]); }
        const vbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
        this.chunks.push({ vbo, n });
      }
      this.dirty = false;
    }
    dispose() { this.free(); R.statics.delete(this); }
  }
  R.Static = Static;

  // ---------------------------------------------------------------- dynamic batch (rebuilt each frame)
  const dyn = (R.dyn = {
    buf: new Float32Array(MAXB * BOXV * STRIDE), n: 0,
    begin() { this.n = 0; },
    box(T, hx, hy, hz, col, em) {
      if (this.n >= MAXB) return;
      col = TB.col(col);
      writeBox(this.buf, this.n * BOXV, T, hx, hy, hz, col[0], col[1], col[2], em || 0);
      this.n++;
    },
    aabb(x0, y0, z0, x1, y1, z1, col, em) { this.box(T.id((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, col, em); },
  });

  // ---------------------------------------------------------------- sizing
  R.resize = function () {
    const c = R.canvas;
    const cw = Math.max(1, c.clientWidth), ch = Math.max(1, c.clientHeight);
    const cap = R.quality >= 2 ? 2 : R.quality === 1 ? 1.4 : 1;
    const dpr = Math.min(window.devicePixelRatio || 1, cap);
    const w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    R.cssW = cw; R.cssH = ch; R.dpr = dpr;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    R.w = w; R.h = h;
  };

  // world point -> CSS pixels on the canvas; null when behind the camera
  R.project = function (x, y, z) {
    const m = R.vp;
    const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw < 0.05) return null;
    const cx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / cw, cy = (m[1] * x + m[5] * y + m[9] * z + m[13]) / cw;
    return [(cx * 0.5 + 0.5) * R.cssW, (0.5 - cy * 0.5) * R.cssH, cw];
  };

  function bindBoxAttribs(prog, vbo) {
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    const a = prog.a, S = STRIDE * 4;
    gl.vertexAttribPointer(a.p, 3, gl.FLOAT, false, S, 0);
    if (a.n !== undefined) {
      gl.vertexAttribPointer(a.n, 3, gl.FLOAT, false, S, 12);
      gl.vertexAttribPointer(a.c, 4, gl.FLOAT, false, S, 24);
      gl.vertexAttribPointer(a.e, 4, gl.FLOAT, false, S, 40);
    }
  }
  function enableAttribs(prog, on) {
    for (const k in prog.a) { if (on) gl.enableVertexAttribArray(prog.a[k]); else gl.disableVertexAttribArray(prog.a[k]); }
  }
  function drawAll(prog, statics) {
    let calls = 0, boxes = 0;
    for (const s of statics) {
      if (!s) continue;
      if (s.dirty) s.build();
      for (const c of s.chunks) { bindBoxAttribs(prog, c.vbo); gl.drawElements(gl.TRIANGLES, c.n * 36, gl.UNSIGNED_SHORT, 0); calls++; boxes += c.n; }
    }
    if (dyn.n) { bindBoxAttribs(prog, dynVbo); gl.drawElements(gl.TRIANGLES, dyn.n * 36, gl.UNSIGNED_SHORT, 0); calls++; boxes += dyn.n; }
    R.stats.calls = calls; R.stats.boxes = boxes;
  }

  // statics: array of Static; env: lighting/sky settings
  R.render = function (statics, env) {
    if (!R.ok || R.lost || !gl) return;
    env = env || R.env;
    R.resize();
    const asp = R.w / R.h;
    M.persp(R.proj, R.fov, asp, 0.1, env.far || 260);
    M.lookAt(R.view, R.eye[0], R.eye[1], R.eye[2], R.target[0], R.target[1], R.target[2]);
    M.mul(R.vp, R.proj, R.view);
    M.inv(R.ivp, R.vp);

    gl.bindBuffer(gl.ARRAY_BUFFER, dynVbo);
    if (dyn.n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, dyn.buf.subarray(0, dyn.n * BOXV * STRIDE));
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);

    const sd = env.sunDir;
    const shadows = R.quality > 0 && !R.noShadows && env.shadows !== false;
    if (shadows) {
      ensureShadowMap(R.quality >= 2 ? 2048 : 1024);
      const r = R.shadowR, ts = (2 * r) / smSize;
      const cx = Math.round(R.shadowAt[0] / ts) * ts, cy = Math.round(R.shadowAt[1] / ts) * ts, cz = Math.round(R.shadowAt[2] / ts) * ts;
      M.lookAt(R.sview, cx - sd[0] * 90, cy - sd[1] * 90, cz - sd[2] * 90, cx, cy, cz);
      M.ortho(R.sproj, -r, r, -r, r, 1, 200);
      M.mul(R.svp, R.sproj, R.sview);
      gl.bindFramebuffer(gl.FRAMEBUFFER, smFbo);
      gl.viewport(0, 0, smSize, smSize);
      gl.clearColor(1, 1, 1, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
      gl.useProgram(PK.p);
      enableAttribs(PK, true);
      gl.uniformMatrix4fv(PK.u.svp, false, R.svp);
      drawAll(PK, statics);
      enableAttribs(PK, false);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    gl.viewport(0, 0, R.w, R.h);
    const fc = env.fog;
    gl.clearColor(fc[0], fc[1], fc[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // sky
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE);
    gl.useProgram(PS.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
    gl.enableVertexAttribArray(PS.a.p);
    gl.vertexAttribPointer(PS.a.p, 2, gl.FLOAT, false, 8, 0);
    gl.uniformMatrix4fv(PS.u.ivp, false, R.ivp);
    gl.uniform3fv(PS.u.cam, R.eye);
    gl.uniform3fv(PS.u.top, env.sky[0]); gl.uniform3fv(PS.u.hor, env.sky[1]); gl.uniform3fv(PS.u.bot, env.sky[2]);
    gl.uniform3fv(PS.u.sunDir, sd); gl.uniform3fv(PS.u.glow, env.glow || [1, 0.95, 0.8]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(PS.a.p);

    // scene
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    gl.useProgram(P.p);
    enableAttribs(P, true);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    const u = P.u;
    gl.uniformMatrix4fv(u.vp, false, R.vp);
    gl.uniformMatrix4fv(u.svp, false, R.svp);
    gl.uniform3fv(u.sunDir, sd); gl.uniform3fv(u.sunCol, env.sun);
    gl.uniform3fv(u.skyAmb, env.amb[0]); gl.uniform3fv(u.gndAmb, env.amb[1]);
    gl.uniform3fv(u.fogCol, fc); gl.uniform2f(u.fogR, env.fogNear, env.fogFar);
    gl.uniform3fv(u.cam, R.eye);
    gl.uniform1f(u.smOn, shadows ? 1 : 0);
    gl.uniform1f(u.smTx, smSize ? 1 / smSize : 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shadows ? smTex : null);
    gl.uniform1i(u.sm, 0);
    drawAll(P, statics);
    enableAttribs(P, false);
  };

  // ready-made lighting moods; colours as [r,g,b]
  const C = TB.col;
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  TB.ENV = {
    day: { sky: [C('#3f8cff'), C('#cfeaff'), C('#9fc2ee')], sunDir: norm([-0.42, -0.82, -0.38]), sun: [0.7, 0.66, 0.56], amb: [C('#b4c9f0'), C('#6f6c5e')], fog: C('#cfeaff'), fogNear: 60, fogFar: 190, glow: [1, 0.95, 0.75] },
    ice: { sky: [C('#4a7dff'), C('#e4f4ff'), C('#bcd6f5')], sunDir: norm([-0.5, -0.7, -0.4]), sun: [0.55, 0.57, 0.6], amb: [C('#d4e6ff'), C('#8592a8')], fog: C('#e4f4ff'), fogNear: 55, fogFar: 180, glow: [0.9, 0.95, 1] },
    sunset: { sky: [C('#3a2a8a'), C('#ffb26b'), C('#7a3b55')], sunDir: norm([0.55, -0.42, -0.6]), sun: [0.75, 0.52, 0.36], amb: [C('#b9a6ff'), C('#6a3a3a')], fog: C('#f29a6a'), fogNear: 50, fogFar: 170, glow: [1, 0.7, 0.4] },
    desert: { sky: [C('#2f8ae0'), C('#ffe3b0'), C('#e8b77d')], sunDir: norm([-0.35, -0.78, -0.5]), sun: [0.8, 0.68, 0.5], amb: [C('#f5dcb4'), C('#8c6a45')], fog: C('#f7dfb2'), fogNear: 60, fogFar: 185, glow: [1, 0.88, 0.6] },
    space: { sky: [C('#04020c'), C('#241a5e'), C('#0b0822')], sunDir: norm([0.4, -0.78, -0.48]), sun: [0.62, 0.6, 0.72], amb: [C('#a3a9ff'), C('#2c2a58')], fog: C('#191343'), fogNear: 55, fogFar: 175, glow: [0.75, 0.8, 1] },
    night: { sky: [C('#0b0830'), C('#40307a'), C('#120c3a')], sunDir: norm([-0.3, -0.85, 0.42]), sun: [0.32, 0.34, 0.55], amb: [C('#8f8cff'), C('#2a2350')], fog: C('#2c2366'), fogNear: 40, fogFar: 150, glow: [0.7, 0.75, 1] },
  };
  R.env = TB.ENV.day;
})();
