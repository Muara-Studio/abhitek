// The home hero: six frames on one scroll track (Thomas's storyboard, 22 Dec 2026). A rope access worker hangs on
// the side of a tank at golden hour; the camera pushes in to his helmet and its sticker (frames 1 to 3: a film rendered
// in Blender, see hero3d-film.js). From the sticker on, three.js draws: the helmet dissolves into particles until only
// the ABHITEK sticker is left, the sticker peels open on the silver NFC antenna, the camera goes in until the silver
// fills the screen, and the silver breaks into flakes while lines run from it to the system. Past frame 6 the next
// section rises under the stage and the flakes land on its cards.
// One value, the scroll position of the track, drives it all. Without WebGL the hero is frame 1's still and words.
import * as THREE from 'three'
import { A, CARDS, NOISE, STICKER_R, antenna, flakes, helmet, markPath, particles, stickerTexture, traces } from './hero3d-bahan.js'
import { FILM_SEG, film } from './hero3d-film.js'

const sec = document.querySelector('[data-hero3d]')
const canvas = sec?.querySelector('.h3-canvas')
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const phone = matchMedia('(max-width: 760px)').matches
const FRAMES = 6
// The last part of the pinned scroll, in screens: the silver pours into the next section (styles.css adds it to 560svh).
const TAIL = 1.15
// "Skip animation" (owner, 24 Dec 2026) opens on frame 4 with the whole sticker and its logo, holds it, then the sticker
// comes off by itself and the story rests where the chip lies open: from and to on the path (3 is frame 4), seconds.
const SKIP = { from: 3, to: 3.7, hold: 1.5, play: 2.4 }
// The scene's unit is 0.135 m on a real worker (his helmet is about two units long).
const K = 1 / 0.135
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const ready = () => document.dispatchEvent(new Event('abhitek:hero-siap'))
const tallNow = () => sec.clientWidth / innerHeight < 0.9
const filmCanvas = sec?.querySelector('.h3-film')
let F = filmCanvas && film(filmCanvas, tallNow())

// The menu waits outside the screen (html.menu-nanti, set in the head of the home page) until step 03 of 06 (owner, 24 Dec 2026).
const menu = (on) => document.documentElement.classList.toggle('menu-nanti', !on)

// Without WebGL: frame 1's still under the words, and no scroll story.
const still = () => {
  sec.classList.remove('h3-live')
  menu(true)
  ;(F ? F.ready.then(() => { F.draw(0); sec.classList.add('h3-ready') }) : Promise.resolve()).catch(() => {}).finally(ready)
}
if (sec && canvas) start().catch(still)

// A small studio for reflections: a grey room with three soft boxes (RoomEnvironment is not vendored).
function studio() {
  const s = new THREE.Scene()
  s.add(new THREE.Mesh(new THREE.BoxGeometry(12, 7, 12), new THREE.MeshBasicMaterial({ color: 0x34363b, side: THREE.BackSide })))
  for (const [w, h, p, k] of [[5, 1.6, [0.5, 3.4, 0.5], 7], [1.4, 3.4, [5.6, 0.6, 2.4], 4.5], [1.2, 3, [-5.7, 0.2, -2], 2.2], [4, 1.1, [0, -1.6, 5.8], 1.4]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 0.98, k * 0.95), side: THREE.DoubleSide }))
    m.position.set(...p)
    m.lookAt(0, 0, 0)
    s.add(m)
  }
  return s
}

