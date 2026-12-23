// ABHITEK company profile: language switch and the four small demonstrations. No tracking. One network call: the
// Pilot Pack request form posts to the app's API, which mails the request to the ABHITEK team.
(() => {
  const $ = (s, el = document) => el.querySelector(s)
  const $$ = (s, el = document) => [...el.querySelectorAll(s)]
  const root = document.documentElement
  root.classList.add('js')
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  // ---- language: each language is its own static page (tools/build.mjs writes them), so the script only picks its own
  // strings. English is the key of the other languages' dictionary (assets/i18n/<lang>.js, loaded before this file). ----
  const lang = root.lang || 'id'
  const DICT = window.ABHITEK_I18N || {}
  const LOCALE = { id: 'id-ID', en: 'en-GB', ko: 'ko-KR', ja: 'ja-JP' }[lang] ?? 'en-GB'
  const renders = []
  const t = (id, en) => (lang === 'id' ? id : lang === 'en' ? en : DICT[en] ?? en)
  /** A string with {name} places, filled after the language is picked. */
  const tf = (id, en, vars) => t(id, en).replace(/\{(\w+)\}/g, (_, k) => vars[k])

  // ---- light and dark: the choice is kept in this browser; dark is the brand default ----
  const themeBtn = $('.theme')
  if (themeBtn) themeBtn.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light'
    root.dataset.theme = next
    $('meta[name="theme-color"]')?.setAttribute('content', next === 'light' ? '#FFFFFF' : '#0B0B0C')
    try { localStorage.setItem('abhitek.profil.theme', next) } catch { /* fine */ }
  })

  // ---- a typed number against a chip UID ----
  const sticker = $('#sticker-no'), stickerSay = $('#sticker-say'), uid = $('.uid'), uidSay = $('#uid-say')
  if (sticker) {
    const first = sticker.value
    const say = () => { stickerSay.innerHTML = sticker.value === first
      ? t('Ketik nomor lain di stiker ini.', 'Type another number on this sticker.')
      : t('<b>Nomor berubah.</b> Tidak ada catatan siapa yang menggantinya, dan alat lain bisa memakai nomor yang sama.', '<b>The number changed.</b> Nothing records who changed it, and another tool can carry the same number.') }
    sticker.addEventListener('input', say); renders.push(say)
    let tried = false
    const sayUid = () => { uidSay.innerHTML = tried
      ? t('<b>Tidak bisa.</b> UID dibaca dari chip saat ditempel. Tidak ada kolom untuk mengetik, menyalin, atau menggantinya.', '<b>Not possible.</b> The UID is read from the chip on tap. There is no field to type, copy or replace it.')
      : t('UID dibaca dari chip, bukan diketik.', 'The UID is read from the chip, not typed.') }
    $('#uid-try').addEventListener('click', () => { tried = true; sayUid(); if (!calm) { uid.classList.remove('shake'); void uid.offsetWidth; uid.classList.add('shake') } })
    renders.push(sayUid)
  }

  // ---- authenticity: three chips, three answers ----
  const AUTH = {
    fresh: { ok: true, pill: ['Diterima', 'Accepted'], title: ['Chip dikunci ke barang ini', 'The chip is locked to this item'],
      steps: [['Chip dikenali di registri ABHITEK', 'The chip is found in the ABHITEK registry'], ['Tautan ke barang ditulis, lalu dibaca ulang', 'The link to the item is written, then read back'], ['Chip dikunci permanen', 'The chip is locked for good']] },
    used: { ok: false, pill: ['Ditolak', 'Rejected'], title: ['Chip sudah terpasang di barang lain', 'The chip already belongs to another item'],
      steps: [['Chip dikenali, statusnya sudah terkunci', 'The chip is found, and it is already locked'], ['Tautan lama tetap utuh', 'The existing link stays as it is'], ['Tidak ada data baru yang dibuat', 'No new data is created']] },
    unknown: { ok: false, pill: ['Ditolak', 'Rejected'], title: ['Chip tidak ada di registri', 'The chip is not in the registry'],
      steps: [['UID tidak dikenali', 'The UID is not recognised'], ['Tidak ada data yang dibuat', 'No data is created']] },
  }
  const answer = $('#auth-answer')
  if (answer) {
    let pick = 'fresh'
    const draw = () => {
      const a = AUTH[pick]
      answer.className = `answer ${a.ok ? 'yes' : 'no'}`
      answer.innerHTML = `<p class="state"><svg width="44" height="44" aria-hidden="true"><use href="/assets/icons.svg#${a.ok ? 'circle-check' : 'circle-x'}"/></svg><span><b>${t(...a.pill)}</b>${t(...a.title)}</span></p>
        <ol class="timeline">${a.steps.map((s) => `<li><span>${t(...s)}</span></li>`).join('')}</ol>`
      for (const b of $$('.chip-btn')) b.setAttribute('aria-pressed', String(b.dataset.chip === pick))
    }
    for (const b of $$('.chip-btn')) b.addEventListener('click', () => { pick = b.dataset.chip; draw() })
    renders.push(draw)
  }

  // ---- one record: each step adds lines to the same sheet ----
  const LIFE = [
    { when: ['3 Mar 2026', '3 Mar 2026'], line: ['Dibeli', 'Bought'], sub: ['Pemasok, nomor pesanan dan harga dicatat', 'Supplier, order number and price recorded'],
      say: ['Pembelian dicatat sekali: pemasok, nomor pesanan, tanggal dan harga.', 'The purchase is recorded once: supplier, order number, date and price.'] },
    { when: ['4 Mar 2026', '4 Mar 2026'], line: ['Didaftarkan dari katalog', 'Registered from the catalogue'], sub: ['Kode internal dibuat, nomor seri pabrikan disimpan terpisah', 'Internal code created, maker serial number kept apart'],
      say: ['Model dipilih dari katalog, jadi spesifikasinya tidak diketik. Kode internal dan nomor seri pabrikan adalah dua kolom yang berbeda.', 'The model comes from the catalogue, so nobody types the spec. The internal code and the maker serial number are two separate fields.'] },
    { when: ['4 Mar 2026', '4 Mar 2026'], line: ['Chip dikunci', 'Chip locked'], sub: ['Satu chip untuk satu barang, selamanya', 'One chip for one item, for good'],
      say: ['Chip ditempel dan dikunci ke barang ini. Chip tidak bisa dilepas atau dipakai ulang; kalau rusak, chip diganti dan UID lama masuk daftar hitam.', 'The chip is fitted and locked to this item. It cannot be removed or reused; a damaged chip is replaced and the old UID goes on the block list.'] },
    { when: ['10 Mar 2026', '10 Mar 2026'], line: ['Diserahkan ke Andi Pratama', 'Handed to Andi Pratama'], sub: ['Penerima mengonfirmasi dengan tempel chip atau kode', 'The receiver confirms by tapping the chip or with a code'],
      say: ['Serah-terima punya dua sisi: yang menyerahkan dan yang menerima. Alat baru tercatat dipegang setelah penerima mengonfirmasi.', 'A handover has two sides: the giver and the receiver. The tool counts as held only after the receiver confirms.'] },
    { when: ['2 Nov 2026', '2 Nov 2026'], line: ['Diinspeksi: lulus', 'Inspected: passed'], sub: ['Checklist diisi di ponsel, di depan alatnya', 'Checklist filled on the phone, in front of the tool'],
      say: ['Inspektur menempelkan ponsel ke chip, lalu mengisi checklist untuk model itu. Hasilnya masuk ke rekam yang sama.', 'The inspector taps the phone on the chip, then fills the checklist for that model. The result goes into the same record.'] },
    { when: ['9 Nov 2026', '9 Nov 2026'], line: ['Perbaikan selesai', 'Repair done'], sub: ['Kerusakan dilaporkan, lalu diperbaiki', 'Damage reported, then repaired'],
      say: ['Kerusakan dilaporkan dari ponsel. Alat ditahan dan tidak bisa diserahkan ke siapa pun sampai perbaikannya selesai.', 'Damage is reported from the phone. The tool is held back and cannot be handed to anyone until the repair is done.'] },
    { when: ['Nanti', 'Later'], line: ['Dilepas', 'Disposed'], sub: ['Dengan persetujuan berjenjang', 'With tiered approval'],
      say: ['Alat dilepas hanya setelah disetujui orang kedua. Rekamnya tetap tersimpan sebagai bukti.', 'A tool is disposed only after a second person approves. Its record stays as evidence.'] },
  ]
  const lifeList = $('#life-list')
  if (lifeList) {
    let at = 3
    const btns = $$('.steps button'), says = $$('.lf-b p'), scene = $('#lf-scene'), track = $('#lf-track'), pin = $('#lf-sticky'), rail = $('#lf-steps')
    const objs = scene ? $$('[data-on]', scene) : []
    // With motion allowed the section is pinned, on a phone too, and the scroll moves through the stages. With reduced
    // motion a stage is picked by a tap.
    const flow = matchMedia('(prefers-reduced-motion: no-preference)')
    const nowName = $('#lf-name'), nowCount = $('#lf-count')
    let holdY = null // a click is scrolling to this position: the scroll must not pick the stages on the way
    const draw = () => {
      lifeList.innerHTML = LIFE.map((s, i) => `<li class="${i > at ? 'off next' : i === at ? 'cur' : ''}"><span>${t(...s.line)}<small>${t(...s.sub)}</small></span><time>${t(...s.when)}</time></li>`).join('')
      $('#life-say').textContent = t(...LIFE[at].say)
      says.forEach((el, i) => { el.textContent = t(...LIFE[i].say) })
      btns.forEach((b, i) => { b.setAttribute('aria-selected', String(i === at)); b.tabIndex = i === at ? 0 : -1; b.parentElement.classList.toggle('done', i < at) })
      if (scene) { scene.dataset.step = String(at); for (const o of objs) o.classList.toggle('on', o.dataset.on.split(' ').includes(String(at))) }
      if (nowName) { nowName.textContent = btns[at].querySelector('span').textContent; nowCount.textContent = `${at + 1} / ${LIFE.length}` }
    }
    const geo = () => ({ top: parseFloat(getComputedStyle(pin).top) || 0, r: track.getBoundingClientRect(), total: Math.max(1, track.offsetHeight - pin.offsetHeight) })
    const sync = () => {
      if (!track || !flow.matches) return
      const g = geo(), part = Math.min(1, Math.max(0, (g.top - g.r.top) / g.total))
      rail.style.setProperty('--lf-p', part.toFixed(4))
      const i = Math.min(LIFE.length - 1, Math.floor(part * LIFE.length))
      if (holdY !== null && Math.abs(scrollY - holdY) < 4) holdY = null
      if (holdY === null && i !== at) { at = i; draw() }
    }
    const go = (i) => {
      at = i; draw()
      if (!track || !flow.matches) return
      const g = geo(), y = Math.round(scrollY + g.r.top - g.top + ((i + 0.5) / LIFE.length) * g.total)
      holdY = y
      setTimeout(() => { if (holdY === y) { holdY = null; sync() } }, 1600)
      scrollTo({ top: y, behavior: 'smooth' })
    }
    btns.forEach((b, i) => {
      b.addEventListener('click', () => go(i))
      b.addEventListener('keydown', (e) => {
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
        if (!d) return
        e.preventDefault(); go((at + d + LIFE.length) % LIFE.length); btns[at].focus({ preventScroll: true })
      })
    })
    if (track) {
      let raf = 0
      const on = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; sync() }) }
      addEventListener('scroll', on, { passive: true }); addEventListener('resize', on); flow.addEventListener('change', on)
      // The person scrolls by hand while a click is still travelling: the scroll leads again.
      for (const ev of ['wheel', 'touchstart']) addEventListener(ev, () => { holdY = null }, { passive: true })
      if (flow.matches) { at = 0; on() }
    }
    renders.push(draw)
  }

  // ---- catalogue: real models from the ABHITEK catalogue; picking one fills the form ----
  const CAT = {
    harness: { label: ['Harness', 'Harness'], code: 'ORG1-APD-0452', models: [
      ['Petzl', 'AVAO (European version)', 'EN 361, EN 358, EN 813'], ['CMC', 'ATOM Rescue Harness', 'ANSI Z359.11'], ['Skylotec', 'RESC B-HARNESS', 'EN 1497, EN 1498']] },
    helmet: { label: ['Helm', 'Helmet'], code: 'ORG1-APD-0453', models: [
      ['Kask', 'Zenith X2', 'ANSI Z89.1, EN 12492'], ['MSA', 'V-Gard Cap Style', 'EN 397, ANSI Z89.1 Type I, CSA Z94.1'], ['Rothoblaas', 'POP construction helmet', 'EN 397']] },
    connector: { label: ['Karabiner', 'Carabiner'], code: 'ORG1-APD-0454', models: [
      ['Climbing Technology', 'PILLAR WG', 'EN 12275, EN 362'], ['Rock Exotica', 'rockD ANSI Stainless', 'ANSI Z359.12'], ['Kong', 'Aluminium carabiner, automatic locking sleeve', 'EN 12275, EN 362']] },
    descender: { label: ['Descender', 'Descender'], code: 'ORG1-APD-0455', models: [
      ['Petzl', 'RIG', 'EN 12841, EN 341, EN 15151-1, ANSI Z359.9'], ['Petzl', 'I’D S', 'EN 12841, EN 341, EN 15151-1, ANSI Z359.9'], ['Kong', 'Thorig', 'EN 17961']] },
    rope: { label: ['Tali', 'Rope'], code: 'ORG1-APD-0456', models: [
      ['Edelrid', 'PROSTATIC SYNCTEC 11.0 mm', 'EN 1891'], ['Petzl', 'BEAM 11 mm', 'ANSI Z359.15'], ['CMC', 'Aztek ProSeries Cord', 'EN 564']] },
  }
  const types = $('#cat-types'), models = $('#cat-models')
  if (types) {
    let type = 'harness', chosen = -1
    const out = (k) => $(`#f-${k}`)
    const fill = () => {
      const m = CAT[type].models[chosen]
      const vals = m ? { brand: m[0], model: m[1], std: m[2], code: CAT[type].code } : { brand: '', model: '', std: '', code: '' }
      Object.entries(vals).forEach(([k, v], i) => {
        const el = out(k)
        const put = () => { el.textContent = v; el.classList.toggle('filled', !!v); if (v) setTimeout(() => el.classList.remove('filled'), 900) }
        if (calm || !v) put(); else setTimeout(put, 70 * i)
      })
    }
    const draw = () => {
      types.innerHTML = Object.entries(CAT).map(([k, v]) => `<button type="button" data-type="${k}" aria-pressed="${k === type}">${t(...v.label)}</button>`).join('')
      models.innerHTML = CAT[type].models.map((m, i) => `<button type="button" data-i="${i}" aria-pressed="${i === chosen}"><span>${m[0]}</span><b>${m[1]}</b></button>`).join('')
      for (const o of $$('.form output')) o.dataset.empty = t('Terisi setelah model dipilih', 'Fills when a model is picked')
    }
    types.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; type = b.dataset.type; chosen = -1; draw(); fill() })
    models.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; chosen = Number(b.dataset.i); draw(); fill() })
    renders.push(draw)
    // Show one filled form on arrival, so the point is made without a click.
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting) && chosen < 0) { chosen = 0; draw(); fill(); io.disconnect() } }, { threshold: 0.4 })
    io.observe(models)
  }

  // ---- the app: real screens ----
  const shotImg = $('#app-shot')
  if (shotImg) {
    const tabs = $$('.app .tabs button')
    for (const b of tabs) b.addEventListener('click', () => {
      tabs.forEach((x) => x.setAttribute('aria-selected', String(x === b)))
      shotImg.style.opacity = '0'
      const next = new Image()
      next.onload = () => { shotImg.src = next.src; shotImg.alt = b.dataset.alt; shotImg.style.opacity = '1' }
      next.src = b.dataset.src
    })
  }

  // ---- pilot request: the form posts to the app's API, which mails the ABHITEK team (internal/pilot). When that
  // fails, the visitor's own mail app or the copy button still carry the text. This page keeps nothing. ----
  const form = $('#pilot-form')
  if (form) {
    const API = 'https://app.abhitek.net/v1/public/pilot-requests'
    const box = $('#pilot-sent'), status = $('#pilot-status'), pre = $('#pilot-text'), mail = $('#pilot-mail'), note = $('#pilot-note')
    const send = $('button[type="submit"]', form), sendLabel = $('span', send)
    const text = () => {
      const f = new FormData(form)
      return [
        [t('Nama', 'Name'), f.get('nama')], [t('Organisasi', 'Organisation'), f.get('org')], [t('Kontak', 'Contact'), f.get('kontak')],
        [t('Jumlah alat', 'Number of tools'), f.get('jumlah')], [t('Catatan', 'Note'), f.get('catatan')],
      ].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n')
    }
    const subject = () => t('Permintaan Paket Pilot ABHITEK', 'ABHITEK Pilot Pack request')
    /** The other way out: the request as text, and a button that opens the visitor's own mail app with it. */
    const fallback = (on) => {
      pre.hidden = mail.hidden = !on
      if (on) { pre.textContent = text(); mail.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent(subject())}&body=${encodeURIComponent(text())}` }
      box.hidden = false
    }
    const say = (bold, rest) => {
      const b = document.createElement('b'); b.textContent = bold
      status.replaceChildren(b, ` ${rest}`); status.hidden = false
    }
    // The fields may change after a failed send, so the mail app gets the text as it is at the click.
    mail.addEventListener('click', () => fallback(true))
    form.addEventListener('submit', async (e) => {
      e.preventDefault()
      if (send.disabled) return
      const f = new FormData(form), idle = sendLabel.textContent
      // The API takes no control character: a pasted tab or line break becomes a space (the note keeps its lines).
      const one = (k) => String(f.get(k) ?? '').replace(/\s+/g, ' ').trim()
      send.disabled = true; sendLabel.textContent = t('Mengirim...', 'Sending...')
      let ok = false
      try {
        // A "simple" request (text/plain, no custom header): the browser sends no preflight to the other origin.
        const res = await fetch(API, {
          method: 'POST', headers: { 'Content-Type': 'text/plain' }, signal: AbortSignal.timeout?.(30000),
          body: JSON.stringify({ name: one('nama'), organisation: one('org'), contact: one('kontak'), quantity: one('jumlah'), note: String(f.get('catatan') ?? '').replace(/\t/g, ' '), language: lang, website: String(f.get('website') ?? '') }),
        })
        ok = res.status === 204
      } catch { /* no network, a timeout, or an answer the browser may not read: the same as a refusal */ }
      send.disabled = false; sendLabel.textContent = idle
      if (ok) {
        form.reset(); fallback(false)
        say(t('Permintaan terkirim.', 'Your request was sent.'), t('Tim ABHITEK membalas ke kontak Anda.', 'The ABHITEK team answers to your contact.'))
      } else {
        fallback(true)
        say(t('Permintaan belum terkirim.', 'Your request could not be sent.'), t('Buka aplikasi email dengan teks ini, atau salin teksnya dan kirim ke alamat di atas.', 'Open your mail app with this text, or copy the text and send it to the address above.'))
      }
      box.focus()
    })
    $('#pilot-copy').addEventListener('click', async () => {
      if (!form.reportValidity()) return
      try {
        await navigator.clipboard.writeText(`${subject()}\n${t('Kepada', 'To')}: ${form.dataset.to}\n\n${text()}`)
        note.textContent = tf('Tersalin. Tempel di email atau WhatsApp, lalu kirim ke {to}.', 'Copied. Paste it into an email or a chat and send it to {to}.', { to: form.dataset.to })
      } catch {
        // The email button is the one the fallback shows.
        fallback(true)
        note.textContent = t('Browser ini tidak mengizinkan salin otomatis. Pakai tombol email.', 'This browser does not allow copying. Use the email button.')
      }
    })
  }

  // ---- phone: the request bar stays at the bottom until the form itself is on screen ----
  const sticky = $('.sticky'), pilot = $('#pilot') ?? $('.cta-band'), hero = $('.hero .cta')
  if (sticky && pilot) {
    const seen = new Set()
    const io = new IntersectionObserver((es) => { for (const x of es) x.isIntersecting ? seen.add(x.target) : seen.delete(x.target); sticky.classList.toggle('on', seen.size === 0) })
    io.observe(pilot); if (hero) io.observe(hero)
  }
  for (const a of $$('.menu a')) a.addEventListener('click', () => a.closest('details').removeAttribute('open'))
  // The menu and the language list close when a click lands outside them, and with Escape. The drawer's
  // dimmed backdrop is the details element itself, so a click on it closes the drawer too.
  for (const d of $$('details.menu, details.langmenu')) {
    document.addEventListener('click', (e) => { if (d.open && (!d.contains(e.target) || e.target === d)) d.removeAttribute('open') })
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape' && d.open) { d.removeAttribute('open'); d.querySelector('summary').focus() } })
  }

  // ---- brand logos: a finger has no hover, so a tap gives the logo the focus, which turns it to its number ----
  for (const rail of $$('.rail')) rail.addEventListener('click', (e) => e.target.closest('li')?.focus({ preventScroll: true }))

  // ---- rows that are swiped on a phone: the arrow keys scroll them too, so they take the focus while there is more to see ----
  // The shop row (K618) scrolls at every width; the buttons are for a mouse without a sideways wheel.
  const ujung = (row) => {
    const lebih = row.scrollWidth > row.clientWidth + 1, nav = row.nextElementSibling, x = Math.abs(row.scrollLeft)
    lebih ? (row.tabIndex = 0) : row.removeAttribute('tabindex')
    if (!nav?.classList.contains('geser-nav')) return
    nav.hidden = !lebih
    $('[data-geser="-1"]', nav).disabled = x < 2
    $('[data-geser="1"]', nav).disabled = x > row.scrollWidth - row.clientWidth - 2
  }
  const geser = new ResizeObserver((es) => { for (const { target } of es) ujung(target) })
  for (const row of document.querySelectorAll('.audlist, .stepgrid, .gear')) geser.observe(row)
  for (const nav of document.querySelectorAll('.geser-nav')) {
    const row = nav.previousElementSibling
    row.addEventListener('scroll', () => ujung(row), { passive: true })
    nav.addEventListener('click', (e) => {
      const b = e.target.closest('[data-geser]')
      if (!b) return
      const rtl = getComputedStyle(row).direction === 'rtl' ? -1 : 1
      row.scrollBy({ left: Number(b.dataset.geser) * rtl * row.clientWidth * 0.8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    })
  }

  // ---- two audiences: one banner is chosen, its panel shows ----
  const audTabs = [...document.querySelectorAll('.audtab')]
  for (const tab of audTabs) tab.addEventListener('click', () => {
    for (const x of audTabs) { const on = x === tab; x.setAttribute('aria-selected', String(on)); document.getElementById(x.getAttribute('aria-controls')).hidden = !on }
  })

  // ---- the demo follows the device: a phone opens the field app, a computer opens the desk dashboard ----
  const onPhone = matchMedia('(max-width: 760px)').matches || (matchMedia('(pointer: coarse)').matches && matchMedia('(max-width: 1024px)').matches)
  if (onPhone) for (const a of document.querySelectorAll('a[data-demo]')) a.href = a.href.replace(/^(https:\/\/[^/]+\/)/, '$1lapangan/')
  // An Android phone is offered the Android app itself (owner, 5 Dec 2026); the APK is served beside the app.
  if (/Android/.test(navigator.userAgent)) for (const p of document.querySelectorAll('[data-android]')) p.hidden = false

  // ---- catalogue finder: every model of the main catalogue, filtered in the browser (assets/katalog.json) ----
  const finderEl = document.querySelector('[data-finder]')
  if (finderEl) {
    const KINDS = [['', 'Semua', 'All'], ['harness', 'Harness', 'Harnesses'], ['helm', 'Helm', 'Helmets'], ['konektor', 'Karabiner & konektor', 'Carabiners & connectors'], ['descender', 'Descender & ascender', 'Descenders & ascenders'],
      ['tali', 'Tali', 'Rope'], ['lanyard', 'Lanyard', 'Lanyards'], ['anchor', 'Anchor & sling', 'Anchors & slings'], ['pulley', 'Pulley', 'Pulleys'], ['penahan-jatuh', 'Penahan jatuh', 'Fall arresters'], ['peredam', 'Peredam', 'Absorbers'], ['rescue', 'Rescue', 'Rescue'], ['angkat', 'Angkat & ikat muatan', 'Lifting & lashing'], ['sarung-tangan', 'Sarung tangan', 'Gloves'], ['lain', 'Lainnya', 'Other']]
    const OFFICE_KINDS = [['laptop', 'Laptop', 'Laptops'], ['desktop', 'Desktop', 'Desktops'], ['monitor', 'Monitor', 'Monitors'], ['ponsel', 'Ponsel', 'Phones'], ['tablet', 'Tablet', 'Tablets'], ['printer', 'Printer', 'Printers'],
      ['pemindai', 'Pemindai', 'Scanners'], ['proyektor', 'Proyektor', 'Projectors'], ['periferal', 'Periferal', 'Peripherals'], ['kursi', 'Kursi', 'Chairs'], ['meja', 'Meja', 'Desks'], ['lemari', 'Lemari', 'Cabinets']]
    const q = document.querySelector('#fq'), brand = document.querySelector('#fb'), chips = document.querySelector('#ft'), out = document.querySelector('#fr'), count = document.querySelector('#fc'), moreBtn = document.querySelector('#fm')
    const params = new URLSearchParams(location.search)
    let rows = [], kind = [...KINDS, ...OFFICE_KINDS].some((k) => k[0] === params.get('jenis')) ? params.get('jenis') : '', shown = 24
    // Two groups, never one mixed list. A brand that has an office type belongs to office equipment with all its rows.
    const OFFICE_SET = new Set(OFFICE_KINDS.map((k) => k[0])), gtabs = [...document.querySelectorAll('#fg [data-g]')]
    let grp = OFFICE_SET.has(kind) || params.get('kelompok') === 'kantor' ? 'o' : 'k', officeBrands = new Set()
    const inGrp = (r, g = grp) => officeBrands.has(r[0]) === (g === 'o')
    const num = (n) => n.toLocaleString(LOCALE)
    const lower = (x) => x.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    // The kind counts too, in both languages: most makers leave "harness" out of the model's name.
    const kindOf = new Map([...KINDS.slice(1), ...OFFICE_KINDS].map((x) => [x[0], `${x[1]} ${x[2]}`]))
    const hay = (r) => (r[7] ??= lower([r[0], r[1], r[2], r[5], kindOf.get(r[3])].filter(Boolean).join(' ')))
    // A word of no model becomes the nearest word of the list (K617, the same rule as the app's web/src/lib/search.ts):
    // no typo under four letters or in a word with a digit, one up to seven letters, two from eight.
    const ejaan = (words, texts) => words.map((w) => {
      const max = w.length < 4 || /\d/.test(w) ? 0 : w.length < 8 ? 1 : 2
      if (!max || texts.some((x) => x.includes(w))) return w
      const n = new Map()
      for (const x of texts) for (const y of x.split(/[^\p{L}\p{N}]+/u)) if (y) n.set(y, (n.get(y) ?? 0) + 1)
      let best = w, score = (max + 1) * 8
      for (const [y] of [...n].sort((i, j) => j[1] - i[1] || (i[0] < j[0] ? -1 : 1))) {
        const m = Math.min(y.length, w.length + max)
        let two = [], last = Array.from({ length: m + 1 }, (_, j) => j)
        for (let i = 1; i <= w.length; i++) {
          const now = [i]
          for (let j = 1; j <= m; j++) {
            now[j] = Math.min(last[j] + 1, now[j - 1] + 1, last[j - 1] + Number(w[i - 1] !== y[j - 1]))
            if (i > 1 && j > 1 && w[i - 1] === y[j - 2] && w[i - 2] === y[j - 1]) now[j] = Math.min(now[j], two[j - 2] + 1)
          }
          two = last; last = now
        }
        let end = 0
        last.forEach((d, j) => { if (d <= last[end]) end = j })
        const sc = last[end] * 8 + (end === 0 || w[0] !== y[0] ? 4 : 0) + (end < y.length ? 2 : 0) + (end < w.length ? 1 : 0)
        if (sc < score) { best = y.slice(0, end); score = sc }
      }
      return best
    })
    const fillBrands = () => {
      const names = [...new Set(rows.filter((r) => inGrp(r)).map((r) => r[0]))].filter(Boolean).sort((a, b) => a.localeCompare(b))
      brand.innerHTML = `<option value="">${t('Semua merek', 'All brands')}</option>` + names.map((n) => `<option>${esc(n)}</option>`).join('')
    }
    q.value = params.get('q') ?? ''
    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
    const label = (k) => { const x = [...KINDS, ...OFFICE_KINDS].find((y) => y[0] === k); return x ? t(x[1], x[2]) : t('Lainnya', 'Other') }
    const draw = () => {
      const chip = ([k, id, en]) => `<button class="chipbtn" type="button" data-k="${k}" aria-pressed="${k === kind}">${t(id, en)}</button>`
      chips.innerHTML = (grp === 'o' ? [KINDS[0], ...OFFICE_KINDS] : KINDS).map(chip).join('')
      for (const b of gtabs) b.setAttribute('aria-selected', String(b.dataset.g === grp))
      for (const x of $$('[data-rail]')) x.hidden = x.dataset.rail !== grp
      if (!rows.length) { count.textContent = t('Memuat katalog...', 'Loading the catalogue...'); return }
      const pool = rows.filter((r) => inGrp(r))
      const words = ejaan(lower(q.value).split(/\s+/).filter(Boolean), pool.map(hay))
      for (const g of ['k', 'o']) { const part = rows.filter((r) => inGrp(r, g)); document.querySelector(`#fg-${g}-n`).textContent = tf('{n} model, {b} merek', '{n} models, {b} brands', { n: num(part.length), b: new Set(part.map((r) => r[0])).size }) }
      const hit = pool.filter((r) => (!kind || r[3] === kind) && (!brand.value || r[0] === brand.value || r[5] === brand.value) && words.every((w) => hay(r).includes(w)))
        // Models with a picture first, each part still in the order of the list: a page of empty tiles tells nothing.
        .sort((x, y) => (y[4] ? 1 : 0) - (x[4] ? 1 : 0))
      const n = num(hit.length), all = num(pool.length), what = grp === 'o' ? t('alat kantor', 'office equipment') : t('alat keselamatan', 'safety equipment')
      count.innerHTML = hit.length ? tf('<b>{n}</b> model cocok, dari {all} model {what} di katalog.', '<b>{n}</b> matching models, out of {all} {what} models in the catalogue.', { n, all, what })
        : t('Tidak ada model yang cocok. Coba kata lain, atau tambahkan model itu sendiri saat mendaftarkan alat.', 'No model matches. Try another word, or add that model yourself when you register the tool.')
      // The fifth field of a row names its picture in assets/katalog/ (360 px WebP); the browser loads it when the card
      // comes near the screen.
      const pic = (r) => `<div class="mpic">${r[4] ? `<img src="/assets/katalog/${r[4]}.webp" alt="${esc(r[0])} ${esc(r[1])}" width="360" height="270" loading="lazy" decoding="async">` : '<svg width="28" height="28" aria-hidden="true"><use href="/assets/icons.svg#package"/></svg>'}</div>`
      // The card (owner, 29 Nov 2026): the picture, a row of two cells (type, maker), the name, a line, the standards.
      // A model that two makers list (sixth field) is one card: it shows the maker the visitor picked, and names the other.
      const stds = (r) => {
        const s = r[2] ? r[2].split(', ') : [], cut = s.length > 4 ? 3 : 4
        if (!s.length) return `<em>${t('Standar belum tercatat', 'Standard not recorded')}</em>`
        return s.slice(0, cut).map((x) => `<span>${esc(x)}</span>`).join('') + (s.length > cut ? `<span title="${esc(s.slice(cut).join(', '))}">+${s.length - cut}</span>` : '')
      }
      const card = (r) => {
        const second = r[5] && brand.value === r[5], maker = second ? r[5] : r[0], other = second ? r[0] : r[5]
        return `<article class="model">${pic(r)}<p class="mcells"><span>${label(r[3])}</span><b>${esc(maker)}</b></p>`
          + `<div class="mname"><h3>${esc(r[1])}</h3>${other ? `<p>${tf('Juga di katalog {b}', 'Also in the {b} catalogue', { b: esc(other) })}</p>` : ''}</div>`
          + `<p class="std"${!r[2] && OFFICE_SET.has(r[3]) ? ' hidden' : ''}>${stds(r)}</p></article>`
      }
      out.innerHTML = hit.slice(0, shown).map(card).join('')
      moreBtn.hidden = hit.length <= shown
    }
    chips.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.k; shown = 24; draw() })
    for (const b of gtabs) b.addEventListener('click', () => { if (grp === b.dataset.g) return; grp = b.dataset.g; kind = ''; shown = 24; fillBrands(); draw() })
    q.addEventListener('input', () => { shown = 24; draw() })
    brand.addEventListener('change', () => { shown = 24; draw() })
    moreBtn.addEventListener('click', () => { shown += 24; draw() })
    renders.push(() => { if (rows.length) { const v = brand.value; fillBrands(); brand.value = v } draw() })
    fetch('/assets/katalog.json').then((r) => r.json()).then((d) => {
      rows = d.baris
      officeBrands = new Set(rows.filter((r) => OFFICE_SET.has(r[3])).map((r) => r[0]))
      fillBrands(); draw()
    }).catch(() => { count.textContent = t('Katalog belum bisa dimuat. Muat ulang halaman ini.', 'The catalogue could not load. Reload this page.') })
  }

  // ---- dialogs: opened by a button that names one; a click on the backdrop closes it ----
  for (const b of $$('[data-dialog]')) b.addEventListener('click', () => { const d = document.getElementById(b.dataset.dialog); if (d && d.showModal) d.showModal() })
  for (const d of $$('dialog.modal')) d.addEventListener('click', (e) => { if (e.target === d) d.close() })

  // ---- product cards: a press sinks the card, then its picture moves into one shared detail dialog, filled from
  // the card itself so every language page already carries its own words (owner, 1 Dec 2026) ----
  const itemDlg = $('#dlg-item')
  if (itemDlg) {
    let from = null
    const fill = (card) => {
      $('.item-shots', itemDlg).replaceChildren(...$$('.shot img', card).map((i) => { const c = i.cloneNode(), f = document.createElement('div'); c.loading = 'eager'; f.className = c.className; f.append(c); return f }))
      $('#dlg-item-t').textContent = $('h3', card).textContent
      $('.lead', itemDlg).textContent = $('p:not(.p)', card).textContent
      $('.item-p', itemDlg).textContent = $('p.p', card).textContent
      $$('.item-spec > div:not(:last-child), .item-t > .note', itemDlg).forEach((n) => n.remove())
      const spec = $('.spec', card).cloneNode(true)
      $('.item-spec', itemDlg).prepend(...$$('dl > div', spec))
      const note = $('.note', spec); if (note) $('.item-spec', itemDlg).after(note)
    }
    for (const row of $$('.gear')) row.addEventListener('click', (e) => {
      const card = e.target.closest('.more')?.closest('article')
      if (!card) return
      from = card
      const open = () => { fill(card); itemDlg.showModal() }
      if (calm || !document.startViewTransition) return open()
      // The card's picture and the dialog's picture share one name for the frame of the change, so it moves between them.
      card.classList.add('go'); $('.shot', card).style.viewTransitionName = 'item-shot'
      document.startViewTransition(() => {
        $('.shot', card).style.viewTransitionName = ''
        open(); $('.item-shots', itemDlg).style.viewTransitionName = 'item-shot'
      }).finished.finally(() => { $('.item-shots', itemDlg).style.viewTransitionName = ''; card.classList.remove('go') })
    })
    itemDlg.addEventListener('close', () => { $('.more', from)?.focus() })
    $('a[href^="#"]', itemDlg).addEventListener('click', () => itemDlg.close())
  }

  // ---- the closing band: a light that moves like liquid (owner, 21 Nov 2026: the glow that follows was too stiff) ----
  // The lead light follows the pointer on a spring, so it lags, overshoots a little and settles; a softer light trails
  // it, and the lead stretches along its travel. The pointer is read on the whole section, so the light turns towards
  // it before it reaches the box. With no pointer (a phone, or the pointer elsewhere) the light drifts on a slow path.
  // It runs only while the band is on screen. Reduced motion: no drift, and the light sits where the pointer is.
  for (const box of $$('.bandbox')) {
    const zone = box.closest('section') ?? box
    const lead = { x: 0.74, y: 0, vx: 0, vy: 0 }, trail = { x: 0.74, y: 0, vx: 0, vy: 0 }
    let aim = null, seen = false, raf = 0, last = 0, glow = 0
    const spring = (s, gx, gy, k, d, dt) => {
      s.vx += ((gx - s.x) * k - s.vx * d) * dt; s.vy += ((gy - s.y) * k - s.vy * d) * dt
      s.x += s.vx * dt; s.y += s.vy * dt
    }
    const pct = (n) => (n * 100).toFixed(2) + '%'
    const put = (k, v) => box.style.setProperty(k, v)
    const paint = () => {
      put('--mx', pct(lead.x)); put('--my', pct(lead.y)); put('--nx', pct(trail.x)); put('--ny', pct(trail.y))
      put('--gw', pct(0.54 * Math.min(1.45, 1 + Math.abs(lead.vx) * 0.42))); put('--gh', pct(0.78 * Math.min(1.45, 1 + Math.abs(lead.vy) * 0.42)))
      put('--bx', pct(0.08 + (0.74 - lead.x) * 0.12)); put('--by', pct(1 - lead.y * 0.1)); put('--band-t', glow.toFixed(3))
    }
    const frame = (now) => {
      raf = 0
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now
      const t = now / 1000
      const rest = { x: 0.7 + 0.16 * Math.sin(t * 0.33), y: 0.05 + 0.12 * Math.sin(t * 0.47 + 1.3) }
      const to = aim ?? rest
      spring(lead, to.x, to.y, aim ? 46 : 5, aim ? 9.5 : 4, dt)
      spring(trail, lead.x, lead.y, 11, 5.4, dt)
      // The trailing light shows only while the two are apart, so the still picture keeps its one clear light.
      glow += (Math.min(0.55, Math.hypot(lead.x - trail.x, lead.y - trail.y) * 2.4) - glow) * Math.min(1, dt * 6)
      paint()
      if (seen && !document.hidden) raf = requestAnimationFrame(frame)
    }
    const run = () => { if (!raf && seen && !calm) { last = performance.now(); raf = requestAnimationFrame(frame) } }
    const at = (e) => { const r = box.getBoundingClientRect(); return { x: Math.min(1.15, Math.max(-0.15, (e.clientX - r.left) / r.width)), y: Math.min(1.3, Math.max(-0.3, (e.clientY - r.top) / r.height)) } }
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return
      aim = at(e)
      if (calm) { Object.assign(lead, aim, { vx: 0, vy: 0 }); Object.assign(trail, aim); glow = 0; paint() } else run()
    })
    zone.addEventListener('pointerleave', () => { aim = null; run() })
    new IntersectionObserver(([x]) => { seen = x.isIntersecting; run() }, { rootMargin: '80px' }).observe(box)
    document.addEventListener('visibilitychange', run)
  }

  // ---- questions: the answer shows while a mouse rests on the card; a click, a tap or a key keeps it open ----
  const lebarTq = matchMedia('(hover: hover) and (min-width: 861px)')
  for (const q of $$('.tq')) {
    const buka = (on) => { q.toggleAttribute('data-on', on); q.querySelector('button').setAttribute('aria-expanded', on) }
    let tetap = false
    q.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && lebarTq.matches) buka(true) })
    q.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && lebarTq.matches && !tetap) buka(false) })
    q.addEventListener('click', (e) => {
      if (e.target.closest('.tq-j') && String(getSelection())) return
      // With a mouse the card is open already: the first click keeps it, the next one lets it go.
      tetap = e.detail && lebarTq.matches ? !tetap : !q.hasAttribute('data-on')
      buka(tetap)
      if (tetap && lebarTq.matches) for (const lain of $$('.tq[data-on]')) if (lain !== q) lain.dispatchEvent(new CustomEvent('tutup'))
    })
    q.addEventListener('tutup', () => { tetap = false; buka(false) })
  }

  // ---- the five jobs: the screens of a row open under it, on hover with a mouse (no click), at a tap on a touch screen ----
  const rows = $$('.jobs > div')
  if (rows.length) {
    const jobs = $('.jobs'), hover = matchMedia('(hover: hover) and (min-width: 861px)')
    let wait, over = null, at = ''
    const show = (row) => { for (const r of rows) { r.toggleAttribute('data-on', r === row); r.querySelector('button').setAttribute('aria-expanded', r === row) } }
    const start = () => show(hover.matches ? rows[0] : null)
    start(); hover.addEventListener('change', start)
    const point = (row) => {
      if (row.hasAttribute('data-on')) return
      show(row)
      // A row below the open one moves up by a picture. Should it end behind the menu, the page follows it.
      const gap = jobs.getBoundingClientRect().top + row.offsetTop - $('.top .bar').getBoundingClientRect().bottom - 12
      if (gap < 0) scrollBy({ top: gap, behavior: calm ? 'instant' : 'smooth' })
    }
    // Only a mouse that moves opens a row, not a page that scrolls under a mouse at rest. The short wait lets the pointer
    // cross the other rows on its way.
    jobs.addEventListener('pointermove', (e) => {
      const now = `${e.screenX},${e.screenY}`
      if (!hover.matches || e.pointerType !== 'mouse' || now === at) return
      at = now
      const row = rows.find((r) => r.contains(e.target))
      if (row === over) return
      over = row; clearTimeout(wait); if (row) wait = setTimeout(point, 90, row)
    })
    jobs.addEventListener('pointerleave', () => { over = null; clearTimeout(wait) })
    for (const r of rows) {
      r.addEventListener('focusin', () => { if (hover.matches && r.querySelector(':focus-visible')) point(r) })
      r.addEventListener('click', (e) => { if (!hover.matches && !e.target.closest('.job-pic')) show(r.hasAttribute('data-on') ? null : r) })
    }
    // The pictures come in before the list does, so none of them opens empty.
    const near = new IntersectionObserver(([x]) => { if (x.isIntersecting) { near.disconnect(); for (const i of $$('.jobs img')) i.loading = 'eager' } }, { rootMargin: '600px' })
    near.observe(jobs)
  }

  // ---- quiet arrival of sections ----
  const reveal = new IntersectionObserver((es) => { for (const x of es) if (x.isIntersecting) { x.target.classList.add('in'); reveal.unobserve(x.target) } }, { rootMargin: '0px 0px -10% 0px' })
  for (const el of $$('.reveal')) reveal.observe(el)

  renders.forEach((f) => f())
})()
