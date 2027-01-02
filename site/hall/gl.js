/* Рисует зал: свой небольшой движок на WebGL2. Свет неба и солнца запечён в вершины, живые тени только от тех, кто ходит. */
const V3 = {
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] },
  mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
}
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }
/** Матрицы 4×4 по столбцам */
const mul4 = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o }
const view4 = (eye, at, up = [0, 0, 1]) => {
  const z = V3.norm(V3.sub(eye, at)), x = V3.norm(V3.cross(up, z)), y = V3.cross(z, x)
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V3.dot(x, eye), -V3.dot(y, eye), -V3.dot(z, eye), 1])
}
/** Перспектива со сдвигом кадра: ox, oy в долях полуэкрана */
const persp4 = (fov, asp, n, f, ox = 0, oy = 0) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, -ox, -oy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]) }
const ortho4 = (w, h, n, f) => new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1])

const SUN = V3.norm([-.42, -.62, 1]), MAXC = 16, MAXF = 8, BONES = 45

const VERT = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
layout(location=0) in vec3 aP;layout(location=1) in uvec2 aB;layout(location=2) in vec2 aN;layout(location=3) in vec2 aT;layout(location=4) in vec4 aL;
uniform mat4 uVP;uniform vec4 uC;uniform int uFig,uRow;uniform float uMir;uniform sampler2D uBones,uMats;
out vec3 vP,vN,vC,vG;out vec4 vO;out vec2 vT;
vec3 lin(vec3 c){return c*(c*(c*.305306011+.682171111)+.012522878);}
void main(){
 vec3 p=aP*uC.w+uC.xyz,n=vec3(aN,1.-abs(aN.x)-abs(aN.y));
 if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);
 if(uFig>=0){int b=int(aB.x)*3;vec4 a=texelFetch(uBones,ivec2(b,uFig),0),c=texelFetch(uBones,ivec2(b+1,uFig),0),d=texelFetch(uBones,ivec2(b+2,uFig),0),q=vec4(p,1.);
  p=vec3(dot(a,q),dot(c,q),dot(d,q));n=vec3(dot(a.xyz,n),dot(c.xyz,n),dot(d.xyz,n));}
 n/=max(length(n),1e-6);
#ifdef DEPTH
 p-=n*.004;
#endif
 vP=p;vN=n;gl_Position=uVP*vec4(p.xy,p.z*uMir,1.);
#ifndef DEPTH
 int m=int(aB.y)*2;vec4 c0=texelFetch(uMats,ivec2(m,uRow),0);vO=texelFetch(uMats,ivec2(m+1,uRow),0);
 vC=lin(c0.rgb);vG=aL.rgb*aL.rgb*1.25;vO.w=aL.a*aL.a;vO.z*=4.;vT=aT;
