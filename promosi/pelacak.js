// Kunjungan halaman promosi (K648). Lima kejadian, langsung ke API ABHITEK: tanpa cookie, tanpa piksel, tanpa layanan luar.
//   opened         halaman terlihat 2 detik tanpa putus. Pemindai tautan email membuka halaman, tetapi tidak melihatnya.
//   chose_office   tap sungguhan pada "Barang kantor" di /promosi.
//   chose_safety   tap sungguhan pada "Alat keselamatan" di /promosi.
//   saw_prices     bagian Harga menjadi bagian yang sedang dibaca selama 1 detik, atau pengunjung mengubah kalkulator.
//                  "Sedang dibaca" memakai garis yang sama dengan penanda bagian di bilah atas: 45% tinggi layar.
//   tapped_signup  tap sungguhan pada "Coba gratis".
// Kode perusahaan `k` dibaca sekali lalu dihapus dari alamat, supaya tautan yang disalin tidak membawa kode itu. Kode dan
// utm_* ikut ke halaman berikutnya lewat sessionStorage tab ini. Di luar abhitek.co (pratinjau, staging) kode tetap dihapus
// dari alamat, tetapi tidak ada yang dikirim; uji memberi alamat API lewat window.ABHITEK_API, seperti konten.js.
(function () {
  var API = window.ABHITEK_API != null ? window.ABHITEK_API : /^(www\.)?abhitek\.co$/.test(location.hostname) ? 'https://app.abhitek.net' : ''
  var page = location.pathname.replace(/\.html$/, '').replace(/\/(index)?$/, '')
  if (!/^\/promosi(\/[a-z0-9-]{1,40})?$/.test(page)) return

  // Pola sama dengan CHECK di basis data. Yang tidak cocok dibuang di sini, bukan dikirim lalu ditolak.
  var utm = /^[a-z0-9._-]{1,60}$/, POLA = { k: /^[a-z0-9]{4,16}$/, utm_campaign: utm, utm_source: utm, utm_content: utm }
  var url = new URL(location.href), SIMPAN = 'abhitek-promosi', ingat = {}, dariTautan = null
  try { ingat = JSON.parse(sessionStorage.getItem(SIMPAN)) || {} } catch (e) { ingat = {} }
  Object.keys(POLA).forEach(function (n) {
    var v = url.searchParams.get(n)
    if (v == null) return
    dariTautan = dariTautan || {}
    v = v.toLowerCase()
    if (POLA[n].test(v)) dariTautan[n] = v
  })
  // Tautan baru membawa konteks baru: kode lama tidak bercampur dengan kampanye baru.
  if (dariTautan) {
    ingat = dariTautan
    try { sessionStorage.setItem(SIMPAN, JSON.stringify(ingat)) } catch (e) { /* mode privat: cukup untuk halaman ini */ }
  }
  if (url.searchParams.has('k')) {
    url.searchParams.delete('k')
    history.replaceState(history.state, '', url.pathname + url.search + url.hash)
  }
  if (!API) return

  var terkirim = {}
  function kirim(jenis) {
    if (terkirim[jenis]) return
    terkirim[jenis] = 1
    var isi = { page: page, event: jenis }
    if (ingat.k) isi.code = ingat.k
    ;['utm_campaign', 'utm_source', 'utm_content'].forEach(function (n) { if (ingat[n]) isi[n] = ingat[n] })
    var ke = API + '/v1/public/promo-events', badan = JSON.stringify(isi)
    // sendBeacon mengirim string sebagai text/plain: permintaan sederhana tanpa preflight, dan tetap terkirim saat
    // halaman ditinggalkan karena tap pada tautan.
    try { if (navigator.sendBeacon && navigator.sendBeacon(ke, badan)) return } catch (e) { /* lanjut ke fetch */ }
    fetch(ke, { method: 'POST', body: badan, keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'text/plain' } }).catch(function () {})
  }
  var terlihat = function () { return document.visibilityState === 'visible' }

  var jamBuka = 0
  function cekBuka() {
    clearTimeout(jamBuka)
    if (terlihat()) jamBuka = setTimeout(function () { kirim('opened') }, 2000)
  }
  document.addEventListener('visibilitychange', cekBuka)
  cekBuka()

  var harga = document.getElementById('harga'), jamHarga = 0
  function cekHarga() {
    var r = harga.getBoundingClientRect(), garis = innerHeight * 0.45
    if (terlihat() && r.top <= garis && r.bottom > garis) {
      if (!jamHarga) jamHarga = setTimeout(function () { kirim('saw_prices') }, 1000)
    } else {
      clearTimeout(jamHarga)
      jamHarga = 0
    }
  }
  if (harga) {
    addEventListener('scroll', cekHarga, { passive: true })
    addEventListener('resize', cekHarga)
    document.addEventListener('visibilitychange', cekHarga)
    cekHarga()
    var hitung = document.getElementById('hitung')
    if (hitung) hitung.addEventListener('input', function (e) { if (e.isTrusted) kirim('saw_prices') })
  }

  // Fase tangkap: penangan klik halaman yang memanggil preventDefault tidak menghalangi catatan.
  document.addEventListener('click', function (e) {
    var a = e.isTrusted && e.target.closest && e.target.closest('a[href]')
    if (!a) return
    var ke = new URL(a.href, location.href), p = ke.pathname.replace(/\.html$/, '').replace(/\/$/, '')
    if (ke.origin === location.origin && p === '/promosi/kantor') kirim('chose_office')
    else if (ke.origin === location.origin && p === '/promosi/alatkeselamatan') kirim('chose_safety')
    else if (ke.hostname === 'app.abhitek.net' && /^\/daftar\b/.test(ke.pathname)) kirim('tapped_signup')
  }, true)
})()
