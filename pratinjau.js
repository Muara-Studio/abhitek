// Preview for the console (K613). konten.js loads this file only when the page sits in a frame with ?pratinjau in its
// address; a visitor never gets it. It talks to one parent: the console, or a dev server on this computer.
(() => {
  const asal = (location.ancestorOrigins && location.ancestorOrigins[0]) || (document.referrer && new URL(document.referrer).origin) || ''
  if (asal !== 'https://admin.abhitek.net' && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(asal)) return
  const K = window.ABHITEK_KONTEN, akar = document.documentElement, hal = document.body.dataset.hal
  const kirim = (isi) => window.parent.postMessage({ abhitek: 'situs', hal, lang: K.lang, ...isi }, asal)
  const gaya = document.createElement('style')
  gaya.textContent = `[data-k]:hover, [data-kg]:hover { outline: 1px dashed #F7C531; outline-offset: 4px; cursor: pointer; }
    .k-pilih { outline: 2px solid #F7C531 !important; outline-offset: 4px; border-radius: 6px; } .reveal { opacity: 1 !important; transform: none !important; }`
  document.head.append(gaya)

  const pilih = (el) => { for (const x of document.querySelectorAll('.k-pilih')) x.classList.remove('k-pilih'); el?.classList.add('k-pilih') }
  /** Opens whatever holds the element: a dialog, a question, the other tab. */
  const buka = (el) => {
    for (const d of document.querySelectorAll('dialog[open]')) if (!d.contains(el)) d.close()
    for (let x = el; x && x !== document.body; x = x.parentElement) {
      if (x.tagName === 'DIALOG' && !x.open) x.showModal()
      if (x.tagName === 'DETAILS') x.open = true
      if (x.hidden && x.id) document.querySelector(`[aria-controls="${x.id}"]`)?.click()
    }
  }
  const PESAN = {
    isi: (d) => K.pasang(d.isi),
    tema: (d) => { if (d.tema === 'light' || d.tema === 'dark') akar.dataset.theme = d.tema },
    sorot: (d) => {
      const cari = [...document.querySelectorAll('[data-k], [data-kg], [data-bag]')].filter((el) => [el.dataset.k, el.dataset.kg, el.dataset.bag].includes(d.kunci))
      const el = cari.find((x) => x.offsetParent) ?? cari[0]
      pilih(el)
      if (!el) return
      buka(el)
      // Not scrollIntoView: it moves the console around this frame too, away from the field being typed in.
      const r = el.getBoundingClientRect(), atas = el.dataset.bag ? 96 : Math.max(96, (innerHeight - r.height) / 2)
      scrollTo({ top: scrollY + r.top - atas, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    },
  }
  addEventListener('message', (e) => { if (e.origin === asal && e.source === window.parent && Object.hasOwn(PESAN, e.data?.jenis)) PESAN[e.data.jenis](e.data) })

  // A click picks the field and leaves the page where it is; the tabs and questions of the page still work.
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-k], [data-kg]') ?? e.target.closest('[data-kt]')?.querySelector('[data-k]')
    if (e.target.closest('a')) e.preventDefault()
    if (!el) return
    pilih(el)
    kirim({ jenis: 'pilih', kunci: el.dataset.k ?? el.dataset.kg, bagian: el.closest('[data-bag]')?.dataset.bag ?? '' })
  }, true)
  document.addEventListener('submit', (e) => { if (e.target.method !== 'dialog') e.preventDefault() }, true)

  fetch('/assets/konten.json').then((r) => r.json()).then((j) => j.hash, () => '').then((hash) => kirim({ jenis: 'siap', hash }))
})()
