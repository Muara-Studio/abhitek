// The loader: cream metaball beads on a dark ground and a 0 to 100% counter that follows real loading. At 100% the
// beads melt into the ABHITEK mark, then the screen lifts away. Shown once per visit (sessionStorage), never without
// JavaScript, and never past the hard cap in the head script (build.mjs).
// The bead motion is the Metaball Loader by Louis Studios (21st.dev, MIT; see NOTICES.md), ported from its React
// component to plain WebGL. The progress, the logo morph and the exit are ABHITEK's own.

const LOOP = 12, LAPS = 2.5, CROWD = 0.12, CROWD_LAPS = 0.5, CROWD_AT = -1.96, TAU = Math.PI * 2
const RING = { x: 0.0115, y: -0.0004, a: 0.9542, b: 0.5154, tilt: -0.7719 }
const RING_RMS = Math.sqrt((RING.a * RING.a + RING.b * RING.b) / 2)
const VIEW = 1.25, SWELL = 0.57, OVERLAP = 0.04, CUSHION = 0.04
// prettier-ignore
const START = [
  -2.8303, -0.0083, 0.2219, 1.0739, -0.3467, 0.14,
  -2.0853,  0.0182, 0.2663, 1.1087,  0.0849, 0.1417,
  -1.3366, -0.0178, 0.2831, 1.0344,  0.3093, 0.2817,
  -0.5366,  0.0082, 0.2022, 1.2797,  0.9439, 0.1433,
   0.3029, -0.001,  0.1912, 1.436,  -0.4578, 0.135,
   1.0609, -0.0002, 0.2401, 1.1389, -0.3306, 0.1183,
   1.7501, -0.002,  0.2661, 1.1877,  0.0899, 0.1317,
   2.5108,  0.0052, 0.242,  1.1876,  0.0444, 0.1383,
]
const N = START.length / 6
const pathSpeed = (th) => Math.hypot(RING.a * Math.sin(th), RING.b * Math.cos(th)) / RING_RMS
function wave(at0, mean, amp, k, flip) {
  const c = Math.max(amp, Math.abs(at0 - mean) * 1.05)
  const s = Math.asin(Math.max(-1, Math.min(1, (at0 - mean) / c)))
  return { m: mean, c, k, p: flip ? Math.PI - s : s }
}
const waveAt = (w, ph) => w.m + w.c * Math.sin(w.k * ph + w.p)
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const BEADS = (() => {
  const r = rng(7), out = []
  for (let i = 0; i < N; i++) {
    const [th, rho, size, aspect, turn, neck] = START.slice(i * 6, i * 6 + 6)
    const drift = [1, 2, 3].map((k) => ({ a: (0.01 + r() * 0.02) / k, k, p: r() * TAU }))
    let u = th
    for (let n = 0; n < 24; n++) u -= (u + CROWD * Math.sin(u - CROWD_AT) - th) / (1 + CROWD * Math.cos(u - CROWD_AT))
    out.push({
      th: u, base: size / Math.pow(pathSpeed(th), SWELL), drift,
      rho: wave(rho, 0, 0.012, 1 + Math.floor(r() * 2), r() < 0.5),
      breath: wave(1, 1, 0.05, 1 + Math.floor(r() * 3), r() < 0.5),
      aspect: wave(aspect, Math.max(1.08, (aspect + 1.02) / 2), 0.06, 1 + Math.floor(r() * 2), r() < 0.5),
      turn: wave(turn, 0, 0.15, 1, r() < 0.5),
      neck: wave(neck, Math.max(0.15, (neck + 0.12) / 2), 0.035, 1 + Math.floor(r() * 3), r() < 0.5),
    })
  }
  return out
})()
const ORDER = BEADS.map((b, i) => [b.th, i]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
const TH = new Float64Array(N), SIZE = new Float64Array(N), ASP = new Float64Array(N), TURN = new Float64Array(N), RHO = new Float64Array(N)

function solveBeads(t, pos, rad, neck) {
  const ph = (TAU * (((t % LOOP) + LOOP) % LOOP)) / LOOP
  const tilt = RING.tilt + ph / 2, ct = Math.cos(tilt), st = Math.sin(tilt)
  for (let i = 0; i < N; i++) {
    const b = BEADS[i]
    let u = b.th + LAPS * ph
    for (const d of b.drift) u += d.a * (Math.sin(d.k * ph + d.p) - Math.sin(d.p))
    TH[i] = u + CROWD * Math.sin(u - CROWD_AT - CROWD_LAPS * ph)
    SIZE[i] = b.base * waveAt(b.breath, ph)
    ASP[i] = Math.max(1, waveAt(b.aspect, ph))
    TURN[i] = waveAt(b.turn, ph)
    RHO[i] = waveAt(b.rho, ph)
  }
  const reach = (k, th) => {
    const s = SIZE[k] * Math.pow(pathSpeed(th), SWELL), c = Math.cos(TURN[k]), sn = Math.sin(TURN[k])
    return s / Math.hypot(c / Math.sqrt(ASP[k]), sn * Math.sqrt(ASP[k]))
  }
  for (let pass = 0; pass < 4; pass++) {
    for (let n = 0; n < N; n++) {
      const i = ORDER[n], j = ORDER[(n + 1) % N], wrap = n === N - 1 ? TAU : 0
      const tj = TH[j] + wrap + Math.round((TH[i] - TH[j] - wrap) / TAU) * TAU
      const dx = (RING.a + RHO[j]) * Math.cos(tj) - (RING.a + RHO[i]) * Math.cos(TH[i])
      const dy = (RING.b + RHO[j]) * Math.sin(tj) - (RING.b + RHO[i]) * Math.sin(TH[i])
      const deficit = reach(i, TH[i]) + reach(j, tj) - OVERLAP - Math.hypot(dx, dy)
      if (deficit <= -CUSHION) continue
      const push = deficit >= CUSHION ? deficit : ((deficit + CUSHION) ** 2) / (4 * CUSHION)
      const dth = push / (RING_RMS * pathSpeed((TH[i] + tj) / 2)) / 2
      TH[i] -= dth; TH[j] += dth
    }
  }
  for (let i = 0; i < N; i++) {
    const th = TH[i], lx = (RING.a + RHO[i]) * Math.cos(th), ly = (RING.b + RHO[i]) * Math.sin(th)
    const tx = -RING.a * Math.sin(th), ty = RING.b * Math.cos(th)
    const size = SIZE[i] * Math.pow(pathSpeed(th), SWELL)
    const ang = Math.atan2(st * tx + ct * ty, ct * tx - st * ty) + TURN[i]
    pos[i * 4] = RING.x + ct * lx - st * ly; pos[i * 4 + 1] = RING.y + st * lx + ct * ly
    pos[i * 4 + 2] = Math.cos(ang); pos[i * 4 + 3] = Math.sin(ang)
    rad[i * 2] = size * Math.sqrt(ASP[i]); rad[i * 2 + 1] = size / Math.sqrt(ASP[i])
    neck[i] = waveAt(BEADS[i].neck, ph)
  }
}

// The mark as a signed distance field, made once from assets/logo.svg: the shader melts the beads into it.
// Scene units; the canvas spans 2 * VIEW. LOGO_H is the mark's height, SDF_S the side of the square the field covers.
const SDF = 512, SDF_S = 1.8, LOGO_H = 1.42, RANGE = 48
async function logoField() {
  const svg = await (await fetch(new URL('logo.svg', import.meta.url))).text()
  const d = new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('path')?.getAttribute('d')
  if (!d) throw new Error('logo path')
  // The mark's box in the logo's own 150-unit grid.
  const cx = 75.05, cy = 75.18, h = 68.2
  const c = document.createElement('canvas')
  c.width = c.height = SDF
  const x = c.getContext('2d', { willReadFrequently: true })
  const sc = (LOGO_H / h) * (SDF / SDF_S)
  x.setTransform(sc, 0, 0, sc, SDF / 2 - cx * sc, SDF / 2 - cy * sc)
  x.fill(new Path2D(d), 'evenodd')
  const a = x.getImageData(0, 0, SDF, SDF).data
  const inside = new Uint8Array(SDF * SDF)
  for (let i = 0; i < inside.length; i++) inside[i] = a[i * 4 + 3] > 127 ? 1 : 0
  const toIn = edt(inside, 1), toOut = edt(inside, 0)
  const out = new Uint8Array(SDF * SDF)
  for (let i = 0; i < out.length; i++) {
    const s = inside[i] ? -(Math.sqrt(toOut[i]) - 0.5) : Math.sqrt(toIn[i]) - 0.5
    out[i] = Math.max(0, Math.min(255, Math.round((0.5 + s / (2 * RANGE)) * 255)))
  }
  return out
}
// Squared distance from every pixel to the nearest pixel whose value is `want` (Felzenszwalb and Huttenlocher).
function edt(grid, want) {
  const n = SDF, INF = 1e20, g = new Float64Array(n * n), f = new Float64Array(n), dd = new Float64Array(n)
  const v = new Int32Array(n), z = new Float64Array(n + 1)
  for (let i = 0; i < g.length; i++) g[i] = grid[i] === want ? 0 : INF
  const pass = (at) => {
    let k = 0
    v[0] = 0; z[0] = -INF; z[1] = INF
    for (let q = 1; q < n; q++) {
      const at0 = (j) => (f[q] + q * q - (f[v[j]] + v[j] * v[j])) / (2 * q - 2 * v[j])
      let s = at0(k)
      while (s <= z[k]) s = at0(--k)
      k++; v[k] = q; z[k] = s; z[k + 1] = INF
    }
    k = 0
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; dd[q] = (q - v[k]) ** 2 + f[v[k]] }
    for (let q = 0; q < n; q++) g[at(q)] = dd[q]
  }
  for (let col = 0; col < n; col++) { for (let r = 0; r < n; r++) f[r] = g[r * n + col]; pass((r) => r * n + col) }
  for (let row = 0; row < n; row++) { for (let c = 0; c < n; c++) f[c] = g[row * n + c]; pass((c) => row * n + c) }
  return g
}

