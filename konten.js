// What the team changed in the console (K613), put over the page. tools/build.mjs writes every page complete with its
// own copy, so this file only ever replaces: with no answer in two seconds, or no change, the page stays as it was.
// It runs twice: here in the head it asks for the published changes; mulai(), at the end of the body, puts the copy
// kept from the last visit over the page before it is painted, then a newer version when the answer arrives.
// Addresses (data-k, data-kt, data-kg, data-bag) come from tools/konten.mjs, which bakes the same changes at build time.
window.ABHITEK_KONTEN = (() => {
  const akar = document.documentElement, lang = akar.lang || 'en'
  const HOST = 'https://app.abhitek.net'
  // Only the live site asks; a test names its own address.
  const API = window.ABHITEK_API ?? (/^(www\.)?abhitek\.co$/.test(location.hostname) ? HOST : '')
  const SIMPAN = 'abhitek.profil.konten'
  const pratinjau = /[?&]pratinjau\b/.test(location.search) && window.parent !== window
  const semua = (s, el = document) => [...el.querySelectorAll(s)]
  const nilai = (per) => per?.[lang] ?? per?.['*']
  const rapi = (s) => s.replace(/Rp\d{1,3}(?:\.\d{3})+/g, (m) => m.replaceAll('.', ','))

  // The server checks every address; these checks are the second lock, on the side where a bad one would run.
  const tautan = (u) => (/^\/(?!\/)/.test(u) ? (lang === 'en' ? u : `/${lang}${u}`) : /^(https:\/\/|mailto:|tel:)/.test(u) ? u : null)
  const gambar = (u) => (u.startsWith('/v1/public/site-images/') ? HOST + u : u.startsWith('/assets/') || u.startsWith('https://') || pratinjau && /^data:image\/(png|jpeg|webp);base64,/.test(u) ? u : null)

  // The default of every element, read once: what the page shows today, or what a baked page kept beside its change.
  const asal = new Map()
  const bawaan = (el, nama, baca) => { const m = asal.get(el) ?? asal.set(el, {}).get(el); return (m[nama] ??= { v: el.getAttribute(`data-bawaan${nama}`) ?? baca() ?? '' }).v }
  const ubah = (kini, baru, tulis) => { if (kini === baru) return false; tulis(baru); return true }

  function pasang(isi = {}) {
    const { texts = {}, images = {}, links = {}, sections = {} } = isi, berubah = []
    for (const el of semua('[data-k]')) {
      const asli = bawaan(el, '', () => el.textContent), v = rapi(nilai(texts[el.dataset.k]) ?? asli)
      if (ubah(el.textContent, v, (x) => { el.textContent = x })) berubah.push(el)
      // An emptied text takes its element away; an emptied label takes the whole button.
      const tempat = el.closest('[data-kt]') ?? el
      if (!v && asli) { tempat.hidden = true; tempat.dataset.kosong = '' } else if ('kosong' in tempat.dataset) { tempat.hidden = false; delete tempat.dataset.kosong }
    }
    for (const el of semua('[data-kt]')) {
      const asli = bawaan(el, '-ke', () => el.getAttribute('href')), mau = links[el.dataset.kt]
      const v = (mau && tautan(mau)) || (/^[a-z0-9-]+\.html/.test(asli) ? `/${lang === 'en' ? '' : `${lang}/`}${asli}` : asli)
      if (!ubah(el.getAttribute('href'), v, (x) => el.setAttribute('href', x))) continue
      if (mau && 'demo' in el.dataset) { delete el.dataset.demo; el.dataset.demoLama = '' } else if (!mau && 'demoLama' in el.dataset) { delete el.dataset.demoLama; el.dataset.demo = '' }
    }
    for (const el of semua('[data-kg]')) {
      const g = images[el.dataset.kg], nama = 'src' in el.dataset ? 'data-src' : 'src'
      const asli = bawaan(el, '-src', () => el.getAttribute(nama)), v = (g?.src && gambar(g.src)) || asli
      if (ubah(el.getAttribute(nama), /^assets\//.test(v) ? `/${v}` : v, (x) => el.setAttribute(nama, x))) berubah.push(el)
      if (nama === 'src') { const alt = bawaan(el, '-alt', () => el.alt); el.alt = nilai(g?.alt) ?? alt }
    }
    const surel = nilai(texts['situs/kontak.surel'])
    for (const el of semua('[data-surel]')) {
      const lama = bawaan(el, '-surel', () => (el.dataset.to ?? el.getAttribute('href')?.slice(7) ?? el.textContent)), v = surel ?? lama
      if ('to' in el.dataset) el.dataset.to = v
      else { if (el.href) el.href = `mailto:${v}`; if (el.textContent.includes('@')) el.textContent = v }
    }
    bagian(sections)
    return berubah
  }

  function bagian(sections) {
    for (const el of semua('[data-bag]')) {
      const [id, hal = document.body.dataset.hal] = el.dataset.bag.split('/').reverse()
      const mati = 'mati' in el.dataset
      if ('tetap' in el.dataset || hal === 'situs' && !mati) continue
      el.hidden = !(sections[hal]?.visible?.[id] ?? !mati)
    }
    // The announcement needs words in this language: a bar that is on but empty stays away.
    const umum = document.querySelector('[data-bag="situs/pengumuman"]')
    if (umum) { const [teks, tombol] = semua('[data-k]', umum); if (!teks.textContent) umum.hidden = true; tombol.parentElement.hidden = !tombol.textContent }

    const induk = new Map()
    for (const el of semua('[data-urut]:not([data-tetap])')) induk.set(el.parentNode, [...(induk.get(el.parentNode) ?? []), el])
    for (const [wadah, isi] of induk) {
      const asli = [...isi].sort((a, b) => a.dataset.urut - b.dataset.urut)
      const urut = urutkan(asli.map((el) => el.dataset.bag), sections[document.body.dataset.hal]?.order).map((id) => asli.find((el) => el.dataset.bag === id))
      if (urut.every((el, i) => el === isi[i])) continue
      const tanda = isi.map((el) => { const t = document.createComment(''); wadah.replaceChild(t, el); return t })
      tanda.forEach((t, i) => wadah.replaceChild(urut[i], t))
    }
  }
  /** The same rule as urutkan() in tools/konten.mjs. */
  function urutkan(bawaan, mau = []) {
    const out = mau.filter((x) => bawaan.includes(x))
    bawaan.forEach((x, i) => { if (!out.includes(x)) out.splice(out.indexOf(bawaan[i - 1]) + 1, 0, x) })
    return out
  }

  const simpanan = () => { try { return JSON.parse(localStorage.getItem(SIMPAN)) } catch { return null } }
  const putus = new AbortController()
  const jawaban = API && !pratinjau ? fetch(`${API}/v1/public/site-content`, { signal: putus.signal }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.data).catch(() => null) : null
  if (jawaban) setTimeout(() => putus.abort(), 2000)

  function mulai() {
    if (pratinjau) { const s = document.createElement('script'); s.src = '/pratinjau.js'; document.body.append(s); return }
    if (!jawaban) return
    let versi = Number(akar.dataset.konten ?? 0)
    const lama = simpanan()
    if (lama?.version > versi) { versi = lama.version; pasang(lama.content) }
    jawaban.then((baru) => {
      if (!baru || baru.version === versi) return
      const berubah = pasang(baru.content)
      try { localStorage.setItem(SIMPAN, JSON.stringify(baru)) } catch { /* the next visit asks again */ }
      // The page is on screen already: what changed arrives with a short fade instead of a jump of letters.
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) for (const el of berubah) el.animate?.([{ opacity: 0 }, { opacity: 1 }], 240)
    })
  }
  return { mulai, pasang, lang }
})()
