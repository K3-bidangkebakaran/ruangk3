/* Mode Pemeliharaan RuangK3 — dipasang di website, Portal PIC, Riksa Uji, dan halaman link peserta.
   Pakai:  <script src="/maint.js?v=1" data-page="web|pic|riksa|link" defer></script>
   Pengaturan dibaca dari Firebase RTDB lewat REST (tanpa SDK, satu permintaan kecil):
     artifacts/k3-kebakaran-app-v5/public/data/pengaturan_pemeliharaan
     = { aktif: bool, mulai: ms, selesai: ms, pesan: "", target: { web, pic, riksa, link }, t: ms }
   Aturan Firebase (dipasang Adrian):  "pengaturan_pemeliharaan": { ".read": true, ".write": "auth != null" }
   Saat aktif: halaman ditutup layar pemeliharaan + hitung mundur. Saat selesai / dimatikan: simpanan lama
   (cache & service worker) dibuang lalu halaman dimuat ulang -> versi terbaru.
   Website: pintu tersembunyi untuk Admin Utama = ketuk ikon roda gigi 5x dalam 3 detik. */
(function () {
  'use strict';
  var me = document.currentScript, PAGE = (me && me.getAttribute('data-page')) || 'web', TG = (me && me.getAttribute('data-target')) || (PAGE === 'mk' || PAGE === 'app' ? 'web' : PAGE), NAMA = (me && me.getAttribute('data-nama')) || ''; // TG = kunci target di pengaturan (aplikasi marketing ikut target website)
  var URL_ = 'https://portal-k3-bidang-kebakaran-default-rtdb.asia-southeast1.firebasedatabase.app/artifacts/k3-kebakaran-app-v5/public/data/pengaturan_pemeliharaan.json';
  var BY = 'rk3_maint_by'; // Admin Utama sudah lewat pintu tersembunyi di perangkat ini (berlaku sampai pemeliharaan selesai)
  var cfg = null, shown = false, root = null, timer = 0, pollT = 0, startT = 0, finishing = false;
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function zona() { // zona waktu perangkat yang membuka halaman
    var m = -new Date().getTimezoneOffset(); if (m === 420) return ' WIB'; if (m === 480) return ' WITA'; if (m === 540) return ' WIT';
    var a = Math.abs(m); return ' GMT' + (m < 0 ? '−' : '+') + Math.floor(a / 60) + (a % 60 ? ':' + p2(a % 60) : '');
  }
  function fmt(t) { var d = new Date(t); return HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BLN[d.getMonth()] + ' ' + d.getFullYear() + ' · ' + p2(d.getHours()) + '.' + p2(d.getMinutes()) + zona(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var OFF = 0; // selisih jam server Firebase - jam perangkat (jam HP yang salah tidak lagi membuat pemeliharaan tidak tampil / tidak selesai)
  function now() { return Date.now() + OFF; }
  function kunci(c) { return c ? String(+c.t || 0) + ':' + String(+c.selesai || 0) : ''; } // identitas satu jadwal pemeliharaan
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }

  function ambil() {
    var ctl = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 8000);
    return fetch(URL_ + '?_=' + Date.now(), { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { try { var d = Date.parse(r.headers.get('Date') || ''); if (d) { var o = d - Date.now(); OFF = Math.abs(o) > 90000 ? o : 0; } } catch (e) { } return r.ok ? r.json() : null; })
      .catch(function () { return undefined; }) // gagal / tanpa sinyal: biarkan keadaan sekarang
      .then(function (j) { clearTimeout(to); return j; });
  }
  function berlaku(c) { // pemeliharaan sedang berjalan untuk halaman ini?
    if (!c || c.aktif !== true) return false;
    var n = now(), sel = +c.selesai || 0, mul = +c.mulai || 0;
    if (!sel || n >= sel || n < mul) return false;
    var tg = c.target; if (tg && typeof tg === 'object' && tg[TG] === false) return false;
    return true;
  }
  function lewat(c) { return PAGE === 'web' && c && (window.__rk3AdminUtama === true || (!!ls(BY) && ls(BY) === kunci(c))); } // Admin Utama yang sedang login tidak ditutup

  // ---------- tampilan ----------
  var CSS = '#rk3m{position:fixed;inset:0;z-index:2147483000;overflow:auto;background:radial-gradient(1200px 500px at 50% -10%,#1B2A44 0%,#0E1624 60%);color:#EEF2F7;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;display:flex;flex-direction:column;-webkit-text-size-adjust:100%}' +
    '#rk3m *{box-sizing:border-box}#rk3m .tp{height:14px;flex:none;background:repeating-linear-gradient(-45deg,#F5B700 0 18px,#111 18px 36px)}' +
    '#rk3m .in{flex:1;display:flex;align-items:center;justify-content:center;padding:32px max(16px,env(safe-area-inset-right,0px)) 32px max(16px,env(safe-area-inset-left,0px))}' +
    '#rk3m .cd0{width:min(740px,100%);text-align:center;display:flex;flex-direction:column;align-items:center;gap:16px}' +
    '#rk3m .br{font-weight:700;color:#C3CCD8;font-size:14px;letter-spacing:.02em}' +
    '#rk3m .gr{width:76px;height:76px;color:#F5B700;border:0;background:none;padding:0;cursor:default;-webkit-tap-highlight-color:transparent}#rk3m .gr svg{width:100%;height:100%;animation:rk3sp 12s linear infinite}' +
    '@keyframes rk3sp{to{transform:rotate(360deg)}}@keyframes rk3pl{50%{opacity:.25}}' +
    '#rk3m .bd{display:inline-flex;align-items:center;gap:8px;border:1px solid #5C4A10;background:#2A2208;color:#F5B700;border-radius:999px;padding:5px 14px;font-size:12.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}' +
    '#rk3m .bd i{width:8px;height:8px;border-radius:50%;background:#F5B700;animation:rk3pl 1.6s ease-in-out infinite}' +
    '#rk3m h1{margin:0;font-size:clamp(24px,4.2vw,38px);line-height:1.15;font-weight:700;color:#EEF2F7}' +
    '#rk3m .ld{margin:0;max-width:60ch;color:#C3CCD8;font-size:15.5px}#rk3m .ps{margin:0;max-width:60ch;color:#F5D46B;font-size:14.5px}' +
    '#rk3m .cl{margin:4px 0 0;font-size:12.5px;letter-spacing:.08em;text-transform:uppercase;color:#8E9AAD;font-weight:600}' +
    '#rk3m .cd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;width:min(500px,100%)}' +
    '#rk3m .u{background:#152033;border:1px solid #2A3A55;border-radius:10px;padding:12px 4px 9px;display:flex;flex-direction:column;align-items:center;gap:2px}' +
    '#rk3m .u b{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:clamp(28px,6vw,44px);font-weight:600;line-height:1;font-variant-numeric:tabular-nums;color:#EEF2F7}' +
    '#rk3m .u span{font-size:11.5px;color:#8E9AAD;letter-spacing:.06em;text-transform:uppercase}' +
    '#rk3m .bar{width:min(500px,100%);height:6px;border-radius:3px;background:#1C2A40;overflow:hidden}#rk3m .bar i{display:block;height:100%;background:#F5B700;border-radius:3px}' +
    '#rk3m .sc{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 18px;font-size:14px;color:#C3CCD8}#rk3m .sc b{color:#EEF2F7;font-weight:600}' +
    '#rk3m .nf{width:100%;max-width:520px;text-align:left;background:#152033;border:1px solid #2A3A55;border-radius:10px;padding:14px 16px;font-size:14px;color:#C3CCD8}#rk3m .nf b{display:block;color:#EEF2F7;margin-bottom:4px}' +
    '#rk3m .dn{border:1px solid #1E5B3C;background:#0F2A1D;color:#9BE3BF;border-radius:10px;padding:12px 16px;font-size:14px}' +
    '#rk3m .bt{min-height:44px;padding:0 18px;border-radius:10px;border:1px solid #2A3A55;background:#152033;color:#EEF2F7;font-weight:600;font-size:14px;cursor:pointer}' +
    '#rk3m .ft{color:#8E9AAD;font-size:13px;padding:16px;text-align:center;border-top:1px solid #2A3A55}' +
    '#rk3m .lg{position:fixed;inset:0;background:rgba(5,8,14,.72);display:flex;align-items:center;justify-content:center;padding:16px}' +
    '#rk3m .lg form{width:min(360px,100%);background:#fff;color:#1F2328;border-radius:8px;padding:20px;display:flex;flex-direction:column;gap:10px;text-align:left}' +
    '#rk3m .lg input{border:1px solid #C4C9D1;border-radius:4px;padding:9px 10px;font-size:15px;color:#1F2328;width:100%}' +
    '#rk3m .lg .e{font-size:13px;color:#A1262C;min-height:18px}#rk3m .lg .a{display:flex;gap:8px;justify-content:flex-end}' +
    '#rk3m .lg button{height:38px;padding:0 16px;border-radius:4px;border:1px solid #C4C9D1;background:#fff;color:#1F2328;font-size:14px;cursor:pointer}#rk3m .lg button.p{background:#1F4E8C;border-color:#1F4E8C;color:#fff;font-weight:600}' +
    '#rk3m :focus-visible{outline:2px solid #F5B700;outline-offset:2px}' +
    '@media (prefers-reduced-motion:reduce){#rk3m .gr svg,#rk3m .bd i{animation:none}}' +
    '#rk3bar{position:fixed;left:0;right:0;top:0;z-index:2147482000;background:#F5B700;color:#1A1300;font:600 13.5px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;padding:7px max(16px,env(safe-area-inset-right,0px)) 7px max(16px,env(safe-area-inset-left,0px));box-shadow:0 2px 8px rgba(0,0,0,.18)}' +
    '#rk3info{position:fixed;left:50%;bottom:max(16px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147481000;width:min(460px,calc(100% - 32px));background:#fff;color:#1F2328;border:1px solid #E3C766;border-left:5px solid #F5B700;border-radius:10px;box-shadow:0 10px 30px rgba(15,23,42,.22);padding:14px 16px 12px;font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}' +
    '#rk3info b.t{display:block;font-size:15px;margin-bottom:2px}#rk3info .w{margin:6px 0 0;padding:8px 10px;border-radius:8px;background:#FFF8E1;color:#5B4300;font-weight:600}#rk3info .w span{font-weight:800}' +
    '#rk3info p{margin:6px 0 0}#rk3info .ps{color:#5E6672}#rk3info .a{display:flex;justify-content:flex-end;margin-top:10px}#rk3info button{min-height:38px;padding:0 18px;border-radius:8px;border:1px solid #1F4E8C;background:#1F4E8C;color:#fff;font-weight:600;font-size:14px;cursor:pointer}' +
    '@media (min-width:900px){#rk3info{left:auto;right:24px;transform:none;bottom:24px}}' +
    '@media (prefers-color-scheme:dark){#rk3info{background:#152033;color:#EEF2F7;border-color:#5C4A10}#rk3info .w{background:#2A2208;color:#F5D46B}#rk3info .ps{color:#C3CCD8}}' +
    '#rk3run{position:fixed;left:0;right:0;z-index:2147481500;height:30px;overflow:hidden;background:#F5B700;color:#1A1300;font:600 13px/30px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.18)}#rk3run.at{top:0}#rk3run.ab{bottom:0;padding-bottom:env(safe-area-inset-bottom,0px);height:calc(30px + env(safe-area-inset-bottom,0px))}' +
    '#rk3run .tr{display:inline-flex;animation:rk3mq 40s linear infinite;will-change:transform}#rk3run .it{display:inline-flex;gap:0;padding-right:60px}#rk3run .it>*{padding:0 14px;border-right:1px solid rgba(26,19,0,.25)}#rk3run .it>b:first-child{background:#1A1300;color:#F5B700;letter-spacing:.04em}#rk3run:hover .tr{animation-play-state:paused}' +
    '@keyframes rk3mq{to{transform:translateX(-50%)}}@media (prefers-reduced-motion:reduce){#rk3run{white-space:normal;height:auto;line-height:1.4;padding:4px 0}#rk3run .tr{animation:none;display:block}#rk3run .it[aria-hidden]{display:none}#rk3run .it{flex-wrap:wrap;padding:0}}' +
    'html.rk3-run #view-admin{top:30px}html.rk3-runb body{padding-bottom:calc(32px + env(safe-area-inset-bottom,0px))}' +
    '#rk3bar b{font-family:ui-monospace,Menlo,Consolas,monospace}#rk3bar button{margin-left:auto;border:1px solid #1A1300;background:transparent;color:#1A1300;border-radius:3px;padding:3px 12px;font-weight:700;cursor:pointer}';
  var GEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  function gaya() { if (document.getElementById('rk3m-css')) return; var st = document.createElement('style'); st.id = 'rk3m-css'; st.textContent = CSS; (document.head || document.documentElement).appendChild(st); }

  function tampil() {
    gaya();
    var app = PAGE === 'pic' || PAGE === 'riksa';
    var judul = app ? 'Aplikasi Sedang Dalam Pemeliharaan' : 'Layanan Sedang Dalam Pemeliharaan';
    var lead = app ? (PAGE === 'pic' ? 'Portal PIC' : 'Aplikasi Riksa Uji') + ' sementara tidak dapat digunakan karena sedang dilakukan pemeliharaan sistem untuk meningkatkan kinerja, keamanan, dan keandalan layanan.'
      : 'Kami sedang melakukan pemeliharaan terjadwal untuk meningkatkan kinerja, keamanan, dan keandalan layanan RuangK3. Selama proses ini, website dan aplikasi untuk sementara tidak dapat diakses.';
    var info = app ? '<div class="nf"><b>Isian di HP tetap tersimpan</b>Data yang sudah Anda isi tersimpan aman di HP ini dan akan dikirim otomatis setelah layanan kembali normal. Mohon tidak menghapus data aplikasi.</div>'
      : '<div class="nf"><b>Data Anda tetap aman</b>Seluruh data kegiatan, peserta, dan laporan tersimpan dengan aman dan tidak terpengaruh oleh pemeliharaan ini.</div>';
    if (!root) {
      root = document.createElement('div'); root.id = 'rk3m'; root.setAttribute('role', 'alertdialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'rk3m-t');
      (document.body || document.documentElement).appendChild(root);
      try { document.documentElement.style.overflow = 'hidden'; } catch (e) { }
    }
    root.innerHTML = '<div class="tp" aria-hidden="true"></div><div class="in"><div class="cd0">' +
      '<div class="br">RuangK3 · Pusat Edukasi &amp; Informasi K3</div>' +
      '<button type="button" class="gr" tabindex="-1" aria-hidden="true">' + GEAR + '</button>' +
      '<span class="bd"><i aria-hidden="true"></i>Pemeliharaan sistem terjadwal</span>' +
      '<h1 id="rk3m-t">' + judul + '</h1><p class="ld">' + lead + '</p>' + (cfg && cfg.pesan ? '<p class="ps">' + esc(String(cfg.pesan).slice(0, 400)) + '</p>' : '') +
      '<p class="cl" data-cl>Layanan diperkirakan kembali normal dalam</p>' +
      '<div class="cd" role="timer" aria-label="Sisa waktu pemeliharaan"><div class="u"><b data-k="d">00</b><span>Hari</span></div><div class="u"><b data-k="h">00</b><span>Jam</span></div><div class="u"><b data-k="m">00</b><span>Menit</span></div><div class="u"><b data-k="s">00</b><span>Detik</span></div></div>' +
      '<div class="bar" aria-hidden="true"><i data-bar style="width:0%"></i></div>' +
      '<div class="sc">' + (cfg && cfg.mulai ? '<span>Mulai: <b>' + fmt(+cfg.mulai) + '</b></span>' : '') + '<span>Perkiraan selesai: <b>' + fmt(+cfg.selesai) + '</b></span></div>' +
      '<div class="dn" data-dn hidden role="status"></div>' + info +
      (app ? '<button type="button" class="bt" data-cek>Periksa lagi</button>' : '') +
      '</div></div><div class="ft">Terima kasih atas pengertian dan kesabaran Anda. — Tim RuangK3</div><div class="tp" aria-hidden="true"></div>';
    shown = true;
    var cek = root.querySelector('[data-cek]'); if (cek) cek.onclick = function () { cek.textContent = 'Memeriksa…'; periksa().then(function () { if (cek.isConnected) cek.textContent = 'Masih dalam pemeliharaan · Periksa lagi'; }); };
    if (PAGE === 'web') pintu(root.querySelector('.gr'));
    clearInterval(timer); detik(); timer = setInterval(detik, 1000);
  }
  function detik() {
    if (!root || !cfg) return;
    var now = Date.now() + OFF, sel = +cfg.selesai || now, mul = +cfg.mulai || (+cfg.t || now), sisa = Math.max(0, sel - now), tot = Math.max(1, sel - mul);
    var d = Math.floor(sisa / 864e5), h = Math.floor(sisa / 36e5) % 24, m = Math.floor(sisa / 6e4) % 60, s = Math.floor(sisa / 1e3) % 60;
    function set(k, v) { var e = root.querySelector('[data-k="' + k + '"]'); if (e) e.textContent = p2(v); }
    set('d', d); set('h', h); set('m', m); set('s', s);
    var b = root.querySelector('[data-bar]'); if (b) b.style.width = Math.min(100, Math.max(0, (1 - sisa / tot) * 100)).toFixed(1) + '%';
    if (sisa === 0 && !finishing) { var c = root.querySelector('[data-cl]'); if (c) c.textContent = 'Memeriksa status layanan…'; periksa(); }
  }

  // ---------- selesai: buang simpanan lama, muat versi terbaru ----------
  function selesai() {
    if (finishing) return; finishing = true; clearInterval(timer);
    if (root) {
      var dn = root.querySelector('[data-dn]'), cl = root.querySelector('[data-cl]');
      if (cl) cl.textContent = 'Pemeliharaan selesai';
      if (dn) { dn.hidden = false; dn.textContent = PAGE === 'pic' || PAGE === 'riksa' ? 'Pemeliharaan selesai. Aplikasi diperbarui ke versi terbaru dan dimuat ulang otomatis.' : 'Pemeliharaan telah selesai. Halaman akan dimuat ulang otomatis dengan versi terbaru dalam beberapa detik.'; }
    }
    var tugas = [];
    try { if (window.caches && caches.keys) tugas.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); })); } catch (e) { }
    try { if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) tugas.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); })); } catch (e) { }
    ls(BY, null);
    Promise.all(tugas).catch(function () { }).then(function () {
      setTimeout(function () { var u = location.pathname + (location.search ? location.search + '&' : '?') + 'mv=' + Date.now() + location.hash; location.replace(u); }, 2500);
    });
  }

  // ---------- pintu tersembunyi Admin Utama (website): ketuk roda gigi 5x dalam 3 detik ----------
  function pintu(g) {
    if (!g) return; var n = 0, t0 = 0;
    g.addEventListener('click', function () { var t = Date.now(); n = t - t0 < 3000 ? n + 1 : 1; t0 = t; if (n >= 5) { n = 0; bukaLogin(); } });
  }
  function bukaLogin() {
    if (!root || root.querySelector('.lg')) return;
    var w = document.createElement('div'); w.className = 'lg';
    w.innerHTML = '<form><b style="font-size:17px">Akses Admin Utama</b><span style="font-size:13px;color:#5E6672">Selama pemeliharaan hanya Admin Utama yang dapat masuk.</span><label style="display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600">PIN Admin Utama<input type="password" autocomplete="current-password" required></label><span class="e" role="alert"></span><div class="a"><button type="button" data-x>Batal</button><button type="submit" class="p">Masuk</button></div></form>';
    root.appendChild(w);
    var f = w.querySelector('form'), inp = w.querySelector('input'), er = w.querySelector('.e');
    setTimeout(function () { inp.focus(); }, 30);
    w.querySelector('[data-x]').onclick = function () { w.remove(); };
    f.onsubmit = function (e) {
      e.preventDefault();
      if (inp.value !== 'admin123') { er.textContent = 'Akses ditolak. Selama pemeliharaan hanya Admin Utama yang dapat masuk.'; inp.value = ''; return; }
      var pin = inp.value; ls(BY, kunci(cfg)); tutup(); masukAdmin(pin); bilah();
    };
  }
  function masukAdmin(pin) { // jalankan login admin yang sudah ada di website (form-login-admin), tunggu modul halaman siap
    var k = 0, it = setInterval(function () {
      var inp = document.getElementById('input-pin-admin'), form = document.getElementById('form-login-admin');
      if (inp && form && typeof window.openAdminView === 'function') { clearInterval(it); inp.value = pin; if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true })); }
      else if (++k > 60) clearInterval(it);
    }, 300);
  }
  function tutup() { if (root) { root.remove(); root = null; } shown = false; clearInterval(timer); try { document.documentElement.style.overflow = ''; } catch (e) { } }

  // ---------- bilah kuning untuk Admin Utama yang sudah masuk saat pemeliharaan ----------
  var barT = 0;
  function bilah() {
    if (PAGE !== 'web') return;
    var on = berlaku(cfg) && lewat(cfg), b = document.getElementById('rk3bar');
    if (!on) { if (b) { b.remove(); geser(!!document.getElementById('rk3run')); } clearInterval(barT); return; }
    geser(true);
    gaya();
    if (!b) {
      b = document.createElement('div'); b.id = 'rk3bar'; b.setAttribute('role', 'status');
      b.innerHTML = '<span>⚙ Mode pemeliharaan sedang AKTIF. Pengunjung, peserta, dan PIC melihat halaman pemeliharaan.</span><span style="font-weight:500">Sisa waktu: <b data-sisa></b></span><button type="button">Matikan sekarang</button>';
      (document.body || document.documentElement).appendChild(b);
      b.querySelector('button').onclick = function () {
        var btn = this; if (typeof window.rk3MaintSet !== 'function') { alertMsg('Buka panel admin lalu matikan dari menu Mode Pemeliharaan.'); return; }
        btn.disabled = true; btn.textContent = 'Mematikan…';
        window.rk3MaintSet({ aktif: false }).then(function () { cfg = Object.assign({}, cfg, { aktif: false }); bilah(); }).catch(function (e) { btn.disabled = false; btn.textContent = 'Matikan sekarang'; alertMsg('Gagal mematikan: ' + ((e && e.message) || 'cek internet')); });
      };
    }
    var upd = function () { var x = Math.max(0, (+cfg.selesai || 0) - now()), s = b.querySelector('[data-sisa]'); if (s) s.textContent = p2(Math.floor(x / 36e5)) + ':' + p2(Math.floor(x / 6e4) % 60) + ':' + p2(Math.floor(x / 1e3) % 60); if (!x) bilah(); };
    clearInterval(barT); upd(); barT = setInterval(upd, 1000);
  }
  function alertMsg(m) { if (typeof window.showToast === 'function') window.showToast(m, 'error'); else { try { console.warn(m); } catch (e) { } } }

  // ---------- pemberitahuan pemeliharaan TERJADWAL: teks berjalan (2026-12-26, permintaan Adrian; menggantikan pop up "Mengerti") ----------
  // Website: SEMUA admin yang login (Admin Utama, LPMI01, LPMI02, instruktur, tim; bukan peserta/pengunjung). APK PIC, Riksa Uji, aplikasi marketing: semua pengguna.
  // Tampil terus (tidak bisa ditutup) dari jadwal disimpan sampai jam mulai; pada jam mulai halaman tertutup layar pemeliharaan (Admin Utama: bilah kuning).
  var infoT = 0;
  function terjadwal(c) {
    if (!c || c.aktif !== true) return false;
    var n = now(), mul = +c.mulai || 0, sel = +c.selesai || 0;
    if (!mul || mul <= n || (sel && sel <= mul)) return false;
    var tg = c.target; if (tg && typeof tg === 'object' && tg[TG] === false) return false;
    return true;
  }
  function untukSaya() { // 2026-12-26 (permintaan Adrian): teks berjalan tampil di SEMUA aplikasi; website utama hanya untuk admin yang login
    if (PAGE !== 'web') return true;
    var r = window.__rk3AdminPeran; return !!r && r !== 'peserta';
  }
  function lama(ms) { var t = Math.max(1, Math.ceil(ms / 6e4)), d = Math.floor(t / 1440), h = Math.floor(t % 1440 / 60), m = t % 60, o = []; if (d) o.push(d + ' hari'); if (h) o.push(h + ' jam'); if (!d && (m || !o.length)) o.push(m + ' menit'); return o.join(' '); }
  function geser(on) { try { document.documentElement.classList.toggle('rk3-run', !!on); document.documentElement.classList.toggle('rk3-runb', !!document.getElementById('rk3run') && PAGE !== 'web'); } catch (e) { } }
  function infoTutup() { var b = document.getElementById('rk3run'); if (b) b.remove(); clearInterval(infoT); geser(!!document.getElementById('rk3bar')); }
  function info() {
    var lama0 = document.getElementById('rk3info'); if (lama0) lama0.remove(); // pop up versi lama
    if (!cfg || !terjadwal(cfg) || !untukSaya() || window.RK3_MAINT_PREVIEW) { infoTutup(); return; }
    gaya();
    var kk = kunci(cfg) + ':' + (+cfg.mulai), b = document.getElementById('rk3run');
    var apa = NAMA || (PAGE === 'pic' ? 'Portal PIC' : PAGE === 'riksa' ? 'Aplikasi Riksa Uji' : PAGE === 'mk' ? 'Aplikasi marketing' : PAGE === 'link' ? 'Halaman ini' : 'Website dan panel admin RuangK3');
    var tg = cfg.target && typeof cfg.target === 'object' ? cfg.target : {}, nm = { web: 'website & panel admin', pic: 'Portal PIC', riksa: 'Riksa Uji', link: 'halaman link peserta' };
    var kena = ['web', 'pic', 'riksa', 'link'].filter(function (k) { return tg[k] !== false; }).map(function (k) { return nm[k]; }).join(', ');
    if (!b || b.getAttribute('data-k') !== kk) {
      if (b) b.remove();
      var isi = '<b>⚙ PEMELIHARAAN SISTEM TERJADWAL</b><span>Dimulai dalam <b data-mulai></b></span><span>Mulai: <b>' + esc(fmt(+cfg.mulai)) + '</b></span><span>Perkiraan selesai: <b>' + esc(fmt(+cfg.selesai)) + '</b></span>' +
        '<span>' + esc(apa) + ' tidak dapat digunakan selama pemeliharaan' + (kena ? ' (berlaku untuk: ' + esc(kena) + ')' : '') + '</span>' +
        '<span>' + (PAGE === 'link' ? 'Selesaikan & kirim isian Anda sebelum waktu mulai' : PAGE !== 'pic' && PAGE !== 'riksa' ? 'Simpan pekerjaan Anda sebelum waktu mulai' : 'Isian di HP tetap tersimpan dan dikirim otomatis setelah selesai; kirim dulu yang belum terkirim bila sempat') + '</span>' +
        (cfg.pesan ? '<span>' + esc(String(cfg.pesan).slice(0, 300)) + '</span>' : '');
      b = document.createElement('div'); b.id = 'rk3run'; b.setAttribute('role', 'status'); b.setAttribute('data-k', kk); b.className = PAGE === 'web' ? 'at' : 'ab';
      b.innerHTML = '<div class="tr"><div class="it">' + isi + '</div><div class="it" aria-hidden="true">' + isi + '</div></div>';
      (document.body || document.documentElement).appendChild(b);
      var it = b.querySelector('.it'), dur = Math.max(25, Math.round(((it && it.scrollWidth) || 1600) / 70)); b.querySelector('.tr').style.animationDuration = dur + 's';
    }
    geser(PAGE === 'web');
    var upd = function () { if (!cfg || !terjadwal(cfg)) { infoTutup(); return; } [].forEach.call(b.querySelectorAll('[data-mulai]'), function (e) { e.textContent = lama(+cfg.mulai - now()); }); };
    clearInterval(infoT); upd(); infoT = setInterval(upd, 30000);
  }

  // ---------- pemeriksaan berkala ----------
  function terapkan(c) {
    if (c === undefined) { if (cfg) { bilah(); info(); } return; } // gagal ambil: jadwal terakhir tetap dipakai (peran admin bisa baru saja berubah)
    cfg = c || null;
    clearTimeout(startT);
    if (berlaku(cfg) && !lewat(cfg)) { if (!shown) tampil(); }
    else if (shown) { if (!berlaku(cfg)) selesai(); else tutup(); }
    else if (cfg && cfg.aktif === true && +cfg.mulai > now() && +cfg.mulai - now() < 864e5) startT = setTimeout(function () { terapkan(cfg); periksa(); }, +cfg.mulai - now() + 500); // terjadwal: tampil tepat pada jam mulai (dinilai dari jadwal yang sudah diketahui, tidak menunggu jaringan)
    bilah(); info();
  }
  function periksa() { return ambil().then(terapkan); }
  window.RK3Maint = { periksa: periksa, cfg: function () { return cfg; }, page: PAGE, info: info, terapkan: function (c) { terapkan(c == null ? null : c); } }; // terapkan: dipakai index.html (pendengar Firebase langsung) supaya jadwal berlaku seketika
  if (window.RK3_MAINT_PREVIEW) { // halaman pratinjau admin: tampilkan tanpa mengubah apa pun
    PAGE = window.RK3_MAINT_PREVIEW.page || PAGE;
    ambil().then(function (c) { var now = Date.now(); cfg = (c && c.aktif === true && +c.selesai > now) ? c : { aktif: true, mulai: now - 30 * 60e3, selesai: now + 2 * 3600e3, pesan: (c && c.pesan) || '' }; finishing = true; tampil(); });
    return;
  }
  periksa();
  var lastP = Date.now();
  var stLama = -1; function keadaan() { return berlaku(cfg) ? 1 : terjadwal(cfg) ? 2 : 0; }
  setInterval(function () { var k = keadaan(); if (stLama !== -1 && k !== stLama) terapkan(cfg); stLama = k; }, 5000); // jadwal dinilai ulang tiap 5 dtk dari data terakhir: pemeliharaan mulai/selesai tepat waktu walau jaringan sedang lambat
  pollT = setInterval(function () { var gap = shown ? 30000 : 60000; if ((shown || !document.hidden) && Date.now() - lastP >= gap) { lastP = Date.now(); periksa(); } }, 15000); // permintaan sangat kecil (< 1 KB): dicek tiap 30 dtk saat layar tampil, tiap 1 mnt selain itu (dulu 5 mnt -> halaman yang sudah terbuka telat tertutup)
  document.addEventListener('visibilitychange', function () { if (!document.hidden) periksa(); });
  window.addEventListener('online', periksa);
})();