const VERT = 'attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.0,1.0);}'
const frag = (der) => `${der ? '#extension GL_OES_standard_derivatives : enable\n' : ''}precision highp float;
uniform vec2 uRes;uniform vec4 uBead[${N}];uniform vec2 uAxis[${N}];uniform float uNeck[${N}];uniform vec3 uColor;
uniform sampler2D uLogo;uniform float uMorph;
float ellipse(vec2 p,vec4 b,vec2 r){vec2 d=p-b.xy;vec2 q=vec2(b.z*d.x+b.w*d.y,-b.w*d.x+b.z*d.y);
float k0=length(q/r);float k1=length(q/(r*r));return k0*(k0-1.0)/max(k1,1e-5);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.0)/k;return min(a,b)-h*h*k*0.25;}
void main(){float unit=${VIEW.toFixed(4)}/(0.5*uRes.y);vec2 p=(gl_FragCoord.xy-0.5*uRes)*unit;p.y=-p.y;
float d=ellipse(p,uBead[0],uAxis[0]);
for(int i=1;i<${N};i++)d=smin(d,ellipse(p,uBead[i],uAxis[i]),uNeck[i]);
vec2 uv=p/${SDF_S.toFixed(4)}+0.5;
float l=(texture2D(uLogo,clamp(uv,0.0,1.0)).r-0.5)*${((2 * RANGE * SDF_S) / SDF).toFixed(5)};
float e=uMorph;
d=smin(d+e*0.42,l+(1.0-e)*0.3,0.16*(1.0-abs(2.0*e-1.0))+0.001);
${der ? 'float w=max(length(vec2(dFdx(d),dFdy(d))),1e-6);' : 'float w=unit;'}
float a=clamp(0.5-d/w,0.0,1.0);gl_FragColor=vec4(uColor*a,a);}`

