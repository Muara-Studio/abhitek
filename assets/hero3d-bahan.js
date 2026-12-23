// What the hero scene is made of: the worker's helmet (a 0.4 MB model) and, drawn in code, the yellow ABHITEK sticker,
// the silver NFC antenna under it, the dust and the lines to the system. hero3d.js puts them on stage.
import * as THREE from 'three'
import { GLTFLoader } from './three-0.187.0/GLTFLoader.min.js'

// The ABHITEK mark from assets/logo.svg (its 150-unit grid). The mark's own box: centre 75.05, 75.18; height 68.2.
export async function markPath() {
  const svg = await (await fetch(new URL('logo.svg', import.meta.url))).text()
  return new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('path').getAttribute('d')
}

// ---------- helmet ----------
// The worker's own helmet, cut from the film's scene and lightened (tools/film/helmet_worker.py). One unit is 0.1674 m
// of the film, the origin is the middle of the helmet at its rim, x points to the visor. The file also says where the
// sticker sits (`at`, a matrix with the sticker's size in it) and how the shell curves there (`bend`).
export const A = 1.06             // half its length
export async function helmet() {
  const { scene } = await new GLTFLoader().loadAsync(new URL('hero/helm.glb', import.meta.url).href)
  scene.updateMatrixWorld(true)
  const mesh = scene.getObjectByName('HELM'), at = scene.getObjectByName('STICKER')
  mesh.material.side = THREE.DoubleSide
  return { mesh, at: at.matrixWorld.clone(), bend: at.userData.bend }
}
// The sticker's radius in its own units.
export const STICKER_R = 0.14

// ---------- sticker and antenna ----------
// The ABHITEK sticker: yellow disc, black mark, the registration number set on an arc (refs/04).
export function stickerTexture(d, code = 'ABH30134') {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S
  const x = c.getContext('2d')
  x.fillStyle = '#F6C431'
  x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 2, 0, Math.PI * 2); x.fill()
  const sc = (S * 0.48) / 68.2
  x.save(); x.setTransform(sc, 0, 0, sc, S / 2 - 75.05 * sc, S * 0.53 - 75.18 * sc)
  x.fillStyle = '#0B0B0B'; x.fill(new Path2D(d), 'evenodd'); x.restore()
  x.fillStyle = '#0B0B0B'
  x.font = `600 ${Math.round(S * 0.105)}px "Plus Jakarta Sans", "Inter Variable", sans-serif`
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'
  const r = S * 0.335, span = 1.9, n = code.length
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * span
    x.save(); x.translate(S / 2 + r * Math.cos(a), S / 2 + r * Math.sin(a)); x.rotate(a + Math.PI / 2)
    x.fillText(code[i], 0, 0); x.restore()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