async function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.75))
  renderer.toneMapping = THREE.NeutralToneMapping
  const scene = new THREE.Scene()
  const pm = new THREE.PMREMGenerator(renderer)
  scene.environment = pm.fromScene(studio(), 0.04).texture
  scene.environmentIntensity = 0.85
  pm.dispose()
  const key = new THREE.DirectionalLight(0xfff3e3, 2.2)
  key.position.set(3, 5, 4)
  const rim = new THREE.DirectionalLight(0xd5e3ff, 1.5)
  rim.position.set(-4, 2.5, -3)
  const sky = new THREE.HemisphereLight(0xd6e4f2, 0x3a3833, 0.45)
  scene.add(key, rim, sky)
  // The film's last still is lit by a low warm sun. On the hand-over three.js lights the helmet the same way (matched
  // to the still's sticker and shell colours), then turns back to this studio light while the ground goes dark.
  const LIT = { at: key.position.clone(), key: key.color.clone(), sky: sky.color.clone(), ground: sky.groundColor.clone() }
  const SUN = { at: new THREE.Vector3(-6.6, 0.3, 2.4), key: new THREE.Color().setRGB(1, 0.62, 0.36), sky: new THREE.Color().setRGB(1, 0.5, 0.45), ground: new THREE.Color().setRGB(0.25, 0.2, 0.18) }
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 200)
  // A soft light that rides with the camera, up and to the left, for the close frames on the sticker and the chip.
  const fill = new THREE.PointLight(0xfff6ea, 0, 0, 0)
  fill.position.set(-0.5, 0.6, 0.2)
  camera.add(fill)
  scene.add(camera)

  // ---------- the helmet and the sticker rig ----------
  const H = await helmet()
  scene.add(H.mesh)
  // Frame 1 looks at the worker's knees and the wall beside him, frame 2 at the middle of the helmet.
  const T0 = new THREE.Vector3(3.3, -4.95, 0), HC = new THREE.Vector3(0, 0.3, 0)
  // The sticker's own space: x forward along the helmet, y up, z out of the shell, q its size on the helmet.
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), S = new THREE.Vector3().setFromMatrixPosition(H.at)
  H.at.extractBasis(X, Y, Z)
  const q = X.length()
  for (const v of [X, Y, Z]) v.normalize()
  const rig = new THREE.Group()
  rig.matrix.copy(H.at)
  rig.matrixAutoUpdate = false
  scene.add(rig)
  const W = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(H.at)

  const U = {
    uTime: { value: 0 }, uDis: { value: 0 }, uMix: { value: 0 }, uAlpha: { value: 0 }, uCurve: { value: 1 }, uPeel: { value: 0 },
    uDraw: { value: 0 }, uS: { value: S }, uBasis: { value: new THREE.Matrix3().setFromMatrix4(H.at) },
    uSun: { value: 0 }, uBend: { value: new THREE.Vector3(...H.bend) }, uQ: { value: q },
    uPix: { value: 1 }, uFade: { value: 1 }, uBreak: { value: 0 }, uPour: { value: 0 }, uGone: { value: 0 }, uView: { value: new THREE.Vector2(1, 1) }, uInk: { value: 0 },
    uCard: { value: Array.from({ length: CARDS }, () => new THREE.Vector4()) },
  }
  // The helmet dissolves from the far side toward the sticker, with a thin yellow edge where it burns away.
  {
    H.mesh.material.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uDis: U.uDis, uS: U.uS, uSun: U.uSun })
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDP = (modelMatrix * vec4(position, 1.0)).xyz;')
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uDis, uSun; uniform vec3 uS; varying vec3 vDP;
${NOISE}`)
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.333))), 0.1 * uSun) + vec3(0.0, 0.0, 0.07 * uSun);\nif (!gl_FrontFacing) diffuseColor.rgb *= 0.1;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float dv = 0.8 * clamp(distance(vDP, uS) / 2.2, 0.0, 1.0) + 0.2 * nz(vDP * 38.0);
if (dv > 1.0 - uDis) discard;
totalEmissiveRadiance += vec3(1.0, 0.72, 0.16) * 1.8 * (1.0 - smoothstep(0.0, 0.012, 1.0 - uDis - dv)) * step(0.001, uDis);`)
    }
  }

  // The sticker and the inlay under it. Both follow the curve of the shell until the helmet is gone, then lie flat.
  const [d] = await Promise.all([markPath(), document.fonts?.load('600 100px "Plus Jakarta Sans"')])
  const bend = (extra = '') => (sh) => {
    Object.assign(sh.uniforms, { uCurve: U.uCurve, uBend: U.uBend, uPeel: U.uPeel, uFade: U.uFade, uSun: U.uSun })
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uCurve; uniform vec3 uBend; uniform float uPeel;')
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
${extra ? `vec2 pd = normalize(vec2(0.8, -0.6)); float ps = dot(position.xy, pd); float rc = 0.032;
float pL = mix(${STICKER_R.toFixed(3)} + 0.002, -${STICKER_R.toFixed(3)} - 3.1416 * rc - 0.01, uPeel); float pa = max(ps - pL, 0.0) / rc;
if (ps > pL) objectNormal = pa < 3.1416 ? vec3(-sin(pa) * pd, cos(pa)) : vec3(0.0, 0.0, -1.0);` : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
transformed.z -= uCurve * dot(uBend, vec3(position.x * position.x, position.x * position.y, position.y * position.y));
${extra ? `if (ps > pL) { float ns = pa < 3.1416 ? pL + rc * sin(pa) : pL - (ps - pL - 3.1416 * rc);
transformed.xy = position.xy - ps * pd + ns * pd; transformed.z += pa < 3.1416 ? rc * (1.0 - cos(pa)) : 2.0 * rc; }` : ''}`)
    if (extra) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFade, uSun;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.b += 0.07 * uSun * diffuseColor.r;\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(0.5, 0.32, 0.03);\ndiffuseColor.a *= uFade;')
  }
  // Where the silver breaks first: the spot the camera went in to.
  const EAT = `${NOISE}
float eat(vec3 q){ return 0.6 * clamp(distance(q.xy, vec2(0.01, -0.06)) / 0.19, 0.0, 1.0) + 0.38 * nz(q * 760.0); }`
  const silver = antenna()
  const chipMat = new THREE.MeshPhysicalMaterial({ color: 0xe6e9ed, metalness: 0.86, roughness: 0.24, envMapIntensity: 3, emissive: 0xaeb4bd, emissiveIntensity: 0.16 })
  chipMat.onBeforeCompile = (sh) => {
    bend()(sh)
    sh.uniforms.uBreak = U.uBreak
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSP = position;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uBreak; varying vec3 vSP;\n${EAT}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor += 0.07 * (nz(vSP * vec3(700.0, 5200.0, 700.0)) - 0.5);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float ev = eat(vSP) - uBreak; if (ev < 0.0) discard;
totalEmissiveRadiance += vec3(0.9, 0.95, 1.0) * (1.0 - smoothstep(0.0, 0.03, ev)) * step(0.001, uBreak);`)
  }
  const chip = new THREE.Mesh(silver, chipMat)
  chip.position.z = 0.0015
  const stickMat = new THREE.MeshPhysicalMaterial({ map: stickerTexture(d), roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, side: THREE.DoubleSide, transparent: true, alphaTest: 0.02 })
  stickMat.onBeforeCompile = bend('peel')
  // One pass, so gl_FrontFacing is true only on the printed face (the two-pass transparent path flips it for the back).
  stickMat.forceSinglePass = true
  const sticker = new THREE.Mesh(new THREE.PlaneGeometry(STICKER_R * 2, STICKER_R * 2, 48, 48), stickMat)
  sticker.position.z = 0.0068
  rig.add(chip, sticker)

  // ---------- particles and lines ----------
  const dots = new THREE.Points(particles(phone ? 900 : 2200, H.mesh.geometry), new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aB; attribute vec2 aR; uniform float uTime, uDis, uMix, uAlpha, uPix, uQ; uniform vec3 uS; uniform mat3 uBasis;
varying float vA; varying float vY;
void main(){
  float dv = 0.8 * clamp(distance(position, uS) / 2.2, 0.0, 1.0) + 0.2 * aR.x;
  float life = max(uDis - (1.0 - dv), 0.0);
  vec3 out1 = normalize(position - vec3(0.0, 0.2, 0.0));
  vec3 a = position + out1 * life * (0.35 + aR.y * 0.5) + vec3(0.0, life * 0.15, 0.0);
  float ang = aB.y + uTime * 0.12 / (aB.x + 0.12);
  vec3 b = uS + uBasis * vec3(cos(ang) * aB.x, sin(ang) * aB.x * 0.94, aB.z + sin(uTime * 0.8 + aR.y * 6.283) * 0.012);
  float m = smoothstep(aR.y * 0.45, aR.y * 0.45 + 0.55, uMix);
  vec4 mv = modelViewMatrix * vec4(mix(a, b, m), 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uPix * (0.6 + aR.x * 1.1) * 3.4 * mix(1.0, uQ, m) / -mv.z, 1.6 * uPix, 10.0 * uPix);
  vA = uAlpha * (0.35 + 0.65 * aR.y) * max(smoothstep(0.0, 0.03, life) * (1.0 - 0.6 * smoothstep(0.2, 0.6, life)), m) * (0.75 + 0.25 * sin(uTime * 2.0 + aR.x * 40.0));
  vY = step(0.82, aR.x);
}`,
    fragmentShader: `varying float vA; varying float vY;
void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.1, r) * vA; if (a < 0.01) discard;
  gl_FragColor = vec4(mix(vec3(0.93, 0.92, 0.89), vec3(0.97, 0.77, 0.19), vY), a * 0.8); }`,
  }))
  dots.frustumCulled = false
  scene.add(dots)
  // The silver as flakes. While it breaks they hang where the antenna was; on the way out (uPour) each one drops, in
  // screen space, to its place on a card of the next section, whose boxes come in as uCard (centre and half size).
  const dust = new THREE.Points(flakes(phone ? 5000 : 12000, silver), new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: `attribute vec3 aT; attribute vec4 aR; uniform float uTime, uBreak, uPour, uGone, uPix; uniform vec2 uView; uniform vec4 uCard[${CARDS}];
