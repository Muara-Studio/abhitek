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
      const v = (mau && tautan(mau)) || (/^[a-z0-9-]+\.html/.test(asli) ? `/${lang === 'en' ? '' : `${lang}/`}${asli.replace(/^index\.html|\.html/, '')}` : asli)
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

  // Shop prices and photos (K618): what the platform admin saves at admin.abhitek.net reaches the page within a
  // minute. A price sits on `data-sku` (a shop variant SKU), a main photo on `data-sku-foto`. Only an uploaded photo
  // replaces the page's own; a price of 0 means "in the quote" and leaves the baked price.
  // The shop in the console (K618) rules the cards that name a SKU: price, photos, sold out, and whether the card shows
  // at all. The public list holds active products only, so a SKU missing from an answer is switched off or gone.
  // No answer changes nothing. Photos follow photoSrc in the app: an upload or a picture the app ships (`produk/…`).
  const fotoToko = (f) => (/^https:\/\//.test(f) ? f : `${HOST}/${f.replace(/^\//, '')}`)
  const HABIS = { id: 'Stok habis', en: 'Out of stock', ko: '품절', ja: '在庫切れ', ar: 'نفد المخزون' }
  const rupiah = (sen) => `Rp${Math.round(sen / 100).toLocaleString('en-US')}`
  const tandaHabis = (el, habis) => {
    let tanda = el.nextElementSibling?.classList.contains('habis') ? el.nextElementSibling : null
    if (habis && !tanda) { tanda = document.createElement('span'); tanda.className = 'habis'; tanda.textContent = HABIS[lang] ?? HABIS.en; el.after(tanda); return tanda }
    if (!habis) tanda?.remove()
    return null
  }
  // Every active product in the console without a card here gets one at the end of the row (owner, 16 Dec: "keseluruhan
  // list"), chips first, in the console's own words (one language: the console holds no translations).
  // K645: the description typed in the console (Indonesian) and its translations, on `data-sku-ket` (a line) and
  // `data-sku-daftar` (a list, one item per comma). A language the console has no translation for keeps the page's
  // own copy, written for it, rather than show Indonesian.
  const ketToko = (p) => (lang === 'id' ? p.description : p.description_i18n?.[lang])?.trim() || ''
  const butir = (s) => s.split(/(?<!\d)[,，、،](?!\d)|\n/).map((x) => x.trim().replace(/[.。．]$/, '')).filter(Boolean)
  function daftarToko(el, ket, berubah) {
    const asli = bawaan(el, '-daftar', () => el.innerHTML), isi = ket ? butir(ket) : []
    if (!isi.length) {
      if ('dariToko' in el.dataset) { el.innerHTML = asli; delete el.dataset.dariToko; berubah.push(el) }
      return
    }
    if (el.dataset.dariToko === isi.join('\n')) return
    // The card's own look (owner, 23 Dec 2026): the quantity in bold, the Premium line last to the eye, with its check.
    const [biasa, plus] = [el.querySelector('li:not(.plus)'), el.querySelector('li.plus')]
    el.replaceChildren(...isi.map((t) => {
      const li = (/premium|プレミアム|프리미엄|المميزة/i.test(t) ? plus : biasa).cloneNode(true), s = li.querySelector('span')
      const n = li.className ? null : t.match(/^\d+(?=\s)|\d+[枚個개]/)
      s.textContent = t
      if (n) { const b = document.createElement('b'); b.textContent = n[0]; s.replaceChildren(t.slice(0, n.index), b, t.slice(n.index + n[0].length)) }
      return li
    }))
    el.dataset.dariToko = isi.join('\n'); berubah.push(el)
  }
  const URUT = ['nfc_sticker', 'nfc_microchip', 'nfc_scanner', 'gps_tracker', 'aksesoris', 'layanan', 'paket']
  const urut = (p) => (URUT.indexOf(p.category) + URUT.length + 1) % (URUT.length + 1)
  function kartuBaru(produk) {
    const baris = document.querySelector('.gear'), contoh = baris?.querySelector('article:not([data-produk])')
    if (!contoh) return []
    for (const a of semua('article[data-produk]', baris)) a.remove()
    const ada = new Set(semua('[data-sku]').map((el) => el.dataset.sku))
    const baru = produk.filter((p) => !(p.variants ?? []).some((v) => ada.has(v.sku))).sort((a, b) => urut(a) - urut(b))
    return baru.map((p) => {
      const k = contoh.cloneNode(true), [utama, pakai] = p.photos ?? []
      k.hidden = false; k.dataset.produk = p.id
      for (const el of semua('[data-en], [data-en-alt], [data-sku], [data-sku-foto], [data-sku-ket]', k)) if (!el.closest('.more')) for (const a of ['data-en', 'data-en-alt', 'data-k', 'data-sku', 'data-sku-foto', 'data-sku-ket']) el.removeAttribute(a)
      const img = k.querySelector('.shot img:not(.use)'), kedua = k.querySelector('.shot img.use')
      img.alt = p.name
      // A service photo is a scene (people at work), shown edge to edge (owner, 16 Dec); products are cut-outs on the tile.
      if (utama) { img.src = fotoToko(utama); img.srcset = ''; img.classList.toggle('penuh', p.category === 'layanan') }
      else {
        // No photo in the console: an icon, never another product's picture.
        const ikon = k.querySelector('.more svg').cloneNode(true), u = ikon.querySelector('use')
        u.setAttribute('href', u.getAttribute('href').replace(/#.*/, p.category === 'layanan' ? '#tool' : '#nfc'))
        ikon.setAttribute('width', '48'); ikon.setAttribute('height', '48'); img.replaceWith(ikon)
      }
      if (kedua && pakai) kedua.src = fotoToko(pakai)
      else kedua?.remove()
      k.querySelector('h3').textContent = p.name
      k.querySelector('p:not(.p)').textContent = ketToko(p) || p.description || ''
      const harga = (p.variants ?? []).map((v) => v.price_cents).filter((s) => s > 0)
      const sen = harga.length ? Math.min(...harga) : p.price_cents
      const hp = k.querySelector('p.p')
      hp.textContent = sen > 0 ? rupiah(sen) : ''
      k.querySelector('.habis')?.remove()
      tandaHabis(hp, p.sold_out)
      k.querySelector('.spec').replaceChildren(document.createElement('dl'))
      baris.append(k)
      return k
    })
  }
  function hargaToko(produk) {
    if (!Array.isArray(produk)) return []
    const per = new Map()
    for (const p of produk) for (const v of p.variants ?? []) per.set(v.sku, { sen: v.price_cents, foto: p.photos ?? [], habis: p.sold_out, ket: ketToko(p) })
    const berubah = kartuBaru(produk)
    for (const el of semua('[data-sku]')) {
      const p = per.get(el.dataset.sku)
      ;(el.closest('article, .recap') ?? el).hidden = !p
      if (!p) continue
      if (p.sen > 0 && ubah(el.textContent, rupiah(p.sen), (x) => { el.textContent = x })) berubah.push(el)
      const tanda = tandaHabis(el, p.habis)
      if (tanda) berubah.push(tanda)
    }
    for (const el of semua('[data-sku-ket]')) {
      const asli = bawaan(el, '-ket', () => el.textContent), v = per.get(el.dataset.skuKet)?.ket || asli
      if (ubah(el.textContent, v, (x) => { el.textContent = x })) berubah.push(el)
    }
    for (const el of semua('[data-sku-daftar]')) daftarToko(el, per.get(el.dataset.skuDaftar)?.ket, berubah)
    for (const el of semua('img[data-sku-foto]')) {
      const [utama, pakai] = per.get(el.dataset.skuFoto)?.foto ?? []
      if (!utama) continue
      if (ubah(el.getAttribute('src'), fotoToko(utama), (x) => { el.src = x; el.srcset = '' })) berubah.push(el)
      // The second photo is the card's picture on hover; a product with one photo has none. A card built without one
      // (the reader) gets it when the console has a second photo, so no photo saved there goes unseen.
      let kedua = el.parentElement.querySelector('img.use')
      if (pakai && !kedua && el.closest('.gear .shot')) { kedua = el.cloneNode(); kedua.className = 'use'; kedua.removeAttribute('data-sku-foto'); kedua.alt = ''; el.after(kedua) }
      if (kedua && pakai) kedua.src = fotoToko(pakai)
      else kedua?.remove()
    }
    // A line the card cuts at two lines shows its whole text on hover, never cut with no way to read it.
    for (const el of semua('.gear article p:not(.p)')) if (el.scrollHeight > el.clientHeight + 1) el.title = el.textContent; else el.removeAttribute('title')
    // The row's width changed without a resize: its arrows (app.js) look again.
    document.querySelector('.gear')?.dispatchEvent(new Event('scroll'))
    return berubah
  }

  const simpanan = () => { try { return JSON.parse(localStorage.getItem(SIMPAN)) } catch { return null } }
  const putus = new AbortController()
  const jawaban = API && !pratinjau ? fetch(`${API}/v1/public/site-content`, { signal: putus.signal }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.data).catch(() => null) : null
  if (jawaban) setTimeout(() => putus.abort(), 2000)

  function mulai() {
    // Asked here, at the end of the body: only a page with shop cards (K618) asks, the console preview too.
    const toko = API && document.querySelector('[data-sku]') ? fetch(`${API}/v1/public/products`).then((r) => (r.ok ? r.json() : null)).then((j) => j?.data).catch(() => null) : null
    if (pratinjau) { toko?.then(hargaToko); const s = document.createElement('script'); s.src = '/pratinjau.js'; document.body.append(s); return }
    const lembut = (els) => { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) for (const el of els) el.animate?.([{ opacity: 0 }, { opacity: 1 }], 240) }
    let versi = Number(akar.dataset.konten ?? 0)
    const lama = jawaban && simpanan()
    if (lama?.version > versi) { versi = lama.version; pasang(lama.content) }
    const teks = jawaban?.then((baru) => {
      if (!baru || baru.version === versi) return
      const berubah = pasang(baru.content)
      try { localStorage.setItem(SIMPAN, JSON.stringify(baru)) } catch { /* the next visit asks again */ }
      // The page is on screen already: what changed arrives with a short fade instead of a jump of letters.
      lembut(berubah)
    })
    // After the console copy, so a shop price wins over a price typed in Konten Situs.
    toko?.then((produk) => Promise.resolve(teks).then(() => lembut(hargaToko(produk))))
    instagram(lembut)
  }

  // Instagram (K646): once the console holds a key, the server fetches the newest posts of @abhitek.id every hour and they
  // take the places of the posts the page was built with; only instagram.com links and pictures from the API's own address go in.
  function instagram(lembut) {
    const ig = API && document.querySelector('.iggrid')
    if (!ig) return
    fetch(`${API}/v1/public/instagram`).then((r) => (r.ok ? r.json() : null)).then((j) => {
      const baru = []
      for (const [i, p] of (j?.data?.posts ?? []).slice(0, ig.children.length).entries()) {
        if (!/^https:\/\/www\.instagram\.com\//.test(p.url) || !p.image?.startsWith('/v1/public/instagram-images/')) continue
        const a = Object.assign(document.createElement('a'), { href: p.url, target: '_blank', rel: 'noopener' })
        a.append(Object.assign(document.createElement('img'), { src: API + p.image, width: 720, height: 900, loading: 'lazy', decoding: 'async', alt: p.caption ?? '' }))
        const li = ig.children[i]
        li.className = ''; li.removeAttribute('aria-hidden'); li.replaceChildren(a); baru.push(li)
      }
      lembut(baru)
    }).catch(() => { /* the built posts stay */ })
  }
  return { mulai, pasang, lang }
})()