// The NFC antenna on its own, without the white film it is sold on: a spiral of nine turns, two bonding pads, the bridge
// between them and the chip, all as thin silver ribbons. In the sticker's plane, z out of the shell.
export function antenna() {
  const pos = [], nor = [], idx = [], D = STICKER_R * 1.97
  // A ribbon along a path: flat on top, with a soft shoulder on both sides (each entry: side, height, normal).
  const ribbon = (pts, w, h, z = 0) => {
    const c = 1 - Math.min(0.3, 1.6 * h / w), f = 2 * c - 1
    const cut = [[-1, 0, -0.94, 0.34], [-c, 0.85, -0.5, 0.87], [-f, 1, 0, 1], [f, 1, 0, 1], [c, 0.85, 0.5, 0.87], [1, 0, 0.94, 0.34]], n = cut.length
    pts.forEach(([x, y], i) => {
      const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(bx - ax, by - ay)
      const nx = -(by - ay) / l, ny = (bx - ax) / l, at = pos.length / 3
      for (const [s, up, ns, nz] of cut) { pos.push(x + nx * s * w / 2, y + ny * s * w / 2, z + up * h); nor.push(nx * ns, ny * ns, nz) }
      if (i) for (let q = at; q < at + n - 1; q++) idx.push(q - n, q, q + 1 - n, q + 1 - n, q, q + 1)
    })
  }
  // A pad: flat on top, then a soft shoulder.
  const disc = (cx, cy, r, h, z = 0) => {
    const at = pos.length / 3, n = 48, rings = [[0, h, 0, 1], [r - h * 1.6, h, 0, 1], [r - h * 0.6, h * 0.82, 0.5, 0.87], [r, 0, 0.94, 0.34]]
    rings.forEach(([q, up, ns, nz], k) => { for (let i = 0; i <= n; i++) {
      const c = Math.cos(i / n * Math.PI * 2), s = Math.sin(i / n * Math.PI * 2), v = at + k * (n + 1) + i
      pos.push(cx + c * q, cy + s * q, z + up); nor.push(c * ns, s * ns, nz)
      if (k && i) idx.push(v - n - 2, v - 1, v, v - n - 2, v, v - n - 1)
    } })
  }
  const turns = 9, steps = turns * 96, r0 = 0.4 * D, r1 = 0.245 * D, a0 = Math.PI * 1.5 - 0.06
  const spiral = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps, a = a0 - t * turns * Math.PI * 2, r = r0 + (r1 - r0) * t
    return [r * Math.cos(a), r * Math.sin(a)]
  })
  ribbon(spiral, 0.0128 * D, 0.0045 * D)
  const [ox, oy] = [spiral[0][0], spiral[0][1] - 0.012 * D], [ix, iy] = [-0.13 * D, -0.12 * D]
  // The bridge lifts over the turns from the inner pad to the outer one.
  ribbon(Array.from({ length: 25 }, (_, i) => {
    const t = i / 24, u = 1 - t
    return [u * u * ix + 2 * u * t * -0.02 * D + t * t * ox, u * u * iy + 2 * u * t * -0.2 * D + t * t * oy]
  }), 0.04 * D, 0.004 * D, 0.007 * D)
  disc(ix, iy, 0.055 * D, 0.009 * D)
  disc(ox, oy, 0.046 * D, 0.009 * D)
  // The inner end of the spiral runs in to the chip, and the chip to the inner pad.
  const [ex, ey] = spiral[steps]
  ribbon([[ex, ey], [ex, 0.02 * D], [0.045 * D, 0.02 * D]], 0.0128 * D, 0.0045 * D)
  ribbon([[ix, iy], [-0.08 * D, -0.02 * D], [-0.045 * D, 0.02 * D]], 0.0128 * D, 0.0045 * D)
  ribbon([[-0.05 * D, 0.02 * D], [0.05 * D, 0.02 * D]], 0.085 * D, 0.012 * D)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setIndex(idx)
  return g
}

// ---------- particles ----------
// The noise that eats the helmet and the silver away. A dust point leaves when the surface under it does.
export const NOISE = `float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float nz(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
 return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`