varying float vA, vG, vR;
${EAT}
void main(){
  float life = uBreak - eat(position), t = smoothstep(0.0, 0.6, life), far = step(0.86, aR.w);
  float g = uTime * (0.3 + aR.z * 0.5) + aR.x * 6.283;
  vec3 q = position + t * vec3(cos(g), sin(g * 1.13), 0.0) * (0.0025 + 0.02 * aR.y * aR.y + 0.09 * far * aR.y);
  q.z += t * (0.004 + 0.05 * aR.x * aR.x + 0.16 * far * aR.z);
  vec4 c = projectionMatrix * modelViewMatrix * vec4(q, 1.0);
  vec2 a = c.xy / c.w;
  vec4 card = uCard[int(aT.x + 0.5)];
  // The same round corners as the cards (8 px).
  vec2 hp = card.zw * uView * 0.5, o = (aT.yz * 2.0 - 1.0) * hp, cc = abs(o) - hp + 8.0;
  if (min(cc.x, cc.y) > 0.0 && length(cc) > 8.0) o = sign(o) * (hp - 8.0 + normalize(cc) * 8.0);
  vec2 b = card.xy + o / uView * 2.0;
  float m = smoothstep(aR.y * 0.4, aR.y * 0.4 + 0.6, uPour);
  vec2 k = mix(a, b, 0.4) + vec2((aR.z - 0.5) * 0.9, 0.1 + 0.35 * aR.x);
  vec2 s = mix(mix(a, k, m), mix(k, b, m), m) + 0.02 * sin(g * 2.0 + vec2(0.0, 1.6)) * m * (1.0 - m) * 4.0;
  gl_Position = vec4(s, 0.0, 1.0);
  float near = clamp(uPix * (0.5 + aR.x) * 2.6 / c.w, 1.5 * uPix, 9.0 * uPix);
  gl_PointSize = mix(near, uPix * (1.6 + 1.6 * aR.x), m);
  vA = step(0.0, life) * step(0.0001, uBreak) * (1.0 - uGone);
  vG = 0.42 + 0.58 * pow(abs(sin(g * 1.7 + aR.z * 9.0)), 3.0);
  vR = g;
}`,
    // A flake is a thin oval that turns; how it faces the light sets how bright it is.
    fragmentShader: `uniform float uInk; varying float vA, vG, vR;