function compile(gl, type, src) {
  const s = gl.createShader(type)
  gl.shaderSource(s, src)
  gl.compileShader(s)
  return s
}

const root = document.documentElement
const box = document.querySelector('.pemuat')
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
if (box && root.classList.contains('memuat')) run()

async function run() {
  try { sessionStorage.setItem('abhitek.pemuat', '1') } catch {}
  const num = box.querySelector('.pemuat-n b')
  const canvas = box.querySelector('canvas')
  // What "loaded" means: the document, the fonts, every file of the page, and the 3D hero when the page has one.
  const jobs = [
    new Promise((r) => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r, { once: true }) : r())),
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }))),
  ]
  if (document.querySelector('[data-hero3d]')) jobs.push(new Promise((r) => document.addEventListener('abhitek:hero-siap', r, { once: true })))
  let done = 0
  for (const j of jobs) j.then(() => done++)

  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false })
  let draw = () => {}
  if (gl) {
    try { draw = await setup(gl, canvas) } catch { draw = () => {} }
  }

  let shown = 0, last = performance.now(), t0 = last, morphAt = 0, leaving = false
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const all = done >= jobs.length
    // The counter never runs ahead of the work: it creeps toward the next finished step and jumps when one lands.
    const goal = all ? 100 : ((done + 0.85) / jobs.length) * 100
    shown += (goal - shown) * (1 - Math.exp(-dt * (all ? 7 : 1.6)))
    if (all && shown > 99.5) shown = 100
    if (num.textContent !== String(Math.floor(shown))) num.textContent = Math.floor(shown)
    if (shown === 100 && !morphAt) morphAt = now
    const m = morphAt ? Math.min(1, (now - morphAt) / (reduce ? 1 : 1100)) : 0
    const e = m < 0.5 ? 4 * m * m * m : 1 - (-2 * m + 2) ** 3 / 2
    draw(reduce ? 0 : (now - t0) / 1000, reduce ? 1 : e)
    if (m === 1 && !leaving && now - morphAt > (reduce ? 150 : 1450)) { leaving = true; leave(gl) }
    if (!leaving) requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