// Fixed random numbers, so every visit shows the same dust, and even points on a surface: a large face more often.
const dice = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
function scatter(geo, rnd) {
  const P = geo.attributes.position, I = geo.index, tri = new THREE.Triangle(), sum = [0]
  const face = (k) => tri.setFromAttributeAndIndices(P, I.getX(k * 3), I.getX(k * 3 + 1), I.getX(k * 3 + 2)).getArea()
  for (let k = 0; k < I.count / 3; k++) sum.push(sum[k] + face(k))
  return (p) => {
    const v = rnd() * sum[sum.length - 1]
    let lo = 0, hi = sum.length - 2
    while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m + 1] < v) lo = m + 1; else hi = m }
    face(lo)
    let a = rnd(), b = rnd()
    if (a + b > 1) { a = 1 - a; b = 1 - b }
    return p.copy(tri.a).multiplyScalar(1 - a - b).addScaledVector(tri.b, a).addScaledVector(tri.c, b)
  }
}
// Each point has two homes: a spot on the helmet shell (it starts there when the helmet dissolves) and an orbit
// round the chip in the sticker's plane (radius, angle, depth). The shader moves it from one to the other.
export function particles(count, shell) {
  const a = new Float32Array(count * 3), b = new Float32Array(count * 3), r = new Float32Array(count * 2)
  const p = new THREE.Vector3(), rnd = dice(7), spot = scatter(shell, rnd)
  for (let i = 0; i < count; i++) {
    spot(p).toArray(a, i * 3)
    // Most points ride close to the chip, so frames 5 and 6 show them; a loose few drift further out, some in depth.
    const rad = STICKER_R * 1.2 + Math.pow(rnd(), 1.5) * 0.62
    b.set([rad, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.24 * (0.25 + rad)], i * 3)
    r.set([rnd(), rnd()], i * 2)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(a, 3))
  g.setAttribute('aB', new THREE.BufferAttribute(b, 3))
  g.setAttribute('aR', new THREE.BufferAttribute(r, 2))
  return g
}
// The silver as flakes: a spot on the antenna, and a spot on one of the page's cards (which card, across, down) where
// the flake lands. Three out of four land on a card's edge, so the dust draws the cards before they show.
export const CARDS = 5
export function flakes(count, silver) {
  const a = new Float32Array(count * 3), t = new Float32Array(count * 3), r = new Float32Array(count * 4)
  const p = new THREE.Vector3(), rnd = dice(11), spot = scatter(silver, rnd)
  for (let i = 0; i < count; i++) {
    spot(p).toArray(a, i * 3)
    const u = rnd(), v = rnd(), edge = rnd() < 0.75, wide = rnd() < 0.7
    t.set([Math.floor(rnd() * CARDS), edge && !wide ? Math.round(u) : u, edge && wide ? Math.round(v) : v], i * 3)
    r.set([rnd(), rnd(), rnd(), rnd()], i * 4)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(a, 3))
  g.setAttribute('aT', new THREE.BufferAttribute(t, 3))
  g.setAttribute('aR', new THREE.BufferAttribute(r, 4))
  return g
}

// ---------- lines to the system ----------
// Six traces leave the chip, bend once at 45 degrees and run to the edge of the frame (storyboard frame 6). In the
// sticker's plane; `along` is the distance along each trace from 0 at the chip to 1 at its far end.
export function traces(width = 0.0022) {
  const pos = [], along = [], seed = []
  const paths = [[1, 1], [1, 0], [1, -1], [-1, 1], [-1, 0], [-1, -1]]
  const r0 = STICKER_R * 1.08, lift = 0.2
  paths.forEach(([sx, sy], k) => {
    const start = [sx * r0 * Math.cos(0.7 * Math.abs(sy)), sy * r0 * Math.sin(0.7)]
    const bend = [start[0] + sx * (lift - Math.abs(start[1])), sy * lift]
    const pts = sy === 0 ? [start, [sx * 3.4, 0]] : [start, bend, [sx * 3.4, bend[1]]]
    const seg = []
    for (let i = 0; i < pts.length - 1; i++) seg.push(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]))
    const total = seg.reduce((m, v) => m + v, 0)
    let run = 0
    for (let i = 0; i < pts.length - 1; i++) {
      // WebGL draws lines one pixel wide, too faint here, so each trace is a thin ribbon of quads instead.
      const steps = Math.max(2, Math.round(seg[i] * 40)), dx = (pts[i + 1][0] - pts[i][0]) / seg[i], dy = (pts[i + 1][1] - pts[i][1]) / seg[i]
      const nx = -dy * width / 2, ny = dx * width / 2
      for (let j = 0; j < steps; j++) {
        const t0 = j / steps, t1 = (j + 1) / steps
        for (const [t, side] of [[t0, -1], [t1, -1], [t1, 1], [t0, -1], [t1, 1], [t0, 1]]) {
          pos.push(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t + nx * side, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t + ny * side, 0)
          along.push((run + seg[i] * t) / total)
          seed.push(k / paths.length)
        }
      }
      run += seg[i]
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aD', new THREE.Float32BufferAttribute(along, 1))
  g.setAttribute('aK', new THREE.Float32BufferAttribute(seed, 1))
  return g
}