#endif
}`

const LIGHT = `
uniform vec3 uEye,uSun,uSkyC,uSunC;uniform highp sampler2DShadow uSh;uniform mat4 uShM;uniform float uShR,uExp,uMir,uFade;
float shade(vec3 p,vec3 n){
 vec3 s=(uShM*vec4(p+n*.018,1.)).xyz*.5+.5;
 if(s.x<.0||s.y<.0||s.x>1.||s.y>1.)return 1.;
 float v=0.;
 for(int i=0;i<TAPS;i++){float r=sqrt((float(i)+.5)/float(TAPS)),a=float(i)*2.39996;v+=texture(uSh,vec3(s.xy+vec2(cos(a),sin(a))*r*uShR,s.z-.0006));}
 return v/float(TAPS);
}
vec3 env(vec3 r,float k){
 vec3 c=mix(vec3(.40,.37,.34),vec3(.92,.95,1.),smoothstep(-.5-k*.3,.45+k*.5,r.z));
 float a=max(dot(r,uSun),0.);
 c+=vec3(1.5,1.4,1.25)*smoothstep(.955-k*.75,.975+k*.02,a)*mix(1.9,.16,sqrt(k));
 float w=smoothstep(.10+k*.5,.02,abs(r.x*.75-r.y*.66-.25))*smoothstep(.05,.3,r.z);
 return c+vec3(.55)*w*(1.-k);
}
vec3 tone(vec3 c){
 c*=uExp;float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;
 float p=max(c.r,max(c.g,c.b));const float s=.76;
 if(p>s){float d=1.-s,q=1.-d*d/(p+d-s);c*=q/p;float g=1.-1./(.15*(p-q)+1.);c=mix(c,vec3(q),g);}
 return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
}
vec3 surface(vec3 al,vec3 n,vec3 gi,float su,float ro,float me,float em){
 vec3 v=normalize(uEye-vP);float nv=clamp(dot(n,v),.02,1.);
 vec3 f0=mix(vec3(.04),al,me),d=al*(1.-me)*(gi*uSkyC+su*uSunC);
 vec3 f=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.);
 float oc=clamp(dot(gi,vec3(.4))+.08,0.,1.);
 vec3 h=normalize(v+uSun);float a=max(ro*ro,.01),nh=max(dot(n,h),0.),q=nh*nh*(a*a-1.)+1.;
 vec3 sp=env(reflect(-v,n),ro)*f*oc+f*min(a*a/(q*q)*.06,6.)*su*uSunC;
 return d+sp+al*em;
}`

const FRAG = `#version 300 es
precision highp float;precision highp int;
in vec3 vP,vN,vC,vG;in vec4 vO;in vec2 vT;out vec4 o;
uniform sampler2D uTex;uniform float uDyn;uniform vec3 uAmb;uniform vec4 uGlow;
${LIGHT}
vec3 lin(vec3 c){return c*(c*(c*.305306011+.682171111)+.012522878);}
void main(){
 vec3 n=normalize(vN),al=vC;float ro=vO.x,me=vO.y,em=vO.z,su=vO.w;vec3 gi=vG;
#ifdef ATLAS
 al*=lin(texture(uTex,vT).rgb);
#endif
#ifdef WOOD
 al=lin(texture(uTex,vP.xy*vec2(.55,.9)+floor(vP.yx/2.6)*.37).rgb)*1.25;
#endif
#ifdef GRANITE
 {vec3 w=abs(n);vec2 q=w.z>.5?vP.xy:w.y>.5?vP.xz:vP.yz;al=lin(texture(uTex,q*.9).rgb)*.75;}
#endif
#ifdef PAPER
 al=lin(texture(uTex,vP.yz*vec2(.55,.55)).rgb)*1.05;
#endif
#ifdef TILE
 {vec2 q=(abs(n.y)>.5?vP.xz:vP.yz)/vec2(.15),w=fwidth(q),g=abs(fract(q)-.5);float l=max(smoothstep(.5-.045-w.x,.5-.02,g.x),smoothstep(.5-.045-w.y,.5-.02,g.y));
  vec2 c=floor(q);float r=fract(sin(dot(c,vec2(12.9,78.2)))*437.5);al*=mix(.97,1.03,r);al*=1.-.20*l*clamp(1.-w.x*1.2,0.,1.);}
#endif
#ifdef SCREEN
 {vec3 c=lin(texture(uTex,vT).rgb);o=vec4(tone(c*.86/uExp+env(reflect(normalize(vP-uEye),n),.15)*.03),1.)*uFade;return;}
#endif
 if(uDyn>0.){gi*=mix(vec3(1.),uAmb,.55);su*=pow(clamp((dot(n,uSun)+.12)/1.12,0.,1.),1.1);}
 su*=uMir<0.?1.:shade(vP,n);
 vec3 c=surface(al,n,gi,su,ro,me,em);
 c+=uGlow.rgb*uGlow.a*pow(1.-clamp(dot(n,normalize(uEye-vP)),0.,1.),2.2);
 c=tone(c);
 if(uMir<0.){if(vP.z<.0)discard;o=vec4(mix(vec3(.93,.925,.91),c,exp(-vP.z*1.7)),1.);}
 else o=vec4(c,1.)*uFade;
}`

/* Пол: мраморная плитка, запечённый свет, круги вызова под столами */
const FLOORV = `#version 300 es
precision highp float;layout(location=0) in vec2 aQ;uniform mat4 uVP;uniform vec4 uRect;uniform float uZ;out vec3 vP;out vec2 vQ;
void main(){vQ=aQ;vP=vec3(mix(uRect.xy,uRect.zw,aQ),uZ);gl_Position=uVP*vec4(vP,1.);}`
const FLOORF = `#version 300 es
precision highp float;precision highp int;in vec3 vP;in vec2 vQ;out vec4 o;
uniform sampler2D uTex,uSkyT,uSunT;uniform vec4 uCall[${MAXC}],uFeet[${MAXF}];uniform int uNC,uNF;uniform float uRef;
${LIGHT}
vec3 lin(vec3 c){return c*(c*(c*.305306011+.682171111)+.012522878);}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
 vec2 t=vP.xy/.6,id=floor(t),f=t-id,dx=dFdx(t)*.25,dy=dFdy(t)*.25;
 float h=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5),h2=fract(h*57.31),h3=fract(h*133.7);
 if(h2>.5)f.x=1.-f.x;if(h3>.5)f.y=1.-f.y;
 vec2 c=vec2(floor(h*4.),floor(fract(h*17.)*4.));
 vec3 al=lin(textureGrad(uTex,(c+clamp(f,.002,.998))*.25,dx,dy).rgb);
 vec3 g=texture(uSkyT,vec2(vQ.x,1.-vQ.y)).rgb;g=g*g*1.25;float su=texture(uSunT,vec2(vQ.x,1.-vQ.y)).r;su*=su;
 float ao=1.;
 for(int i=0;i<uNF;i++){vec2 d=vP.xy-uFeet[i].xy;ao*=1.-uFeet[i].z*exp(-dot(d,d)/(uFeet[i].w*uFeet[i].w));}
 g*=ao;su*=shade(vP,vec3(0,0,1));
 vec3 k=surface(al,vec3(0,0,1),g,su,.30,0.,0.);
 float m=0.,w=0.;
 for(int i=0;i<uNC;i++){vec4 q=uCall[i];float d=box(vP.xy-q.xy,vec2(.98,1.16),.42);
  m=max(m,q.w*(.20*smoothstep(.50,-.30,d)+.85*smoothstep(.022,.008,abs(d-.02))));
  float r=fract(q.z);w=max(w,q.w*(1.-r)*(1.-r)*smoothstep(.030,.004,abs(d-.06-r*.75)));}
 vec3 mint=vec3(0.,.723,.440);
 k=mix(k,mint*(.45+.55*clamp(dot(g,vec3(.4))+su*.5,0.,1.)),clamp(m,0.,.92));k=mix(k,mint,w*.75);
 o=vec4(tone(k),1.);o*=mix(1.,1.-uRef,clamp(1.-m*.6,0.,1.))*uFade;
}`
/* Мягкая тень плиты на белой странице */
const GROUNDF = `#version 300 es
precision highp float;in vec3 vP;out vec4 o;uniform vec4 uBox;uniform float uFade;
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){vec2 p=vP.xy-uBox.xy;float a=box(p,uBox.zw,.3),b=box(p-vec2(.55,.8),uBox.zw,.9);
 float s=.17*exp(-max(a,0.)*3.6)+.11*smoothstep(2.8,-.9,b);o=vec4(vec3(.10,.085,.07)*s,s)*uFade;}`
/* Дорожка на полу: точки бегут туда, куда идёт человек */
const PATHV = `#version 300 es
precision highp float;layout(location=0) in vec4 aQ;uniform mat4 uVP;out vec2 vQ;void main(){vQ=aQ.zw;gl_Position=uVP*vec4(aQ.xy,.006,1.);}`
const PATHF = `#version 300 es
precision highp float;in vec2 vQ;out vec4 o;uniform vec4 uCol;uniform vec3 uRun;
void main(){if(vQ.x<uRun.x||vQ.x>uRun.y)discard;float u=fract((vQ.x-uRun.z)/.24)-.5;vec2 d=vec2(u*.24,vQ.y*.07);float r=length(d),w=fwidth(r);
 float a=smoothstep(.040+w,.040-w,r)*uCol.a*smoothstep(0.,.25,vQ.x-uRun.x)*smoothstep(0.,.2,uRun.y-vQ.x);o=vec4(uCol.rgb*a,a);}`
const DEPTHF = `#version 300 es
precision mediump float;void main(){}`

function unpack(buf) {
  const u8 = new Uint8Array(buf), n = new DataView(u8.buffer, u8.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + n))), body = u8.subarray(4 + n), out = {}
  for (const k in head) {
    const d = head[k], cut = ([o, l]) => body.subarray(o, o + l)
    d.streams = d.v.map(([s, o, l]) => { const t = new Uint8Array(d.n * s); MeshoptDecoder.decodeVertexBuffer(t, d.n, s, cut([o, l])); return t })
    const ix = new Uint8Array(d.t * 12)
    MeshoptDecoder.decodeIndexBuffer(ix, d.t * 3, 4, cut(d.i))
    d.index = new Uint32Array(ix.buffer); out[k] = d
  }
  return out
}

function createStage(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, stencil: true, powerPreference: 'high-performance' })
  if (!gl) return null
  const progs = {}
  const compile = (name, vs, fs, def = []) => {
    const d = def.map((x) => `#define ${x}\n`).join(''), put = (s) => s.replace('#version 300 es\n', `#version 300 es\n${d}`)
    const p = gl.createProgram()
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, put(s)); gl.compileShader(h); gl.attachShader(p, h); p['s' + t] = h }
    gl.linkProgram(p)
    progs[name] = { p, u: {}, name }
  }
  const use = (name) => {
    const g = progs[name]
    if (!g.ok) {
      if (!gl.getProgramParameter(g.p, gl.LINK_STATUS)) throw new Error(name + ': ' + gl.getProgramInfoLog(g.p) + gl.getShaderInfoLog(g.p['s' + gl.VERTEX_SHADER]) + gl.getShaderInfoLog(g.p['s' + gl.FRAGMENT_SHADER]))
      const n = gl.getProgramParameter(g.p, gl.ACTIVE_UNIFORMS)
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(g.p, i); g.u[a.name.replace('[0]', '')] = gl.getUniformLocation(g.p, a.name) }
      g.ok = true
    }
    gl.useProgram(g.p)
    return g.u
  }
  const KINDS = { solid: [], atlas: ['ATLAS'], wood: ['WOOD'], granite: ['GRANITE'], paper: ['PAPER'], tile: ['TILE'], screen: ['SCREEN'] }
  const build = (taps) => {
    for (const k in KINDS) compile(k, VERT, FRAG, [...KINDS[k], `TAPS ${taps}`])
    compile('floor', FLOORV, FLOORF, [`TAPS ${taps}`])
  }
  compile('depth', VERT, DEPTHF, ['DEPTH']), compile('ground', FLOORV, GROUNDF), compile('path', PATHV, PATHF)

  const texture = (w, h, fmt, type, data, filter = gl.NEAREST) => {
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, fmt[0], w, h, 0, fmt[1], type, data)
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b)
    return t
  }
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic')
  const picture = (img, { wrap = true, mips = true, flip = false } = {}) => {
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flip)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    const w = wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    if (mips) { gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT))) }
    return t
  }

  const S = { gl, tex: {}, parts: {}, items: [], dyn: [], rows: 0, mats: new Uint8Array(256 * 4 * 128), dpr: 1, reflect: true, shadow: 2048, calls: [], feet: [], paths: [], exp: 1, fade: 1 }
  const buffer = (data, target = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b }

  /** Раскладывает набор по видеопамяти; у сидящих свой свет для каждого места */
  S.load = (pack) => {
    for (const k in pack) {
      const d = pack[k], g = { c: [...d.c, d.s], m: d.m, x: d.x, count: d.t * 3, vao: [] }, v = d.streams.map((s) => buffer(s)), idx = d.n < 65536 ? new Uint16Array(d.index) : d.index
      g.type = d.n < 65536 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT; g.lights = d.l
      const ib = buffer(idx, gl.ELEMENT_ARRAY_BUFFER), first = d.uv ? 3 : 2
      for (let i = first; i < v.length; i++) {
        const a = gl.createVertexArray()
        gl.bindVertexArray(a)
        gl.bindBuffer(gl.ARRAY_BUFFER, v[0]); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 8, 0); gl.enableVertexAttribArray(1); gl.vertexAttribIPointer(1, 2, gl.UNSIGNED_BYTE, 8, 6)
        gl.bindBuffer(gl.ARRAY_BUFFER, v[1]); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.SHORT, true, 4, 0)
        if (d.uv) { gl.bindBuffer(gl.ARRAY_BUFFER, v[2]); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.UNSIGNED_SHORT, true, 4, 0) }
        gl.bindBuffer(gl.ARRAY_BUFFER, v[i]); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, 4, 0)
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bindVertexArray(null); g.vao.push(a)
      }
      S.parts[k] = g
      d.streams = d.index = null
    }
  }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  /** Строка красок для предмета; swap меняет отдельные цвета */
  S.paint = (part, swap = {}) => {
    const row = S.rows++
    S.parts[part].m.forEach(([n, c, r, m, e], i) => { const o = (row * 256 + i * 2) * 4; S.mats.set([...hex(swap[n] ?? swap[n.split(':')[0]] ?? c), 255, r * 255, m * 255, Math.min(255, e * 64), 255], o) })
    S.matsDirty = true
    return row
  }
  /** Предмет в кадре: fig — строка костей или −1 */
  S.item = (part, { kind = 'solid', fig = -1, swap, light = 0, dyn = 0, cast = false, mirror = true, visible = true } = {}) => {
    const it = { part: S.parts[part], kind, fig, row: S.paint(part, swap), light, dyn, cast, mirror, visible, amb: [1, 1, 1], glow: [0, 0, 0, 0] }
    S.items.push(it)
    return it
  }
  S.bones = (n) => { S.nf = n; S.bone = new Float32Array(n * BONES * 12); S.boneTex = texture(BONES * 3, n, [gl.RGBA32F, gl.RGBA], gl.FLOAT, null) }

  const quad = gl.createVertexArray()
  gl.bindVertexArray(quad); buffer(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const ribbon = gl.createVertexArray(), rb = gl.createBuffer()
  gl.bindVertexArray(ribbon); gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null)

  let shTex, shFb, shSize = 0
  const shadowMap = () => {
    if (shSize === S.shadow) return
    shSize = S.shadow
    if (shTex) gl.deleteTexture(shTex), gl.deleteFramebuffer(shFb)
    shTex = texture(shSize, shSize, [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT], gl.UNSIGNED_INT, null, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL)
    shFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shFb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE)
  }
  const shM = mul4(ortho4(9.6, 8.2, 1, 40), view4(V3.add([0, 0, 0], SUN, 20), [0, 0, .4], [0, 1, 0]))
  const bind = (unit, t, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); if (loc) gl.uniform1i(loc, unit) }

  const common = (u, cam, mir) => {
    gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniform3fv(u.uEye, cam.eye); gl.uniform3fv(u.uSun, SUN); gl.uniform3fv(u.uSkyC, S.sky); gl.uniform3fv(u.uSunC, S.sun)
    gl.uniformMatrix4fv(u.uShM, false, shM); gl.uniform1f(u.uShR, .0042); gl.uniform1f(u.uExp, S.exp); gl.uniform1f(u.uMir, mir); gl.uniform1f(u.uFade, S.fade)
    gl.uniform1i(u.uSh, 2)
  }
  const draw = (cam, mir) => {
    for (const k in KINDS) {
      let u = null
      for (const it of S.items) {
        if (it.kind !== k || !it.visible || (mir < 0 && !it.mirror)) continue
        if (!u) { u = use(k); common(u, cam, mir); gl.uniform1i(u.uBones, 0); gl.uniform1i(u.uMats, 1); if (k !== 'solid' && k !== 'tile') bind(3, S.tex[k], u.uTex) }
        gl.uniform4fv(u.uC, it.part.c); gl.uniform1i(u.uFig, it.fig); gl.uniform1i(u.uRow, it.row); gl.uniform1f(u.uDyn, it.dyn); gl.uniform3fv(u.uAmb, it.amb); gl.uniform4fv(u.uGlow, it.glow)
        gl.bindVertexArray(it.part.vao[it.light]); gl.drawElements(gl.TRIANGLES, it.part.count, it.part.type, 0)
      }
    }
  }
  S.sky = [.60, .615, .64]; S.sun = [.62, .575, .50]
  const rect = [-7, -6.2, 7, 6.2]
  const calls = new Float32Array(MAXC * 4), feet = new Float32Array(MAXF * 4)

  S.size = (w, h, dpr) => { S.w = w; S.h = h; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); S.dpr = dpr }
  S.camera = ({ eye, at, fov, ox = 0, oy = 0, near = .15, far = 90 }) => { const P = persp4(fov, S.w / S.h, near, far, ox, oy), v = view4(eye, at); return { eye, at, fov, vp: mul4(P, v) } }
  S.render = (cam) => {
    shadowMap()
    if (S.matsDirty) { S.matTex ??= texture(256, 128, [gl.RGBA8, gl.RGBA], gl.UNSIGNED_BYTE, S.mats); gl.bindTexture(gl.TEXTURE_2D, S.matTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 128, gl.RGBA, gl.UNSIGNED_BYTE, S.mats); S.matsDirty = false }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.boneTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, BONES * 3, S.nf, gl.RGBA, gl.FLOAT, S.bone)
    bind(1, S.matTex)
    // тени идущих
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFb); gl.viewport(0, 0, shSize, shSize); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW)
    let u = use('depth')
    gl.uniformMatrix4fv(u.uVP, false, shM); gl.uniform1f(u.uMir, 1); gl.uniform1i(u.uBones, 0)
    for (const it of S.items) if (it.cast && it.visible) { gl.uniform4fv(u.uC, it.part.c); gl.uniform1i(u.uFig, it.fig); gl.bindVertexArray(it.part.vao[it.light]); gl.drawElements(gl.TRIANGLES, it.part.count, it.part.type, 0) }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT)
    bind(2, shTex)
    // тень плиты на странице
    u = use('ground'); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(quad)
    gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniform4f(u.uRect, -12, -11, 13, 13); gl.uniform1f(u.uZ, -.3); gl.uniform4f(u.uBox, 0, 0, 7.34, 6.54); gl.uniform1f(u.uFade, S.fade); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    u = use('floor'); common(u, cam, 1); gl.uniform4fv(u.uRect, rect); gl.uniform1f(u.uZ, 0)
    bind(3, S.tex.marble, u.uTex); bind(4, S.tex.floorSky, u.uSkyT); bind(5, S.tex.floorSun, u.uSunT)
    if (S.reflect) {
      gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.colorMask(false, false, false, false); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      gl.colorMask(true, true, true, true); gl.stencilFunc(gl.EQUAL, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW)
      draw(cam, -1)
      gl.frontFace(gl.CCW); gl.disable(gl.STENCIL_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND)
      u = use('floor'); gl.bindVertexArray(quad); bind(3, S.tex.marble)
    }
    gl.enable(gl.DEPTH_TEST)
    calls.fill(0); S.calls.slice(0, MAXC).forEach((c, i) => calls.set(c, i * 4)); feet.fill(0); S.feet.slice(0, MAXF).forEach((c, i) => feet.set(c, i * 4))
    gl.uniform1f(u.uRef, S.reflect ? .085 : 0); gl.uniform4fv(u.uCall, calls); gl.uniform1i(u.uNC, Math.min(MAXC, S.calls.length)); gl.uniform4fv(u.uFeet, feet); gl.uniform1i(u.uNF, Math.min(MAXF, S.feet.length))
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE)
    draw(cam, 1)
    // дорожки
    if (S.paths.length) {
      u = use('path'); gl.enable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.bindVertexArray(ribbon); gl.bindBuffer(gl.ARRAY_BUFFER, rb)
      for (const p of S.paths) { gl.bufferData(gl.ARRAY_BUFFER, p.v, gl.DYNAMIC_DRAW); gl.uniform4fv(u.uCol, p.c); gl.uniform3f(u.uRun, p.from, p.to, p.shift); gl.drawArrays(gl.TRIANGLE_STRIP, 0, p.v.length / 4) }
      gl.depthMask(true)
    }
    gl.bindVertexArray(null)
  }
  S.quality = (taps) => { if (S.taps !== taps) { S.taps = taps; build(taps) } }
  S.picture = picture
  S.updateScreen = (cv) => { if (!S.tex.screen) S.tex.screen = picture(cv, { wrap: false, flip: true }); else { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, S.tex.screen); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D) } }
  /** Точка зала на экране: x, y в пикселях страницы, z > 0 если впереди */
  S.project = (cam, p) => { const m = cam.vp, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5) * S.w, (.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5) * S.h, w] }
  return S
}
