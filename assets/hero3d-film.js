// Frames 1 to 3 of the home hero are a film: 97 stills rendered in Blender (Cycles, golden hour) along the same
// camera path three.js uses, scrubbed by the scroll. The last still is the view three.js starts from, so the hand-over
// at frame 3 is a crossfade between two pictures of the same helmet. One set for wide screens, one for tall ones.
// The files stay compressed in memory; only the few stills around the scroll position are decoded.
// fy: on a screen wider than the set, the share of the spare height cut from the top. The tall set keeps the
// helmet clear of the menu bar on a tablet by cutting more from the bottom.
const SETS = {
  d: { dir: 'd', A: 1.6, at: [0.58, 0.46], fy: 0.5 },  // rendered at 1600 x 1000
  m: { dir: 'm', A: 400 / 866, at: [0.5, 0.42], fy: 0.15 }, // rendered at 720 x 1558
}
export const FILM_N = 97
export const FILM_SEG = [56, 40]   // stills in the push-in (frame 1 to 2) and in the move to the sticker (2 to 3)
const KEEP = 10                    // decoded stills held at once

export function film(canvas, tall) {
  const set = tall ? SETS.m : SETS.d
  const url = (i) => new URL(`hero/film/${set.dir}/${String(i + 1).padStart(2, '0')}.webp`, import.meta.url).href
  const blobs = new Array(FILM_N), bits = new Map(), pending = new Map()
  const ctx = canvas.getContext('2d', { alpha: false })
  let want = 0, drawn = -1, size = ''

  const get = async (i) => {
    if (blobs[i]) return blobs[i]
    const r = await fetch(url(i))
    if (!r.ok) throw new Error(`film ${i}`)
    return (blobs[i] = await r.blob())
  }
  const decode = (i) => {
    if (bits.has(i) || pending.has(i) || !blobs[i]) return
    pending.set(i, createImageBitmap(blobs[i]).then((b) => {
      pending.delete(i); bits.set(i, b)
      // Drop the stills farthest from where the scroll is.
      while (bits.size > KEEP) {
        let far = -1, fd = -1
        for (const k of bits.keys()) { const d = Math.abs(k - want); if (d > fd) { fd = d; far = k } }
        bits.get(far).close(); bits.delete(far)
      }
      if (Math.abs(i - want) < 2) { drawn = -1; onDecoded() }
    }, () => pending.delete(i)))
  }
  let onDecoded = () => {}

  // Load order: the first still, then every 8th, 4th, 2nd and the rest, so a fast scroll always finds a near one.
  const order = [0]
  for (const step of [8, 4, 2, 1]) for (let i = 0; i < FILM_N; i += step) if (!order.includes(i)) order.push(i)
  order.splice(order.indexOf(FILM_N - 1), 1); order.splice(1, 0, FILM_N - 1)
  const first = get(0).then(() => { decode(0); return pending.get(0) })
  ;(async () => {
    await first.catch(() => {})
    let k = 1
    // A still that lands next to where the scroll rests is decoded at once, so the picture sharpens without a scroll.
    const worker = async () => { while (k < order.length) { const i = order[k++]; try { await get(i); if (Math.abs(i - want) < 2) decode(i) } catch { /* the nearest loaded still stands in */ } } }
    await Promise.all(Array.from({ length: 5 }, worker))
  })()

  const fit = (img) => {
    const w = canvas.width, h = canvas.height, s = Math.max(w / img.width, h / img.height)
    return [(w - img.width * s) / 2, (h - img.height * s) * set.fy, img.width * s, img.height * s]
  }
  const nearest = (x) => {
    let best = -1, bd = Infinity
    for (const k of bits.keys()) { const d = Math.abs(k - x); if (d < bd) { bd = d; best = k } }
    return best
  }

  return {
    set,
    ready: first,
    onDecoded: (f) => { onDecoded = f },
    // x: the scroll position in stills, 0 to FILM_N - 1. It shows the nearest still: blending two stills of a moving
    // camera draws every edge twice.
    draw(x) {
      const w = canvas.clientWidth, h = canvas.clientHeight, r = Math.min(devicePixelRatio || 1, 1.5)
      const key = `${w}x${h}@${r}`
      if (key !== size) { size = key; canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); drawn = -1 }
      want = x
      const i = Math.round(x)
      for (const j of [i, i + 1, i - 1, i + 2]) if (j >= 0 && j < FILM_N) decode(j)
      const tag = bits.has(i) ? i : nearest(x)
      if (tag === drawn || tag < 0) return
      drawn = tag
      ctx.drawImage(bits.get(tag), ...fit(bits.get(tag)))
    },
    // Where the still crops the screen: the sticker frame's anchor and vertical field of view as they land on this
    // screen, so three.js can draw the same view for the crossfade.
    match(w, h) {
      const A = w / h, [ax, ay] = set.at
      if (A > set.A) { const v = set.A / A; return { fovTan: Math.tan(Math.PI / 12) * v, x: ax, y: (ay - set.fy * (1 - v)) / v } }
      const u = A / set.A
      return { fovTan: Math.tan(Math.PI / 12), x: 0.5 + (ax - 0.5) / u, y: ay }
    },
  }
}