void main(){ vec2 d = gl_PointCoord - 0.5; d = mat2(cos(vR), -sin(vR), sin(vR), cos(vR)) * d; d.y *= 1.25 + 0.75 * sin(vR * 1.3);
  float a = vA * smoothstep(0.5, 0.3, length(d)); if (a < 0.01) discard;
  gl_FragColor = vec4(vec3(0.93, 0.945, 0.96) * mix(vG, 0.3 + 0.35 * vG, uInk), a); }`,
  }))
  dust.frustumCulled = false
  dust.renderOrder = 2
  rig.add(dust)
  const lines = new THREE.Mesh(traces(), new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aD; attribute float aK; varying float vD; varying float vK; void main(){ vD = aD; vK = aK; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uDraw, uTime, uPour; varying float vD; varying float vK;
void main(){ if (vD > uDraw) discard; float q = fract(vD * 1.4 - uTime * 0.22 + vK * 0.37) - 0.5;
  float a = (0.3 + 0.9 * exp(-q * q * 900.0)) * (1.0 - smoothstep(0.55, 1.0, vD)) * smoothstep(0.0, 0.02, vD) * (1.0 - smoothstep(0.0, 0.25, uPour));
  gl_FragColor = vec4(vec3(0.93, 0.92, 0.89), a); }`,
  }))
  lines.matrixAutoUpdate = false
  lines.frustumCulled = false
  rig.add(lines)

  // ---------- the path through the six frames ----------
  const ground = sec.querySelector('.h3-ground'), bg = sec.querySelector('.h3-bg'), copy = sec.querySelector('.h3-copy')
  const says = [...sec.querySelectorAll('.h3-say')]
  const num = sec.querySelector('.h3-n b'), bars = [...sec.querySelectorAll('.h3-bar i')]
  const UP = new THREE.Vector3(0, 1, 0), TAN15 = Math.tan(Math.PI / 12)
  // Frame 1 looks up at the worker from his right side, along the tank wall; frame 2 looks square at the right flank
  // of the helmet. The film (tools/film) was rendered along exactly this path: change it and render the film again.
  const dir0 = new THREE.Vector3(-0.42, -0.2, 1).normalize(), dir = new THREE.Vector3(0.12, -0.02, 1).normalize()
  let keys = [], anchors = [], dist = 1, dist0 = 1
  const layout = () => {
    const w = sec.clientWidth, h = innerHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    U.uView.value.set(w, h)
    U.uPix.value = renderer.getPixelRatio() * h / 900
    const tall = w / h < 0.9
    // Frame 1 fits the worker and his boots on the wall; frame 2 shows the helmet at this share of the screen width.
    const tan = Math.tan(THREE.MathUtils.degToRad(15)), share = tall ? 0.86 : 0.46
    dist = 2.1 * A / (share * 2 * tan * camera.aspect)
    // The worker needs 1.8 m of height and 1.1 m of width, from his back to the boot on the wall.
    dist0 = (tall ? 1.12 : 1) * Math.max((1.8 * K) / (0.8 * 2 * tan), (1.1 * K) / ((tall ? 0.92 : 0.55) * 2 * tan * camera.aspect))
    const a2 = tall ? [0.5, 0.4] : [0.62, 0.44]
    anchors = [tall ? [0.6, 0.42] : [0.6, 0.5], a2, tall ? [0.5, 0.42] : [0.58, 0.46], ...Array(3).fill(tall ? [0.5, 0.4] : [0.5, 0.45])]
    keys = [
      null, // frame 1 to 2 is a push-in, see frame()
      [HC.clone().addScaledVector(dir, dist), HC, UP],
      [tall ? W(0.35, 0.055, 1.3) : W(0.26, 0.04, 1.0), W(tall ? 0 : -0.04, 0, 0), UP.clone().add(Y).normalize()],
      [W(0, 0, 1.5), W(0, 0, 0), Y],
      // Right in on the silver, from low on one side, so the light runs along the turns.
      tall ? [W(-0.01, -0.2, 0.15), W(0.004, -0.055, 0), Y] : [W(-0.02, -0.165, 0.1), W(0.01, -0.06, 0), Y],
      [W(0, 0, tall ? 1.35 : 1.15), W(0, 0, 0), Y],
    ]
  }
  layout()
  addEventListener('resize', () => {
    layout()
    if (F && (F.set.A < 0.9) !== tallNow()) { F = film(filmCanvas, tallNow()); F.onDecoded(wake) }
    wake()
  })
  F?.onDecoded(() => wake())
  canvas.style.transition = 'none'

  const track = sec.querySelector('.h3-track')
  let p = 0, shown = 0, x = 0, out = 0, last = performance.now(), visible = true, raf = 0, first = true, past = false
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 }
  if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; wake() }, { passive: true })
  let skipAt = 0, skipP = 0
  const read = () => {
    const r = track.getBoundingClientRect()
    const tail = TAIL * innerHeight, story = Math.max(1, r.height - innerHeight - tail)
    p = Math.min(1, Math.max(0, -r.top / story))
    x = Math.min(1, Math.max(0, (-r.top - story) / tail))
    past = r.bottom < innerHeight - 2
  }
  // The boxes of the next section's cards on the screen now, for the flakes to land on.
  const cards = (w, h) => {
    const next = sec.nextElementSibling
    const all = [...next.querySelectorAll('.audtab, .audpic, .audtext')].map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.left < w)
    if (!all.length) all.push(next.getBoundingClientRect())
    U.uCard.value.forEach((v, i) => { const r = all[i % all.length]; v.set((r.left + r.width / 2) / w * 2 - 1, 1 - (r.top + r.height / 2) / h * 2, r.width / w, r.height / h) })
  }
  const pos = new THREE.Vector3(), tgt = new THREE.Vector3(), up = new THREE.Vector3(), dv = new THREE.Vector3()
  const span = (i) => keys[i][0].distanceTo(keys[i][1])
  const lerp3 = (to, k, i, e) => to.lerpVectors(keys[i][k], keys[Math.min(FRAMES - 1, i + 1)][k], e)
  function frame(now) {
    raf = 0
    // The first frame can carry a time from before the start; a negative step would put the story before frame 1.
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    read()
    // After a skip the page already stands at the end of that part; only the picture plays it. A scroll takes over at once.
    if (skipAt && Math.abs(p - skipP) > 0.008) skipAt = 0
    if (skipAt) {
      const t = (now - skipAt) / 1000 - SKIP.hold
      shown = (SKIP.from + (SKIP.to - SKIP.from) * sm(0, SKIP.play, t)) / (FRAMES - 1)
      if (t > SKIP.play) skipAt = 0
    } else shown = reduce ? Math.round(p * (FRAMES - 1)) / (FRAMES - 1) : shown + (p - shown) * (1 - Math.exp(-dt * (past ? 60 : 7)))
    out = reduce ? x : out + (x - out) * (1 - Math.exp(-dt * (past ? 60 : 9)))
    const seg = shown * (FRAMES - 1), i = Math.min(FRAMES - 2, Math.floor(seg)), e = i === 4 ? sm(0.26, 0.94, seg - i) : sm(0.12, 0.88, seg - i)
    U.uTime.value += reduce ? 0 : dt
    mouse.x += (mouse.tx - mouse.x) * 0.06
    mouse.y += (mouse.ty - mouse.y) * 0.06

    const w = sec.clientWidth, h = innerHeight
    // Frames 1 to 3 are the film. Just past frame 3, while the camera still rests, three.js fades in over the film's
    // last still (the same view), then the film goes.
    const filmX = seg < 1 ? e * FILM_SEG[0] : FILM_SEG[0] + (seg < 2 ? e : 1) * FILM_SEG[1]
    const filmOn = F ? 1 - sm(2.06, 2.16, seg) : 0, glOn = F ? sm(2.0, 2.1, seg) : 1
    if (F) { filmCanvas.style.opacity = filmOn; if (filmOn > 0) F.draw(filmX) }
    canvas.style.opacity = glOn
    if (i === 0) {
      // The push-in from the whole worker to his helmet: the distance shrinks by the same ratio each step, so the
      // zoom feels even instead of rushing at the end.
      tgt.lerpVectors(T0, HC, e); up.copy(UP)
      pos.copy(tgt).addScaledVector(dv.lerpVectors(dir0, dir, e).normalize(), dist0 ** (1 - e) * dist ** e)
    } else {
      lerp3(pos, 0, i, e); lerp3(tgt, 1, i, e); lerp3(up, 2, i, e)
      // In to the silver and out again: an even zoom, like the push-in.
      if (i > 2) pos.sub(tgt).setLength(span(i) ** (1 - e) * span(i + 1) ** e).add(tgt)
    }
    const ax = anchors[i][0] + (anchors[i + 1][0] - anchors[i][0]) * e, ay = anchors[i][1] + (anchors[i + 1][1] - anchors[i][1]) * e
    // On the hand-over three.js sees the screen as the film's still does (its crop of the render), then eases back
    // to its own framing; the pointer's sway comes in with it.
    const k = F ? sm(2.15, 2.7, seg) : 1, m = F ? F.match(w, h) : { fovTan: TAN15, x: ax, y: ay }
    const near = pos.distanceTo(tgt)
    pos.addScaledVector(X, mouse.x * 0.05 * near * k).addScaledVector(up, -mouse.y * 0.035 * near * k)
    camera.position.copy(pos)
    camera.up.copy(up).normalize()
    camera.lookAt(tgt)
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(m.fovTan + (TAN15 - m.fovTan) * k))
    const vx = m.x + (ax - m.x) * k, vy = m.y + (ay - m.y) * k
    camera.setViewOffset(w, h, w * (0.5 - vx), h * (0.5 - vy), w, h)

    U.uDis.value = sm(2.15, 2.95, seg) * 1.05
    U.uAlpha.value = sm(2.15, 2.4, seg) * (1 - 0.35 * sm(4.3, 5, seg)) * (1 - sm(0, 0.4, out))
    U.uMix.value = sm(3.0, 3.9, seg)
    U.uCurve.value = 1 - sm(2.4, 2.9, seg)
    U.uPeel.value = sm(3.05, 3.6, seg)
    U.uFade.value = 1 - sm(3.45, 3.62, seg)
    U.uDraw.value = sm(4.45, 4.95, seg)
    U.uBreak.value = sm(4.06, 4.86, seg)
    U.uPour.value = reduce ? 0 : sm(0, 0.8, out)
    U.uGone.value = sm(0.76, 0.9, out)
    U.uInk.value = document.documentElement.dataset.theme === 'light' ? sm(0.3, 0.6, out) : 0
    if (out > 0) cards(w, h)
    fill.intensity = 1.5 * sm(1.6, 3.2, seg)
    sky.intensity = 0.45 + 0.55 * (1 - sm(1.5, 2.5, seg))
    const sun = U.uSun.value = F ? 1 - sm(2.2, 2.9, seg) : 0
    key.position.lerpVectors(LIT.at, SUN.at, sun); key.color.lerpColors(LIT.key, SUN.key, sun); key.intensity = 2.2 + 0.85 * sun
    sky.color.lerpColors(LIT.sky, SUN.sky, sun); sky.groundColor.lerpColors(LIT.ground, SUN.ground, sun)
    scene.environmentIntensity = 0.85 - 0.6 * sun
    renderer.toneMappingExposure = 1 - 0.14 * sun
    H.mesh.visible = seg < 3
    chip.visible = seg > 2.3 && U.uBreak.value < 1
    dust.visible = U.uBreak.value > 0
    sticker.visible = seg < 3.7

    // The sky gives way to a dark grey ground as the helmet goes.
    ground.style.opacity = sm(2.06, 2.8, seg)
    sec.style.setProperty('--over', 1 - sm(2.16, 2.9, seg))
    // On the way out the stage goes clear, so the next section shows under the falling silver and takes the clicks.
    bg.style.opacity = 1 - sm(0, 0.5, out)
    copy.style.opacity = 1 - sm(0, 0.3, out)
    // The silver behind the words of frame 5 is bright, so their shade gets deeper there.
    copy.style.setProperty('--pekat', sm(3.45, 3.8, seg) * (1 - sm(4.2, 4.6, seg)))
    sec.classList.toggle('h3-out', out > 0.02)
    sec.nextElementSibling.style.setProperty('--lebur', reduce ? 1 : sm(0.66, 0.87, out))

    const at = Math.round(seg)
    says.forEach((el, k) => {
      const o = 1 - sm(0.3, 0.5, Math.abs(seg - k))
      el.style.opacity = o
      el.style.transform = `translate3d(0, ${(seg - k) * -24}px, 0)`
      el.toggleAttribute('data-on', k === at)
    })
    if (num && num.textContent !== String(at + 1).padStart(2, '0')) num.textContent = String(at + 1).padStart(2, '0')
    bars.forEach((b, k) => b.style.setProperty('--f', Math.min(1, Math.max(0, seg - k + 0.5)).toFixed(3)))
    says[0].querySelector('.cta').inert = at !== 0
    skip.inert = skipping || seg > 0.04
    sec.dataset.frame = at
    menu(at >= 2)

    if (reduce) canvas.style.opacity = 1 - sm(0, 0.4, out)
    if (glOn > 0) renderer.render(scene, camera)
    if (first) { first = false; sec.classList.add('h3-ready'); ready() }
    // Nothing moves in frame 1 by itself, so the loop sleeps there until the scroll or the pointer wakes it.
    const moving = Math.abs(p - shown) > 1e-4 || Math.abs(x - out) > 1e-4 || Math.abs(mouse.tx - mouse.x) > 1e-3 || (!reduce && seg > 0.45)
    if (visible && !document.hidden && moving) raf = requestAnimationFrame(frame)
  }
  const skip = sec.querySelector('.h3-lompat'), stage = sec.querySelector('.h3-stage')
  let skipping = false
  skip.addEventListener('click', async () => {
    skipping = skip.inert = true
    const fade = stage.animate({ opacity: [1, 0] }, { duration: reduce ? 1 : 260, easing: 'ease-in', fill: 'forwards' })
    await fade.finished.catch(() => {})
    const r = track.getBoundingClientRect(), story = r.height - innerHeight * (1 + TAIL)
    scrollTo({ top: scrollY + r.top + story * (reduce ? SKIP.from : SKIP.to) / (FRAMES - 1), behavior: 'instant' })
    read()
    skipP = p
    skipAt = reduce ? 0 : performance.now()
    skipping = false
    wake()
    fade.cancel()
    stage.animate({ opacity: [0, 1] }, { duration: reduce ? 150 : 500, easing: 'ease-out' })
  })
  function wake() { if (!raf && visible) raf = requestAnimationFrame(frame) }
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting
    // A jump past the hero must not leave the cards half there.
    if (!visible) { sec.nextElementSibling.style.removeProperty('--lebur'); menu(true) }
    wake()
  }).observe(sec)
  addEventListener('scroll', wake, { passive: true })
  document.addEventListener('visibilitychange', wake)
  sec.classList.add('h3-live')
  // Compile every shader now, while the loader or frame 1 covers it, so the later frames do not stutter.
  renderer.compile(scene, camera)
  // The first still has to be on screen before the loader lets go.
  if (F) await F.ready.catch(() => { F = null; filmCanvas.style.opacity = 0 })
  wake()
}