async function setup(gl, canvas) {
  const der = !!gl.getExtension('OES_standard_derivatives')
  const field = await logoField()
  const prog = gl.createProgram()
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT))
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, frag(der)))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('loader shader')
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'aPos')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, SDF, SDF, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, field)
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
  const u = (n) => gl.getUniformLocation(prog, n)
  const [uRes, uBead, uAxis, uNeck, uColor, uMorph] = ['uRes', 'uBead', 'uAxis', 'uNeck', 'uColor', 'uMorph'].map(u)
  gl.uniform1i(u('uLogo'), 0)
  const ink = getComputedStyle(box).color.match(/[\d.]+/g).slice(0, 3).map((x) => x / 255)
  gl.uniform3f(uColor, ...ink)
  gl.clearColor(0, 0, 0, 0)
  const pos = new Float32Array(N * 4), rad = new Float32Array(N * 2), neck = new Float32Array(N)
  let px = 0
  const size = () => {
    const s = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2))
    if (s === px || !s) return
    px = canvas.width = canvas.height = s
    gl.viewport(0, 0, s, s)
    gl.uniform2f(uRes, s, s)
  }
  return (t, e) => {
    size()
    solveBeads(t, pos, rad, neck)
    // As the mark forms, the ring gathers to the middle and the beads thin out.
    const pull = 1 - 0.55 * e, thin = 1 - 0.35 * e
    for (let i = 0; i < N; i++) { pos[i * 4] *= pull; pos[i * 4 + 1] *= pull; rad[i * 2] *= thin; rad[i * 2 + 1] *= thin }
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform4fv(uBead, pos)
    gl.uniform2fv(uAxis, rad)
    gl.uniform1fv(uNeck, neck)
    gl.uniform1f(uMorph, e)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

function leave(gl) {
  const end = () => {
    root.classList.remove('memuat')
    box.remove()
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    document.dispatchEvent(new Event('abhitek:pemuat-selesai'))
  }
  box.classList.add('keluar')
  // The lift is a CSS transition; the timer covers a tab in the background, where transitionend may not fire.
  box.addEventListener('transitionend', (ev) => ev.target === box && end(), { once: true })
  setTimeout(() => box.isConnected && end(), 1400)
}
