// ---------- Sedef küre: WebGL ile çizilen, sese ve düşünmeye tepki veren canlı çekirdek ----------
const Kure = {
  cv: null, gl: null, u: {}, durum: 'bekle', ses: 0, _s: 0, _h: 0.35, _d: 0, t: Math.random() * 90, son: 0, calisir: false, fx: 0, fy: 0,
  bas() {
    const c = document.createElement('canvas'); c.className = 'kure'; c.setAttribute('aria-hidden', 'true'); this.cv = c;
    const gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) { c.classList.add('yedek'); return; }
    const V = 'attribute vec2 a;varying vec2 p;void main(){p=a;gl_Position=vec4(a,0.,1.);}';
    // İnce film girişimi (sedefin rengi) + akış çizgileri + ışık; ışın izleme yok, telefonda da akıcı
    const F = `precision highp float;varying vec2 p;uniform float t,s,d,a;uniform vec2 m;
float h(vec3 q){q=fract(q*.3183+.1);q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float b(vec3 x){float v=0.,k=.5;for(int i=0;i<4;i++){v+=k*n(x);x=x*2.03+vec3(1.7,9.2,3.1);k*=.5;}return v;}
void main(){vec2 q=p*1.28;float an=atan(q.y,q.x),r=length(q);
float w=n(vec3(cos(an)*1.6,sin(an)*1.6,t*.55))-.5+.5*(n(vec3(cos(an)*4.,sin(an)*4.,t*1.3))-.5);
float R=.86+w*(.035+.24*s);float e=fwidthless(r,R);
if(r>1.28){gl_FragColor=vec4(0.);return;}
float x=min(r/R,1.);float z=sqrt(max(0.,1.-x*x));vec3 N=normalize(vec3(q/R,z+.0001));
float ca=cos(t*.16),sa=sin(t*.16);vec3 P=vec3(N.x*ca-N.z*sa,N.y,N.x*sa+N.z*ca);
vec3 W=vec3(b(P*1.5+t*.09),b(P*1.5+7.3-t*.07),b(P*1.5+3.1));
float g=b(P*1.9+W*(1.9+1.3*d)+vec3(0.,t*.12*(1.+d*2.),0.));
float bant=sin((g*26.+P.y*4.)+t*.3);float film=g*1.75+z*.75+.05*bant+s*.35;
vec3 k=vec3(.84,.82,.82)+(.17+.12*d+.1*s)*cos(6.2831*(film*vec3(1.,1.05,1.12)+vec3(.02,.36,.63)));
vec3 sed=k*(.9+.12*smoothstep(-.8,.9,bant));
vec3 L=normalize(vec3(-.45+m.x*.5,.62-m.y*.5,.72));float df=max(dot(N,L),0.);float sp=pow(max(dot(reflect(-L,N),vec3(0,0,1)),0.),46.);float fr=pow(1.-z,2.6);
vec3 c=sed*(.16+.94*df)*mix(.62,1.,z)+sp*.75+fr*mix(vec3(.42,.86,.86),vec3(1.,.66,.62),.5+.5*sin(an+t*.4))*.62;
float al=1.-smoothstep(R-.012,R+.008,r);float ha=exp(-max(0.,r-R)*(9.-4.*s))*(.2+.45*s+.1*d)*(1.-al)*smoothstep(1.28,1.,r);
vec3 hc=mix(vec3(.55,.9,.9),vec3(1.,.75,.7),.5+.5*sin(an*2.-t));
gl_FragColor=vec4(c*al+hc*ha,al+ha)*a;}`.replace('float e=fwidthless(r,R);', '');
    const sh = (tur, k) => { const o = gl.createShader(tur); gl.shaderSource(o, k); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    try {
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, V)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, F)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const y = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(y); gl.vertexAttribPointer(y, 2, gl.FLOAT, false, 0, 0);
      for (const k of ['t', 's', 'd', 'a', 'm']) this.u[k] = gl.getUniformLocation(pr, k); this.gl = gl;
    } catch (e) { console.warn('Küre çizilemedi', e); c.classList.add('yedek'); }
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.gl = null; c.classList.add('yedek'); });
    addEventListener('pointermove', (e) => { this.fx = e.clientX / innerWidth * 2 - 1; this.fy = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    document.addEventListener('visibilitychange', () => this.surdur());
  },
  tak(yer) { if (yer && this.cv.parentNode !== yer) { yer.prepend(this.cv); this.surdur(); } },
  surdur() { if (this.calisir || document.hidden || !this.gl) return; this.calisir = true; this.son = performance.now(); requestAnimationFrame((t) => this.ciz(t)); },
  ciz(n) {
    const c = this.cv, gl = this.gl;
    if (!gl || document.hidden || !c.isConnected || !c.clientWidth) { this.calisir = false; if (gl && !document.hidden) setTimeout(() => this.surdur(), 400); return; }
    const dt = Math.min(0.05, (n - this.son) / 1000); this.son = n;
    const [h, d] = { bekle: [0.34, 0], dinle: [0.6, 0.15], dusun: [1.5, 1], konus: [0.85, 0.35] }[this.durum] || [0.34, 0];
    const sakin = AZ_HAREKET || !A.hareket; this._h += (h - this._h) * dt * 3; this._d += (d - this._d) * dt * 3; this._s += (this.ses - this._s) * Math.min(1, dt * (this.ses > this._s ? 16 : 6)); this.t += sakin ? 0 : dt * this._h;
    const o = Math.min(devicePixelRatio || 1, 1.75), w = Math.min(900, Math.round(c.clientWidth * o)); if (c.width !== w) { c.width = c.height = w; gl.viewport(0, 0, w, w); }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const u = this.u; gl.uniform1f(u.t, this.t); gl.uniform1f(u.s, sinir(this._s, 0, 1)); gl.uniform1f(u.d, this._d); gl.uniform1f(u.a, 1); gl.uniform2f(u.m, this.fx, this.fy); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (sakin) { this.calisir = false; setTimeout(() => this.surdur(), 300); } else requestAnimationFrame((t) => this.ciz(t));
  },
};
