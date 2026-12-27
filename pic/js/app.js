/* Portal PIC – aplikasi lapangan PIC (ruangk3.com/pic/).
   Alur: admin utama menginput kegiatan di lembar Input Kegiatan (Daftar Hadir) + membuat akun PIC → semua PIC melihat semua kegiatan; PIC login sekali (butuh sinyal) → kegiatan tersimpan di HP →
   PIC mengisi absensi TTD peserta (status Hadir/Remedial/Cancel), TTD PIC, dan foto dokumentasi, boleh tanpa sinyal →
   begitu ada sinyal, hasil terkirim otomatis ke Firebase; aplikasi Daftar Hadir (admin) menariknya ke kegiatan yang sama, lalu Word/PDF dan Google Drive memakai alur yang sudah ada.
   Semua data kerja disimpan di IndexedDB "portal-pic". */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* Jam server: penanda waktu isian (h.upd) memakai jam server supaya HP / akun yang jamnya berbeda tetap sebanding (menentukan isian siapa yang terbaru). */
let SOFF = 0, soffAt = 0;
const nowS = () => Date.now() + SOFF;
async function soffUpdate() { if (!window.PicFB || !window.PicFB.offset || Date.now() - soffAt < 300000) return; soffAt = Date.now(); try { const o = await window.PicFB.offset(); if (typeof o === 'number' && isFinite(o) && Math.abs(o) < 864e5 * 400) SOFF = o; } catch (e) { } }
const DEV = (() => { try { let v = localStorage.getItem('pic-dev'); if (!v) { v = Math.random().toString(36).slice(2, 10); localStorage.setItem('pic-dev', v); } return v; } catch (e) { return Math.random().toString(36).slice(2, 10); } })(); // penanda HP ini (akun yang sama bisa dipakai di beberapa HP)
const fnv = str => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36) + ':' + str.length; };
const LOGO = 'icons/icon-192.png';

/* ---------- penyimpanan lokal (IndexedDB) ---------- */
let dbP = null;
function db() {
  if (!dbP) dbP = new Promise((res, rej) => {
    try { const r = indexedDB.open('portal-pic', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }
    catch (e) { rej(e); }
  });
  return dbP;
}
async function idb(mode, fn) { const d = await db(); return new Promise((res, rej) => { const tx = d.transaction('kv', mode), q = fn(tx.objectStore('kv')); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }); }
const iGet = k => idb('readonly', s => s.get(k)).catch(() => null);
const iPut = (k, v) => idb('readwrite', s => s.put(v, k)).catch(() => {});
const iDel = k => idb('readwrite', s => s.delete(k)).catch(() => {});

/* ---------- keadaan ---------- */
let ME = null;            // {uid, nama, user}
let KEGS = {};            // kid -> kegiatan dari server
let H = {};               // kid -> hasil kerja di HP
let P = { screen: 'login', kid: null, kl: null, day: 0, q: '', err: '' }; // kl: alat/kelas yang sedang dibuka (kegiatan PAPA)
let syncing = false, syncErr = '', lastSync = 0, pullErr = '';
const newH = () => ({ batal: {}, remedial: {}, hadir: {}, foto: {}, foto2: {}, foto3: {}, foto4: {}, foto5: {}, foto6: {}, ttdPic: '', ttdPicNama: '', upd: 0, rev: 0, dirty: false, sent: {}, nilai: {}, nlT: {}, kel: {}, lapN: {}, materi: {}, hfoto: {}, n1: '', n2: '', gone: [], nr: {}, nrs: {}, nshared: {}, naraSeen: {}, tshared: {}, ttdpSeen: {}, tnShared: {}, selesai: false });
// batal: PIC bisa menandai (true) atau mencabut (false) secara eksplisit; bila belum disentuh, ikut tanda dari admin (peserta.batal)
/* ---------- hasil akun PIC lain (sinkron antar akun) ----------
   Semua akun PIC melihat kegiatan yang sama, jadi hasil kerja satu akun harus tampak di akun lain TANPA menunggu admin membuka website.
   OH = seluruh dh_hasil dari server (kid -> uid -> hasil). ovOf(h) menggabungkan hasil akun LAIN (urut waktu, yang terbaru menang per isian, sama seperti
   penggabungan di website). Isian sendiri dipakai bila lebih baru (h.upd >= waktu isian lain); bila belum ada isian lain, semua fungsi bekerja seperti biasa. */
let OH = {}, OHV = 0; const OVC = new Map(), KIDC = new WeakMap();
function kidOf(h) { let k = KIDC.get(h); if (k && H[k] === h) return k; k = Object.keys(H).find(x => H[x] === h) || ''; if (k) KIDC.set(h, k); return k; }
function ovBuild(kid) {
  const m = OH[kid]; if (!m || !ME) return null;
  const list = Object.entries(m).filter(([u, x]) => u !== ME.uid && x && typeof x === 'object').sort((a, b) => (a[1].upd || 0) - (b[1].upd || 0));
  if (!list.length) return null;
  const o = { batal: {}, remedial: {}, nilai: {}, kel: {}, s: { s1: {}, s2: {} }, nKota: null, materi: {}, nr: {}, hadir: {}, foto: {}, foto2: {}, foto3: {}, foto4: {}, foto5: {}, foto6: {}, ttdPic: false, ttdNama: '', nrT: {}, n1: false, n2: false, hf: {} };
  for (const [, x] of list) {
    const u = x.upd || 0, put = (t, key, v) => { t[key] = { v, u }; };
    Object.entries(x.batal || {}).forEach(([pid, v]) => put(o.batal, pid, !!v));
    Object.entries(x.remedial || {}).forEach(([pid, v]) => put(o.remedial, pid, !!v));
    Object.entries(x.nilai || {}).forEach(([pid, y]) => { if (y && typeof y === 'object') Object.entries(y).forEach(([f, v]) => { (o.nilai[pid] = o.nilai[pid] || {})[f] = { v, u }; }); });
    Object.entries(x.kel || {}).forEach(([pid, v]) => put(o.kel, pid, v));
    const l = x.lap || {};
    ['s1', 's2'].forEach(w => Object.entries(l[w] || {}).forEach(([f, v]) => put(o.s[w], f, v)));
    if (l.nKota != null) o.nKota = { v: l.nKota, u };
    Object.entries(l.hari || {}).forEach(([d, hh]) => { if (hh && hh.materi != null) put(o.materi, d, hh.materi); if (hh && Array.isArray(hh.ids)) hh.ids.forEach(i => { (o.hf[d] = o.hf[d] || new Set()).add(String(i)); }); });
    if (x.ttdN1) o.n1 = true; if (x.ttdN2) o.n2 = true;
    const nrPut = (key, r) => { if (r && typeof r === 'object') { if (r.ttd) o.nrT[key] = 1; Object.entries(r).forEach(([f, v]) => { if (f !== 'ttd') (o.nr[key] = o.nr[key] || {})[f] = { v, u }; }); } };
    Object.entries(l.nr || {}).forEach(([d, r]) => nrPut(d, r));
    Object.entries(l.nrk || {}).forEach(([kk, D]) => Object.entries(D || {}).forEach(([d, r]) => nrPut(kk + '~' + d, r)));
    Object.entries(x.hadir || {}).forEach(([pid, days]) => Object.keys(days || {}).forEach(d => { (o.hadir[pid] = o.hadir[pid] || {})[d] = 1; }));
    Object.keys(x.foto || {}).forEach(pid => { o.foto[pid] = 1; });
    FOTO_KEYS.slice(1).forEach(fk => Object.keys(x[fk] || {}).forEach(pid => { o[fk][pid] = 1; }));
    if (x.ttdPic) { o.ttdPic = true; o.ttdNama = x.ttdPicNama || x.picNama || ''; }
  }
  return o;
}
function ovOf(h) {
  if (!ME || !h) return null; const kid = kidOf(h); if (!kid || !OH[kid]) return null;
  let c = OVC.get(kid); if (!c || c.v !== OHV) { c = { v: OHV, o: ovBuild(kid) }; OVC.set(kid, c); }
  return c.o;
}
/* Status SELESAI dibagi ke semua akun PIC + admin web: dipakai tanda yang PALING BARU (h.selT / x.selT / dh_adm t).
   Tanda lama tanpa waktu (sebelum v86): dianggap selesai bila ada akun yang menandai selesai. */
function selesaiEff(kid) {
  const h = H[kid], c = [];
  if (h) c.push({ v: !!h.selesai, t: +h.selT || 0 });
  const m = OH[kid]; if (m && ME) Object.entries(m).forEach(([u, x]) => { if (u !== ME.uid && x && typeof x === 'object') c.push({ v: !!x.selesai, t: +x.selT || 0 }); });
  let a = null; try { a = ADM_LAST && ADM_LAST[kid]; } catch (e) { } if (a && typeof a === 'object') c.push({ v: !!a.fin, t: +a.t || 0 });
  let best = null; c.forEach(x => { if (x.t && (!best || x.t > best.t || (x.t === best.t && x.v))) best = x; });
  if (best) return best.v;
  return c.some(x => x.v);
}
const setSelesai = (kid, v) => { const h = hOf(kid); h.selesai = !!v; h.selT = nowS(); logA(kid, v ? 'selesai' : 'buka'); touch(kid); };
/* Nilai praktek sudah dikirim ke evaluator: dicentang PIC sebelum menekan Selesai (wajib). Tanda paling baru (h.nkT / x.nkT) menang, sama seperti status Selesai. */
function nkEff(kid) {
  const h = H[kid]; let best = h && h.nkT ? { v: !!h.nk, t: +h.nkT } : null;
  const m = OH[kid]; if (m && ME) Object.entries(m).forEach(([u, x]) => { if (u !== ME.uid && x && typeof x === 'object' && x.nkT && (!best || +x.nkT > best.t)) best = { v: !!x.nk, t: +x.nkT }; });
  return best ? best.v : false;
}
/* Tanggal & jam di watermark foto (opsional, diatur PIC per kegiatan): h.tsOff = true -> baris tanggal-jam tidak dicetak. Tanda paling baru (h.tsT / x.tsT) antar akun PIC menang. Bawaan: tampil. */
function tsEff(kid) {
  const h = H[kid]; let best = h && h.tsT ? { v: !h.tsOff, t: +h.tsT } : null;
  const m = OH[kid]; if (m && ME) Object.entries(m).forEach(([u, x]) => { if (u !== ME.uid && x && typeof x === 'object' && x.tsT && (!best || +x.tsT > best.t)) best = { v: !x.tsOff, t: +x.tsT }; });
  return best ? best.v : true;
}
const tsCard = kid => { const on = tsEff(kid); return `<label class="nkcek${on ? ' on' : ''}" style="margin:0 0 4px"><input type="checkbox" data-act="tscek"${on ? ' checked' : ''}><span><b>Tanggal &amp; jam di watermark foto</b><small>${on ? 'Foto baru diberi tanggal &amp; jam.' : 'Mati: foto baru tanpa tanggal &amp; jam (nama, kegiatan, tempat tetap).'} Berlaku untuk semua akun PIC &amp; link foto kegiatan ini.</small></span></label>`; };
/* Catatan aktivitas APK (dibaca panel "Aktivitas dari aplikasi PIC" di website). Ringkas: isian sejenis berturut-turut dalam 30 menit digabung (n bertambah). Maks. 40 entri per akun per kegiatan. */
function logA(kid, k, d) {
  const h = hOf(kid), t = nowS(), L = Array.isArray(h.log) ? h.log : (h.log = []), last = L[L.length - 1];
  if (last && last.k === k && (last.d || '') === (d || '') && t - last.t < 30 * 60e3 && !['selesai', 'buka', 'nk1', 'nk0'].includes(k)) { last.n = (last.n || 1) + 1; last.t = t; }
  else L.push(d ? { k, d, n: 1, t } : { k, n: 1, t });
  if (L.length > 40) L.splice(0, L.length - 40);
}
const ownWins = (h, x) => !x || (h.upd || 0) >= x.u; // isian sendiri dipakai bila tidak ada isian akun lain yang lebih baru
const xT = (h, pid, d) => { const o = ovOf(h); return !!(o && o.hadir[pid] && o.hadir[pid][d]); };      // TTD peserta sudah ada dari akun PIC lain
const xF = (h, pid, key) => { const o = ovOf(h); return !!(o && o[key] && o[key][pid]); }; // foto sudah ada dari akun PIC lain
const xPic = h => { const o = ovOf(h); return !!(o && o.ttdPic); };
const xNrT = (h, key) => { const o = ovOf(h); return !!(o && o.nrT[key]); };     // TTD narasumber sudah ada dari akun PIC lain
const nrTtdSrc = (h, k, key) => (h.nrs && h.nrs[key]) ? 'own' : xNrT(h, key) ? 'pic' : (k && nrAdmin(k, key).ttd) ? 'web' : ''; // asal TTD narasumber: HP ini / PIC lain / website
const nrOnline = r => !!r && /kemnaker/i.test([r.kid, r.nama, r.inst].join(' ')); // narasumber Kemnaker: TTD otomatis "Online" (tidak perlu tanda tangan)
const nrTtd = (h, key, k) => !!nrTtdSrc(h, k, key) || nrOnline(nrOf(h, k, key));
const nTtdSrc = (h, k, n) => h['n' + n] ? 'own' : (ovOf(h) && ovOf(h)['n' + n]) ? 'pic' : (k && LAPK(k)['s' + n + 'ttd']) ? 'web' : ''; // asal TTD penandatangan daftar nilai
const nTtd = (h, n, k) => !!nTtdSrc(h, k, n);           // TTD penandatangan daftar nilai (sendiri / PIC lain / website)
const TTD_TXT = { own: '✓ Sudah TTD', pic: '✓ Sudah TTD · diisi PIC lain', web: '✓ Sudah TTD · sudah ada di website', online: '✓ TTD: Online' };
const ttdBadge = src => src ? `<span class="tgd ok">${TTD_TXT[src]}</span>` : '<span class="tgd no">Belum TTD</span>';
const hfN = (h, d) => ((h.hfoto && h.hfoto[d]) || []).length + (() => { const o = ovOf(h), st = o && o.hf[d]; return st ? st.size : 0; })(); // foto dokumentasi harian (sendiri + PIC lain)
/* ---------- gambar milik akun PIC lain ----------
   Selain tanda (✔), gambar akun PIC lain (TTD peserta, foto peserta, foto dokumentasi harian, TTD PIC/narasumber/penandatangan) diunduh di latar untuk kegiatan yang sedang dibuka,
   disimpan di HP (cache) dan ditampilkan lengkap dengan nama PIC yang mengunggah. XM[kid][kunci] = gambar, XH = sidik gambar yang sudah diunduh. */
const XM = {}, XH = {}; let xmBusy = false; const xmSig = {};
const me4u = uid => String(uid || 'x').replace(/[^a-z0-9]/gi, '').slice(0, 4).toLowerCase() || 'x';
function xmPlan(kid) { // daftar gambar akun PIC LAIN yang tercatat di server: [{key, uid, nama, hs}] (yang terbaru menimpa)
  const m = OH[kid]; if (!m || !ME) return [];
  const h = hOf(kid), own = new Set(mediaList(h).map(x => x[0])), out = new Map();
  Object.entries(m).filter(([u, x]) => u !== ME.uid && x && typeof x === 'object').sort((a, b) => (a[1].upd || 0) - (b[1].upd || 0)).forEach(([uid, x]) => {
    const nama = x.picNama || 'PIC lain', mh = x.mh || {}, add = key => { if (!own.has(key)) out.set(key, { key, uid, nama, hs: String(mh[key] || '') }); };
    Object.entries(x.hadir || {}).forEach(([pid, days]) => Object.keys(days || {}).forEach(d => add(`s_${pid}_${d}`)));
    FOTO_KEYS.forEach(fk => Object.keys(x[fk] || {}).forEach(pid => add(fMk(fk) + pid)));
    if (x.ttdPic) add('pic'); if (x.ttdN1) add('n1'); if (x.ttdN2) add('n2');
    const l = x.lap || {}, nrT = (key, r) => { if (r && typeof r === 'object' && r.ttd) add('nr_' + key); };
    Object.entries(l.nr || {}).forEach(([d, r]) => nrT(d, r)); Object.entries(l.nrk || {}).forEach(([kk, D]) => Object.entries(D || {}).forEach(([d, r]) => nrT(kk + '~' + d, r)));
    Object.entries(l.hari || {}).forEach(([d, hh]) => ((hh && hh.ids) || []).forEach(i => add(`d_${d}_${me4u(uid)}_${i}`)));
  });
  return [...out.values()];
}
const xmGet = (kid, key) => (XM[kid] && XM[kid][key]) || '';
async function xmLoad(kid) {
  if (xmBusy || !fbOk() || !window.PicFB.mediaOne || !online() || !OH[kid]) return;
  const sg = OHV + '|' + kid; if (xmSig[kid] === sg) return;
  xmBusy = true; let gagal = false, n = 0;
  try {
    if (!XM[kid]) { const c = await iGet('x:' + kid); XM[kid] = (c && c.m) || {}; XH[kid] = (c && c.h) || {}; }
    const plan = xmPlan(kid), ada = new Set(plan.map(x => x.key)); let dirty = false;
    Object.keys(XM[kid]).forEach(k => { if (!ada.has(k)) { delete XM[kid][k]; delete XH[kid][k]; dirty = true; } }); // sudah tidak ada di server / sudah jadi milik HP ini
    const need = plan.filter(x => !XM[kid][x.key] || (x.hs && XH[kid][x.key] !== x.hs)); let nx = 0;
    await Promise.all(Array.from({ length: Math.min(3, need.length) }, async () => {
      while (nx < need.length) {
        const x = need[nx++];
        try { const u = await window.PicFB.mediaOne(kid, x.key); if (typeof u === 'string' && u) { XM[kid][x.key] = u; XH[kid][x.key] = x.hs || '1'; dirty = true; if (++n % (P.screen === 'wrd' ? 12 : 3) === 0) renderSoft(); } } catch (e) { gagal = true; }
      }
    }));
    if (dirty) iPut('x:' + kid, { m: XM[kid], h: XH[kid] });
  } catch (e) { gagal = true; }
  finally { xmBusy = false; if (!gagal) xmSig[kid] = sg; if (n) renderSoft(); if (P.kid && P.kid !== kid) xmKick(); else if (!gagal && xmSig[kid] !== OHV + '|' + kid) xmKick(); }
}
/* WM = gambar yang hanya dikerjakan di WEBSITE (admin utama / LPMI01): website mengunggahnya ke dh_wmedia/{kid}/{kunci} + sidik di dh_wmedia_st; dikirim ke semua APK lewat tanda `wm` di data kegiatan. */
const WM = {}, WH = {}; let wmBusy = false; const wmSig = {};
const wmGet = (kid, key) => (WM[kid] && WM[kid][key]) || '';
const wmDay = (kid, d) => Object.keys(WM[kid] || {}).filter(x => x.startsWith('wd_' + d + '_')).sort((a, b) => (+a.split('_').pop() || 0) - (+b.split('_').pop() || 0));
async function wmLoad(kid) {
  const k = KEGS[kid]; if (wmBusy || !k || !fbOk() || !window.PicFB.wmOne || !online()) return;
  const sg = String(k.wm || ''); if (wmSig[kid] === sg) return;
  wmBusy = true; let gagal = false, n = 0;
  try {
    let c = null; if (!WM[kid]) { c = await iGet('w:' + kid); WM[kid] = (c && c.m) || {}; WH[kid] = (c && c.h) || {}; if (c && (c.sig || '') === sg) { wmSig[kid] = sg; return; } }
    if (!sg) { if (Object.keys(WM[kid]).length) { WM[kid] = {}; WH[kid] = {}; iPut('w:' + kid, { m: {}, h: {}, sig: '' }); renderSoft(); } wmSig[kid] = sg; return; }
    const st = await window.PicFB.wmSt(kid); let dirty = false;
    Object.keys(WM[kid]).forEach(x => { if (!(x in st)) { delete WM[kid][x]; delete WH[kid][x]; dirty = true; } });
    const need = Object.keys(st).filter(x => !WM[kid][x] || WH[kid][x] !== String(st[x])); let nx = 0;
    await Promise.all(Array.from({ length: Math.min(3, need.length) }, async () => {
      while (nx < need.length) {
        const key = need[nx++];
        try { const u = await window.PicFB.wmOne(kid, key); if (typeof u === 'string' && u) { WM[kid][key] = u; WH[kid][key] = String(st[key]); dirty = true; if (++n % (P.screen === 'wrd' ? 12 : 3) === 0) renderSoft(); } } catch (e) { gagal = true; }
      }
    }));
    if (dirty || !c || c.sig !== sg) iPut('w:' + kid, { m: WM[kid], h: WH[kid], sig: gagal ? '' : sg });
  } catch (e) { gagal = true; }
  finally { wmBusy = false; if (!gagal) wmSig[kid] = sg; if (n) renderSoft(); }
}
function xmKick() { if (P.kid && KEGS[P.kid] && ME) { xmLoad(P.kid).catch(() => { }); wmLoad(P.kid).catch(() => { }); } }
const isBatal = (h, p) => { const o = ovOf(h), x = o && o.batal[p.id]; if ((p.id in h.batal) && ownWins(h, x)) return !!h.batal[p.id]; return x ? x.v : !!p.batal; };
// Remedial (baris kuning di daftar hadir): hanya tanda tangan di HARI TERAKHIR; Cancel (merah) tidak ikut absensi.
const isRem = (h, p) => { if (isBatal(h, p)) return false; const o = ovOf(h), x = o && o.remedial[p.id]; if (h.remedial && (p.id in h.remedial) && ownWins(h, x)) return !!h.remedial[p.id]; return x ? x.v : !!p.remedial; };
/* Data yang sudah diisi di WEBSITE (dikirim admin lewat kegiatan): wt = tanggal TTD peserta, wf/wf2 = foto. Dianggap sudah beres di APK. */
const webT = (p, d) => !!(p && p.wt && p.wt[d]);
const sudahTtd = (h, p, d) => !!(h.hadir[p.id] && h.hadir[p.id][d]) || webT(p, d) || xT(h, p.id, d);
const webF = (p, key) => !!(p && p[wfKey(key)]);
const fotoAda = (h, p, key) => !!(h[key] && h[key][p.id]) || webF(p, key) || xF(h, p.id, key);
// hari yang dipakai peserta: alat selain Kelas 1 pada kegiatan >4 hari hanya 4 hari pertama (k.hk[kunciAlat] dikirim website)
const hariPeserta = (k, p) => { const hk = k && k.hk && p && p.kelas ? k.hk[kelasKey(p.kelas)] : null, a = hk ? (Array.isArray(hk) ? hk : Object.values(hk)) : null; return a && a.length ? a : ((k && k.tgl) || []); };
const perluHari = (h, p, d, days, k) => { if (isBatal(h, p)) return false; const pd = k ? hariPeserta(k, p) : days; return pd.includes(d) && (!isRem(h, p) || d === pd[pd.length - 1]); };
const absDays = k => { const kl = k && curKl(k), hk = kl && k.hk && k.hk[kelasKey(kl)], a = hk ? (Array.isArray(hk) ? hk : Object.values(hk)) : null; return a && a.length ? a : ((k && k.tgl) || []); }; // hari yang tampil di tab absensi: alat selain Kelas 1 hanya 4 hari
const ttdOrgOk = (h, k) => !!h.ttdPic || !!(k && k.ttdWeb) || xPic(h);
const hOf = kid => { const h = (H[kid] = H[kid] || newH()); if (!h.ren1) b3Ren(h); FOTO_KEYS.slice(1).forEach(f => { if (!h[f]) h[f] = {}; }); ['nilai', 'nlT', 'kel', 'lapN', 'materi', 'hfoto'].forEach(f => { if (!h[f]) h[f] = {}; }); if (!h.gone) h.gone = []; if (!h.nr) h.nr = {}; if (!h.nrs) h.nrs = {}; if (!h.nshared) h.nshared = {}; if (!h.naraSeen) h.naraSeen = {}; if (!h.tshared) h.tshared = {}; if (!h.ttdpSeen) h.ttdpSeen = {}; if (!h.tnShared) h.tnShared = {}; if (h.n1 == null) h.n1 = ''; if (h.n2 == null) h.n2 = ''; return h; }; // foto2 = foto ke-2 (kegiatan Damkar)
const FOTO_KEYS = ['foto', 'foto2', 'foto3', 'foto4', 'foto5', 'foto6'], KELAS_FOTO5 = 'ahli k3 muda lingkungan kerja', KELAS_FOTO6 = 'ahli k3 pesawat tenaga dan produksi'; // PTP "Ahli K3 Pesawat Tenaga dan Produksi": 6 foto = Foto Dokumentasi Hari 1/2/3 x 2 foto (foto+foto2, foto3+foto4, foto5+foto6) // program B3 "Ahli K3 Muda Lingkungan Kerja": 5 foto per peserta
const fotoNo = key => (key === 'foto' ? 1 : +String(key).slice(4) || 1), fotoHr = key => Math.ceil(fotoNo(key) / 2), fotoLbl = (key, n) => (n === 6 ? `Hari ${fotoHr(key)} · Foto ${2 - fotoNo(key) % 2}` : 'Foto ' + fotoNo(key)), fMk = key => 'f' + (key === 'foto' ? '' : key.slice(4)) + '_', wfKey = key => 'wf' + (key === 'foto' ? '' : key.slice(4));
const FOTO_SATU = [{ kelas: 'teknisi ruang terbatas', awal: '2026-10-29', akhir: '2026-11-02' }, { kelas: 'deteksi gas', awal: '2026-10-24', akhir: '2026-10-26' }, { kelas: 'petugas k3 kimia', awal: '2026-10-27', akhir: '2026-11-01' }]; // pengecualian: kegiatan ini hanya 1 foto per peserta (sama dengan website)
const fotoSatu = k => { if (!k || !(k.b3 || k.jenis === 'b3')) return false; const h = (k.tgl || []).filter(Boolean).slice().sort(); if (!h.length) return false; const ks = kelasArr(k).map(x => String(x || '').replace(/\s+/g, ' ').trim().toLowerCase()); return FOTO_SATU.some(r => h[0] >= r.awal && h[h.length - 1] <= r.akhir && ks.some(x => x.includes(r.kelas))); };
const fotoDua = k => !!(k && !fotoSatu(k) && (k.damkar || k.b3));
const fotoN = (k, p) => { if (fotoSatu(k)) return 1; if (k && k.b3) { const ks = k.kelas ? (Array.isArray(k.kelas) ? k.kelas : Object.values(k.kelas)) : [], kl = String((p && p.kelas) || '').replace(/\s+/g, ' ').trim() || (ks.length === 1 ? ks[0] : ''); if (kl.toLowerCase() === KELAS_FOTO5 || kl.toLowerCase() === 'ahli k3 muda bidang lingkungan kerja') return 5; if (kl.toLowerCase() === KELAS_FOTO6) return 6; } return fotoDua(k) ? 2 : 1; };
const fotoKeysP = (k, p) => FOTO_KEYS.slice(0, fotoN(k, p)); // 2 foto per peserta: Damkar & K3 Lingkungan Kerja B3 (k.b3 sudah ada di kegiatan lama, jadi tidak perlu menunggu website mengirim ulang)
const fotoLengkap = (k, h, p) => isRem(h, p) || fotoKeysP(k, p).every(key => fotoAda(h, p, key)); // Remedial: fotonya sudah di batch sebelumnya (tidak wajib)
const LAPK = k => ({ ...((k && k.lap) || {}), evalT: false }); // tidak ada kolom Nilai Evaluasi Teori terpisah: Nilai Ujian Teori = Nilai Evaluasi Teori
const AHLI_RX = /ahli[^()/]*(muda[^()/]*(lingkungan|\blk\b)|lingkungan\s*kerja|pesawat\s*angkat|pesawat\s*angkut|\bpapa\b|kebakaran|damkar|pesawat\s*tenaga|\bptp\b)/i;
const semPic = (k, ln) => ln && ln.sem != null ? !!ln.sem : AHLI_RX.test([k && k.nama, ...kelasArr(k || {})].join(' | ')); // Nilai Seminar hanya untuk kelas Ahli (website mengirim lap.sem; kegiatan lama dikenali dari namanya)
const me4 = () => String((ME && ME.uid) || 'x').replace(/[^a-z0-9]/gi, '').slice(0, 4).toLowerCase() || 'x';
// nilai/kelulusan: isian PIC (bila ada) menimpa isian dari admin
const nilaiOf = (h, p, f) => { const o = ovOf(h), x = o && o.nilai[p.id] && o.nilai[p.id][f]; if (h.nilai[p.id] && f in h.nilai[p.id] && ownWins(h, x)) return String(h.nilai[p.id][f] || ''); return x ? String(x.v || '') : String(p[f] || ''); };
const kelOf = (h, p) => { const o = ovOf(h), x = o && o.kel[p.id]; if ((p.id in h.kel) && ownWins(h, x)) return h.kel[p.id]; return x ? x.v : (p.hasil || ''); };
const nilaiLengkap = (h, ln, p) => (!ln.nilai || !!(nilaiOf(h, p, 'ut') || nilaiOf(h, p, 'up'))) && (!(ln.nilai && ln.evalT) || !!nilaiOf(h, p, 'et')) && (!ln.hasil || !!kelOf(h, p)); // satu peserta: nilai (bila dipakai) & kelulusan (bila dipakai) sudah terisi
const lapNama = (h, k, w, f) => { const o = ovOf(h), x = o && o.s[w] && o.s[w][f]; if (h.lapN[w] && f in h.lapN[w] && ownWins(h, x)) return String(h.lapN[w][f] || ''); return x ? String(x.v || '') : String(LAPK(k)[w + f] || ''); };
const kotaOf = (h, k) => { const o = ovOf(h), x = o && o.nKota; if (('nKota' in h.lapN) && ownWins(h, x)) return String(h.lapN.nKota || ''); return x ? String(x.v || '') : String(LAPK(k).nKota || ''); };
const materiOf = (h, k, d) => { const o = ovOf(h), x = o && o.materi[d]; if ((d in h.materi) && ownWins(h, x)) return String(h.materi[d] || ''); return x ? String(x.v || '') : String((LAPK(k).materi || {})[d] || ''); };
/* Absensi Narasumber. Salinan katalog yang sama ada di daftar-hadir/index.html (NARA_KAT / MATERI_KAT): ubah keduanya bersamaan.
   kid: '' = belum dipilih, '_m' = isi manual. Materi hanya ditawarkan bila grup-nya sama dengan grup instansi narasumber. */
const NARA_KAT = [
  { id: 'repy', nama: 'Repy, S.T', nip: '198512192015041001', inst: 'Wasnaker Prov. Sulawesi Tengah', grp: 'wasnaker' },
  { id: 'ronal', nama: 'Ronal Sarira, S.T.', nip: '198309172011611007', inst: 'Wasnaker Prov. Sulawesi Tengah', grp: 'wasnaker' },
  { id: 'benny', nama: 'Benny, S.H.', nip: '1980061720060110', inst: 'Wasnaker Prov. Sulawesi Tengah', grp: 'wasnaker' },
  { id: 'adrian', nama: 'Adrian Anugerah P, S.E', nip: '', inst: 'Ahli K3 Penanggulangan Kebakaran', grp: 'ahli' },
  { id: 'nikma', nama: 'Nikmawati, S.T.', nip: '', inst: 'Wasnaker Prov. Sulawesi Tengah', grp: 'wasnaker' },
  { id: 'eldi', nama: 'Eldi Prayoga Firdaus, S.T.', nip: '', inst: 'Praktisi', grp: 'praktisi' },
  { id: 'kemnaker', nama: 'Kemnaker – RI', nip: '', inst: 'Kemnaker – RI', grp: 'kemnaker' },
  { id: 'fajrin', nama: 'Fajrin Alamo, S.T.', nip: '', inst: 'Praktisi', grp: 'praktisi' },
  { id: 'damai', nama: 'Damai Boy Lendra Rendika, S.T., M.T.', nip: '', inst: 'Praktisi', grp: 'praktisi' },
  { id: 'harso', nama: "HARSO BANGUN", nip: '', inst: '0812-8938-0000', grp: 'harso' },
  { id: 'dinas', nama: "DINAS DALAM PERMOHONAN", nip: '', inst: '', grp: 'dinas' },
  { id: 'wendri', nama: "Dr. Wendri", nip: '', inst: '0813-2270-1326', grp: 'wendri' },
  { id: 'elien', nama: "Elien, S.T", nip: '', inst: '+62 815-1527-3028', grp: 'elien' }
];
const MATERI_KAT = [
  { id: 'reg', judul: 'Regulasi Kebakaran (Kelas D)', grp: 'wasnaker', isi: ['Dasar-dasar dan kebijakan K3', 'K3 Penanggulangan Kebakaran', 'UU No 1 Tahun 1970', 'Kepmenaker No 186 Tahun 1999', 'Dasar-dasar pengaman kebakaran', 'Teori Api dan Anatomi Kebakaran'] },
  { id: 'teori', judul: 'Teori Kebakaran (Kelas D)', grp: 'ahli', isi: ['Prinsip-prinsip pencegahan', 'Teknik Pemadaman Kebakaran', 'Sistem Proteksi Pasif (Komprehensif dll)', 'Sistem Proteksi Aktif (Apar dan Hydrant)'] },
  // Pesawat Angkat & Angkut (isi = poin di Absensi Narasumber; jadwal rundown disusun di website dari materi yang sama)
  /* K3 Penanggulangan Kebakaran Kelas C (sama dengan katalog website) */
  { id: 'dmc1', judul: "Damkar Kelas C Hari 1 – Regulasi", grp: 'dinas', isi: ["Kebijakan K3", "Undang-undang No. 1 Tahun 1970", "Kepmenaker RI No. 186/MEN/1999", "Permenaker RI No. 04/MEN/1980", "Instruksi Menaker No. 11 Tahun 1997", "Permenaker No. 02 Tahun 1983"] },
  { id: 'dmc2', judul: "Damkar Kelas C Hari 2 – Sistem Proteksi Kebakaran", grp: 'ahli', isi: ["Sistem Deteksi & Alarm Kebakaran", "Alat Pemadam Api Ringan (APAR)", "Hidrant & Sprinkler", "Sistem Pemadam Kimia", "Sistem Manajemen K3 (SMK3)", "Sarana Evakuasi dan Jalan Keluar"] },
  { id: 'dmc3', judul: "Damkar Kelas C Hari 3 – Pengendalian & Fire Emergency Respon", grp: 'ahli', isi: ["Metode Pengendalian Proses Pekerjaan / Penggunaan Peralatan, Instalasi dan Energi Panas Lainnya", "Fire Emergency Respon (FEP)", "Pemeliharaan, Pemeriksaan, Pengujian Proteksi Kebakaran"] },
  { id: 'dmc4', judul: "Damkar Kelas C Hari 4 – Pertolongan Pertama", grp: 'ahli', isi: ["Prinsip Dasar Pertolongan Pertama", "Penilaian, Cedera, Luka Bakar, dan Kedaruratan Medis", "Bantuan Hidup Dasar (CPR) Teori + Praktek", "Pembalutan & Pembidaian", "Pengangkutan Orang Luka (POL)", "Simulasi First Aid di Tempat Kerja"] },
  { id: 'dmc5', judul: "Damkar Kelas C Hari 5 – Praktek", grp: 'ahli', isi: ["Praktek Rescue dengan SCBA", "Praktek Pemadaman Kebakaran dengan Alat Tradisional", "Praktek Pemadaman Kebakaran dengan APAR", "Praktek Pemadaman Kebakaran dengan Regu Hidrant"] },
  { id: 'dmc6', judul: "Damkar Kelas C Hari 6 – Evaluasi", grp: 'kemnaker', isi: ["Evaluasi Teman K3", "Remedial", "Pengumuman Hasil Evaluasi Kelas C"] },
  { id: 'ang1', judul: 'Regulasi Pesawat Angkat', grp: 'wasnaker', isi: ['Kebijakan dan Dasar-dasar K3', 'Undang-Undang No.1 Tahun 1970', 'Permenaker No.8 Tahun 2020'] },
  { id: 'prakw', judul: 'Praktek', grp: 'wasnaker', sembunyi: 1, isi: ['Praktek'] },
  { id: 'crane2', judul: 'Crane Teknis 1', grp: 'praktisi', isi: ['Pengetahuan Dasar Crane', 'Pengetahuan Dasar Kelistrikan', 'Pengetahuan Job Safety Analysis', 'Sebab-Sebab Kecelakaan', 'Pengetahuan Tenaga Penggerak & Hidrolik Penggerak', 'Perangkat Keselamatan Kerja (Safety Devices)'] },
  { id: 'crane3', judul: 'Crane Teknis 2', grp: 'praktisi', isi: ['Faktor-faktor yang mempengaruhi beban kerja aman', 'Pengoperasian Aman', 'Perawatan dan Pemeriksaan Harian', 'Stabilitas'] },
  { id: 'crane4', judul: 'Crane Teknis 3 (Kelas 1)', grp: 'praktisi', isi: ['Tali Kawat Baja (08.00 – 10.30)', 'Alat Bantu Angkat dan Pengikatan (10.30 – 13.45)', 'Menghitung Berat Beban (13.45 – 16.15)'] },
  { id: 'conv2', judul: 'Conveyor Teknis 1', grp: 'praktisi', isi: ['Pengoperasian aman pada belt Conveyor', 'Pengetahuan Job Safety Analysis', 'Sebab-Sebab Kecelakaan', 'Pengetahuan Tenaga Penggerak & Hidrolik Penggerak', 'Perangkat Keselamatan Kerja (Safety Devices)'] },
  { id: 'prakp', judul: 'Conveyor Teknis 2 (Praktek)', grp: 'praktisi', isi: ['Praktek'] },
  { id: 'eval', judul: 'Evaluasi Teori', grp: 'kemnaker', isi: ['Evaluasi Teori'] },
  { id: 'rig1', judul: 'Rigger Teknis 1', grp: 'praktisi', isi: ['Pengetahuan Tali Kawat Baja', 'Pengetahuan Alat Bantu angkat', 'Menghitung Berat Beban', 'Pengetahuan Cara Mengikat', 'Sebab-Sebab Kecelakaan Kerja dan Penanganan-nya', 'Tanda Isyarat atau Aba-Aba Pengoperasian Keran Angkat', 'Pengoperasian Aman', 'Pemeriksaan dan Perawatan Harian'] },
  { id: 'rig2', judul: 'Rigger Teknis 2', grp: 'wasnaker', isi: ['Pengetahuan Dasar Keran Angkat Hoist Crane', 'Pengetahuan Dasar Kelistrikan', 'Pengetahuan Tali Kawat Baja', 'Pengetahuan Alat Bantu Angkat'] },
  { id: 'rigp', judul: 'Evaluasi Praktek', grp: 'praktisi', isi: ['Evaluasi Praktek'] },
  { id: 'evalw', judul: 'Evaluasi Teori', grp: 'wasnaker', isi: ['Evaluasi Teori'] },
  { id: 'kim1', judul: "Kimia 1 – Dasar & Penyimpanan Bahan Kimia", grp: 'harso', isi: ["Pengetahuan Dasar Bahan Kimia Berbahaya", "Penyimpanan dan penanganan Bahan Kimia Berbahaya"] },
  { id: 'kim2', judul: "Kimia 2 – Hygiene Industri & Toksikologi", grp: 'harso', isi: ["Hygiene Industry", "Pengantar Toksikologi Industri", "PAK Paparan Faktor Kimia"] },
  { id: 'kim3', judul: "Kimia 3 – Inspeksi Fasilitas & Pengendalian Teknis", grp: 'harso', isi: ["Teknik dan Prosedur Inspeksi Fasilitas Kimia", "Pengendalian Teknis BKB"] },
  { id: 'kim4', judul: "Kimia 4 – LDKB & Tanggap Darurat Kimia", grp: 'harso', isi: ["Klasifikasi dan Komunikasi Bahaya Kimia (LDKB & LABEL)", "Tanggap Darurat Kimia"] },
  { id: 'kim5', judul: "Kimia 5 – Penilaian Resiko & Major Hazard", grp: 'harso', isi: ["Identifikasi Bahaya & Penilaian Resiko Faktor Kimia", "Pengendalian Bahaya Besar / Major Hazard Control"] },
  { id: 'kim6', judul: "Kimia 6 – Regulasi K3 Kimia", grp: 'dinas', isi: ["Undang-Undang No. 1 tahun 1970", "Kebijakan K3 Nasional", "Peraturan Perundang-Undangan K3 bidang Kimia di tempat kerja"] },
  { id: 'kim7', judul: "Kimia 7 – APD & Ruang Terbatas", grp: 'wendri', isi: ["Manajemen APD", "Prosedur K3 di Ruang Terbatas / Confined Space"] },
  { id: 'kim8', judul: "Kimia 8 – Korosi & Monitoring Kontaminan", grp: 'wendri', isi: ["Pencegahan Korosi", "Teknik & Methoda Monitoring & Analisa Kontaminan di Udara"] },
  { id: 'kim9', judul: "Kimia 9 – Kelembagaan K3 & SMK3", grp: 'elien', isi: ["Kelembagaan & Keahlian K3", "Pengenalan SMK3", "Audit SMK3"] },
  { id: 'kim10', judul: "Kimia 10 – P3K, Limbah & Audit SMK3", grp: 'elien', isi: ["P3K Kimia", "Pengelolaan Limbah Kimia Berbahaya", "Audit SMK3"] },
  { id: 'kim11', judul: "Kimia 11 – PKL & Laporan", grp: 'elien', isi: ["PKL", "Penyusunan Laporan"] },
  { id: 'kim12', judul: "Kimia 12 – Evaluasi & Seminar", grp: 'kemnaker', isi: ["Evaluasi", "Seminar"] },
  { id: 'prt1', judul: "Penyelamat RT 1 – Regulasi & Izin Kerja", grp: '*', isi: ["Peraturan Perundang-Undangan K3 Ruang Terbatas", "Dasar-Dasar K3 Ruang Terbatas", "Dasar K3 Ruang Terbatas", "Prosedur Ijin Kerja di Ruang Terbatas"] },
  { id: 'prt2', judul: "Penyelamat RT 2 – Tanggap Darurat, APD & Penyelamatan", grp: '*', isi: ["Prosedur Tanggap Darurat & Komunikasi di Ruang Terbatas", "P3K di Ruang Terbatas", "Alat Pelindung Diri/APD di Ruang Terbatas dan Alat Bantu Pernafasan", "Teknik Penyelamatan di Ruang Terbatas"] },
  { id: 'trt1', judul: "Teknisi RT 1 – Tanggap Darurat, APD & P3K", grp: '*', isi: ["Rencana Prosedur Tanggap Darurat & P3K", "Alat Pelindung Diri di Ruang Terbatas", "Teknik Penyelamatan di Ruang Terbatas", "Teknik P3K di Ruang Terbatas"] },
  { id: 'trt2', judul: "Teknisi RT 2 – Risiko Bahaya & Program Memasuki RT", grp: '*', isi: ["Karakteristik Bahan Kimia Berbahaya", "Identifikasi Resiko Bahaya Ruang Terbatas", "Program Memasuki Ruang Terbatas"] },
  { id: 'trt3', judul: "Teknisi RT 3 – Deteksi Gas & Log Out Tag Out", grp: '*', isi: ["Teknik Pengukuran dan Deteksi Gas Ruang Terbatas", "Prosedur Log Out Tag Out"] },
  { id: 'trt4', judul: "Teknisi RT 4 – Regulasi & Izin Kerja", grp: '*', isi: ["Peraturan Perundang-Undangan K3 Ruang Terbatas", "Dasar-Dasar K3 Ruang Terbatas", "Prosedur Ijin Kerja di Ruang Terbatas"] },
  { id: 'rtev', judul: "Evaluasi & Praktek (Ruang Terbatas)", grp: '*', isi: ["Evaluasi", "Praktek"] },
  { id: 'tdg1', judul: "Deteksi Gas 1", grp: '*', isi: ["Dasar-Dasar K3", "Kebijakan K3", "Peraturan Perundang-Undangan K3 Ruang Terbatas"] },
  { id: 'tdg2', judul: "Deteksi Gas 2", grp: '*', isi: ["Prosedur Ijin Kerja di Ruang Terbatas", "Karakteristik Gas Atmosfir", "Pengenalan Alat Deteksi Gas", "Metode Deteksi Gas Atmosfir"] },
  { id: 'tdg3', judul: "Deteksi Gas 3", grp: '*', isi: ["Evaluasi Online", "Evaluasi Praktek"] },
  { id: 'lkm1', judul: "Ahli K3 Muda LK Hari 1 – Kebijakan & Risiko Kesehatan", grp: '*', isi: ["Kebijakan umum pelaksanaan pembinaan dan pengawasan K3 & Persyaratan K3 Lingkungan Kerja", "Pengenalan risiko Kesehatan dan promosi kesehatan"] },
  { id: 'lkm2', judul: "Ahli K3 Muda LK Hari 2 – Hygiene Industri & Ventilasi", grp: '*', isi: ["Program Hygiene Industri: Antisipasi, rekognisi, evaluasi dan pengendalian bahaya di tempat kerja", "Ventilasi Industri"] },
  { id: 'lkm3', judul: "Ahli K3 Muda LK Hari 3 – Materi SKKNI", grp: '*', isi: ["Materi SKKNI"] },
  { id: 'lkm4', judul: "Ahli K3 Muda LK Hari 4 – Sistem Informasi & Sampel Ergonomi/Psikologi", grp: '*', isi: ["Sistim informasi lingkungan kerja", "Teknik pengumpulan sampel faktor ergonomi dan psikologi", "Praktek pengumpulan sampel faktor ergonomi dan psikologi"] },
  { id: 'lkm5', judul: "Ahli K3 Muda LK Hari 5 – Sampel Fisika/Kimia/Biologi, PKL & Pelaporan", grp: '*', isi: ["Teknik pengumpulan sampel faktor fisika, kimia, dan biologi", "PKL Pengukuran Ventilasi Industri, pengumpulan sampel faktor fisika, kimia, biologi", "Penyusunan Pelaporan Hasil Pengukuran sesuai Permenaker No. 5 Tahun 2018"] },
  { id: 'lkm6', judul: "Ahli K3 Muda LK Hari 6 – Uji Kompetensi", grp: '*', isi: ["Uji Kompetensi"] },
  { id: 'lkm7', judul: "Ahli K3 Muda LK Hari 7 – Evaluasi Teori & Seminar", grp: '*', isi: ["Evaluasi Teori", "Seminar Hasil Pengukuran dan Evaluasi Praktek"] },
  // Ahli K3 Pesawat Tenaga dan Produksi (PTP): 26 hari (salinan dari website, tanpa jadwal sesi)
  {"id": "ptp1", "judul": "Ahli K3 PTP Hari 1 – UU. No. 1 Tahun 1970, Tentang Keselamatan Kerja dst.", "grp": "*", "isi": ["UU. No. 1 Tahun 1970, Tentang Keselamatan Kerja", "Permen No. 38 / 2016 Tentang Pesawat Tenaga dan Produksi"]},
  {"id": "ptp2", "judul": "Ahli K3 PTP Hari 2 – Kebijakan K3 & Job Safety Analysis", "grp": "*", "isi": ["Kebijakan K3", "Job Safety Analysis"]},
  {"id": "ptp3", "judul": "Ahli K3 PTP Hari 3 – Sistem Manajemen K3 & Investigasi Kecelakaan Kerja", "grp": "*", "isi": ["Sistem Manajemen K3", "Investigasi Kecelakaan Kerja"]},
  {"id": "ptp4", "judul": "Ahli K3 PTP Hari 4 – Jenis-Jenis Mesin Perkakas dan Produksi serta Perlengkapannya", "grp": "*", "isi": ["Jenis-Jenis Mesin Perkakas dan Produksi serta Perlengkapannya"]},
  {"id": "ptp5", "judul": "Ahli K3 PTP Hari 5 – Jenis-Jenis Penggerak Mula termasuk Transmisi Tenaga Mekanik dan Perlengkapannya", "grp": "*", "isi": ["Jenis-Jenis Penggerak Mula termasuk Transmisi Tenaga Mekanik dan Perlengkapannya"]},
  {"id": "ptp6", "judul": "Ahli K3 PTP Hari 6 – Pengelasan dan Pengujian Tidak Merusak (Non Destructive Test)", "grp": "*", "isi": ["Pengelasan dan Pengujian Tidak Merusak (Non Destructive Test)"]},
  {"id": "ptp7", "judul": "Ahli K3 PTP Hari 7 – Jenis-Jenis Tanur (Furnace), Kiln dan Perlengkapannya", "grp": "*", "isi": ["Jenis-Jenis Tanur (Furnace), Kiln dan Perlengkapannya"]},
  {"id": "ptp8", "judul": "Ahli K3 PTP Hari 8 – Kelistrikan dan Alat Kontrol Otomatis", "grp": "*", "isi": ["Kelistrikan dan Alat Kontrol Otomatis"]},
  {"id": "ptp9", "judul": "Ahli K3 PTP Hari 9 – Pemeriksaan/Pengujian Tanur (Furnace) dan Kiln", "grp": "*", "isi": ["Pemeriksaan/Pengujian Tanur (Furnace) dan Kiln"]},
  {"id": "ptp10", "judul": "Ahli K3 PTP Hari 10 – Pemeriksaan/Pengujian Penggerak Mula termasuk Transmisi Tenaga Mekanik", "grp": "*", "isi": ["Pemeriksaan/Pengujian Penggerak Mula termasuk Transmisi Tenaga Mekanik"]},
  {"id": "ptp11", "judul": "Ahli K3 PTP Hari 11 – Teknik Pondasi & Pemeriksaan dan Pengujian Pondasi", "grp": "*", "isi": ["Teknik Pondasi", "Pemeriksaan dan Pengujian Pondasi"]},
  {"id": "ptp12", "judul": "Ahli K3 PTP Hari 12 – Pemeriksaan/Pengujian Mesin Perkakas dan Produksi", "grp": "*", "isi": ["Pemeriksaan/Pengujian Mesin Perkakas dan Produksi"]},
  {"id": "ptp13", "judul": "Ahli K3 PTP Hari 13 – Penyusunan Inspection Test Plan (ITP)", "grp": "*", "isi": ["Penyusunan Inspection Test Plan (ITP)"]},
  {"id": "ptp14", "judul": "Ahli K3 PTP Hari 14 – Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)", "grp": "*", "isi": ["Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)"]},
  {"id": "ptp15", "judul": "Ahli K3 PTP Hari 15 – Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)", "grp": "*", "isi": ["Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)"]},
  {"id": "ptp16", "judul": "Ahli K3 PTP Hari 16 – Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar) dst.", "grp": "*", "isi": ["Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)", "Mekanikal Teknik Terapan/ Elemen Mesin"]},
  {"id": "ptp17", "judul": "Ahli K3 PTP Hari 17 – Membaca Gambar Teknik & Proses Pembuatan, Pemasangan dan Perbaikan/Modifikasi", "grp": "*", "isi": ["Membaca Gambar Teknik", "Proses Pembuatan, Pemasangan dan Perbaikan/Modifikasi"]},
  {"id": "ptp18", "judul": "Ahli K3 PTP Hari 18 – Pengetahuan Bahan & Korosi dan Pencegahannya", "grp": "*", "isi": ["Pengetahuan Bahan", "Korosi dan Pencegahannya"]},
  {"id": "ptp19", "judul": "Ahli K3 PTP Hari 19 – Praktek Kerja Lapangan I (Mesin Penggerak Mula)", "grp": "*", "isi": ["Praktek Kerja Lapangan I (Mesin Penggerak Mula)"]},
  {"id": "ptp20", "judul": "Ahli K3 PTP Hari 20 – Praktek Kerja Lapangan II (Mesin Perkakas dan Produksi)", "grp": "*", "isi": ["Praktek Kerja Lapangan II (Mesin Perkakas dan Produksi)"]},
  {"id": "ptp21", "judul": "Ahli K3 PTP Hari 21 – Praktek Kerja Lapangan III (Furnace / Kiln)", "grp": "*", "isi": ["Praktek Kerja Lapangan III (Furnace / Kiln)"]},
  {"id": "ptp22", "judul": "Ahli K3 PTP Hari 22 – Penyusunan Laporan Riksa Uji", "grp": "*", "isi": ["Penyusunan Laporan Riksa Uji"]},
  {"id": "ptp23", "judul": "Ahli K3 PTP Hari 23 – Penyusunan Laporan Riksa Uji", "grp": "*", "isi": ["Penyusunan Laporan Riksa Uji"]},
  {"id": "ptp24", "judul": "Ahli K3 PTP Hari 24 – Ujian Tulis Online di Teman K3", "grp": "*", "isi": ["Ujian Tulis Online di Teman K3"]},
  {"id": "ptp25", "judul": "Ahli K3 PTP Hari 25 – Seminar & Interview", "grp": "*", "isi": ["Seminar", "Interview"]},
  {"id": "ptp26", "judul": "Ahli K3 PTP Hari 26 – Penyusunan OJT", "grp": "*", "isi": ["Penyusunan OJT"]}
];
const naraOf = id => NARA_KAT.find(n => n.id === id) || null;
const materiOpsi = (kid, inst, cur) => { const n = naraOf(kid), w = inst ? /wasnaker/i.test(String(inst)) : !!(n && n.grp === 'wasnaker'); const L = w ? MATERI_KAT.filter(m => m.grp === 'wasnaker' || m.grp === '*') : MATERI_KAT; return L.filter(m => !m.sembunyi || m.id === cur); }; // semua materi terbuka, kecuali narasumber Wasnaker (hanya materi Wasnaker + umum)
// isian narasumber per hari: isian PIC (bila ada) menimpa isian dari admin
const nrAdmin = (k, key) => { const m = NRK_RE.exec(key); return m[1] ? (((LAPK(k).nrk || {})[m[1]] || {})[m[2]] || {}) : ((LAPK(k).nr || {})[key] || {}); }; // isian dari admin (web) untuk satu baris
const nrOf = (h, k, d, raw) => { const o = { kid: '', nama: '', nip: '', inst: '', mid: '', mtxt: '' }, own = (d in h.nr) ? h.nr[d] : null, ov = ovOf(h), xr = ov && ov.nr[d], base = nrAdmin(k, d); Object.keys(o).forEach(f => { const x = xr && xr[f]; let v; if (own && (f in own) && ownWins(h, x)) v = own[f]; else if (x) v = x.v; else v = own ? own[f] : base[f]; o[f] = String(v == null ? '' : v); }); const m = raw ? null : MATERI_KAT.find(x => x.id === o.mid); if (m) o.mtxt = m.isi.join('\n'); return o; }; // raw: teks materi apa adanya (tanpa diisi ulang dari katalog) = isi Word di website
// Bidang PAPA: tiap peserta punya kelas alat (p.kelas); daftar peserta diurutkan per kelas dan kelasnya ditampilkan
const kelasArr = k => Array.isArray(k && k.kelas) ? k.kelas : Object.values((k && k.kelas) || {});
const urutKelas = (k, list) => { if (!k || !k.papa) return list; const ks = kelasArr(k), ki = p => { const i = ks.indexOf(p.kelas); return i < 0 ? 999 : i; }; return list.slice().sort((a, b) => ki(a) - ki(b)); };
const instKel = p => esc(p.instansi || '') + (p.kelas ? (p.instansi ? ' · ' : '') + '<b class="kls">' + esc(p.kelas) + '</b>' : '');
const NR_KEY = /^(\d{4}-\d{2}-\d{2})(?:_(\d+))?$/, NR_MAX = 4, APP_VER = 'v119';
/* PJK3 akun PIC (dh_pic/{uid}.pjk3, 2026-12-25): 'jabar' = PJK3 LPMI Jawa Barat (hanya kegiatan LPMI02), selain itu PJK3 LPMI (kegiatan LPMI01).
   Kegiatan PJK3 lain hanya DISEMBUNYIKAN dari daftar (tidak dihapus dari HP, isian yang belum terkirim tetap dikirim). */
const pjkMilik = k => !k ? false : ((ME && ME.pjk3 === 'jabar') ? k.pjk3 === 'jabar' : k.pjk3 !== 'jabar');
/* Bidang PAPA (pesawat angkat): semua isian peserta + narasumber dipisah PER ALAT. Dokumentasi Harian, TTD PIC & penandatangan nilai tetap satu untuk semua alat.
   Kunci narasumber per alat = '<kunciAlat>~<hari>' (kunciAlat = kelasKey(label), rumus sama dengan web Daftar Hadir & Apps Script). */
const kelasKey = l => 'k' + fnv(String(l)).split(':')[0];
/* Program B3 yang namanya diganti: kunci narasumber lokal 'kunciLama~tanggal' dipindah ke 'kunciBaru~tanggal' (sekali per kegiatan) */
const B3_REN = [['Petugas Penyelamat Ruang Terbatas', 'PETUGAS PENYELAMAT (RESCUE) RUANG TERBATAS']];
function b3Ren(h) {
  h.ren1 = 1;
  B3_REN.forEach(([o, n]) => {
    const op = kelasKey(o) + '~', np = kelasKey(n) + '~', mv = (obj, pre) => { if (!obj) return; Object.keys(obj).forEach(k => { if (k.startsWith(pre + op)) { const nk = pre + np + k.slice(pre.length + op.length); if (!(nk in obj)) obj[nk] = obj[k]; delete obj[k]; if (obj === h.nrs || obj === h.nr) h.dirty = true; } }); };
    mv(h.nr, ''); mv(h.nrs, ''); mv(h.nshared, ''); mv(h.naraSeen, ''); mv(h.sent, 'nr_');
    if (Array.isArray(h.gone)) h.gone = h.gone.map(k => (k.startsWith('nr_' + op) ? 'nr_' + np + k.slice(3 + op.length) : k));
    if (h.nrs) Object.keys(h.nrs).forEach(k => { if (k.startsWith(np)) delete (h.sent || {})['nr_' + k]; }); // dikirim ulang dengan kunci baru
  });
}
const NRK_RE = /^(?:(k[0-9a-z]+)~)?(.+)$/;
const nrDate = key => NRK_RE.exec(key)[2].slice(0, 10);
const papaOf = k => !!(k && k.papa && kelasArr(k).filter(Boolean).length);
const klOfP = (k, p) => kelasArr(k).includes(p.kelas) ? p.kelas : '';
const klLabel = kl => kl || 'Tanpa kelas';
const pesByKl = (k, kl) => { const ps = (k && k.peserta) || []; return kl == null ? ps : ps.filter(p => klOfP(k, p) === kl); };
const klGroups = k => { const ks = kelasArr(k).filter(Boolean), ps = (k && k.peserta) || [], g = ks.map(l => ({ kl: l, n: ps.filter(p => p.kelas === l).length })); const rest = ps.filter(p => !ks.includes(p.kelas)).length; if (rest) g.push({ kl: '', n: rest }); return g.filter(x => x.n); };
const curKl = k => (papaOf(k) && P.kl != null) ? P.kl : undefined; // alat yang sedang dibuka (undefined = semua peserta)
const pesKl = k => pesByKl(k, curKl(k));
const B3_PFX = { ptp: 'K3 PTP', pubt: 'K3 PUBT', kesehatan: 'K3 Kesehatan Kerja', ketinggian: 'K3 Ketinggian', listrik: 'K3 Listrik', konstruksi: 'K3 Konstruksi' };
const b3Pfx = k => (k && B3_PFX[k.jenis]) || 'K3 LKBB'; // PTP = K3 Pesawat Tenaga dan Produksi (cara kerjanya sama dengan B3: satu program = satu kelas)
const namaTampil = k => { if (k && k.b3) { const ks = kelasArr(k).map(x => String(x || '').trim()).filter(Boolean); if (ks.length) return b3Pfx(k) + ' (' + ks.join(', ') + ')'; } return (k && k.nama) || ''; }; // K3 Lingkungan Kerja (B3): di layar tampil "K3 LKBB (nama program)" (seperti K3 Penanggulangan Kebakaran (KELAS D)); Pesawat Angkat & Angkut tetap nama asli
const kNama = k => namaTampil(k) + (k.sfx ? ' (' + k.sfx + ')' : ''); // huruf A/B/C bila ada kegiatan kembar (nama & tanggal sama); hanya untuk tampilan layar
const kegKl = (k, kl) => b3Pfx(k) + ' (' + klLabel(kl) + ')'; // K3 Lingkungan Kerja (B3): nama kegiatan di layar program = "K3 LKBB (nama program)"; Pesawat Angkat & Angkut tidak berubah
const subK = k => curKl(k) !== undefined ? (k.b3 ? kegKl(k, P.kl) : klLabel(P.kl)) : kNama(k); // subjudul layar: nama alat (PAPA) / "K3 LKBB (program)" (B3) atau nama kegiatan
const nrPfx = k => (k && k.b3 && papaOf(k) && P.kl) ? kelasKey(P.kl) + '~' : ''; // B3: narasumber tiap program sendiri (kunci '<kunciProgram>~tanggal'); // v21: absensi narasumber SATU untuk semua alat (kunci = tanggal saja); data lama per alat digabung oleh nrGabung
// baris narasumber per hari: kunci 'YYYY-MM-DD' = baris utama, 'YYYY-MM-DD_2..4' = narasumber tambahan di hari yang sama
const nrOffOf = (k, key) => !!((LAPK(k).nrOff || {})[key]); // hari/baris yang dihapus admin di website
const nrKeys = (h, k, d, pfx = '') => { // pfx = awalan alat ('' bila bukan PAPA); hasil = kunci lengkap (pfx + hari [+ _n])
  if (nrOffOf(k, pfx + d)) return [];
  const kk = pfx ? pfx.slice(0, -1) : '', adm = kk ? Object.keys((LAPK(k).nrk || {})[kk] || {}).map(x => pfx + x) : Object.keys(LAPK(k).nr || {});
  return [pfx + d, ...[...new Set([...adm, ...Object.keys(h.nr || {}), ...Object.keys(h.nrs || {})])].filter(x => { if (pfx ? !x.startsWith(pfx) : x.includes('~')) return false; const m = NR_KEY.exec(x.slice(pfx.length)); return m && m[1] === d && m[2] && !nrOffOf(k, x); }).sort((p, q) => +p.split('_').pop() - +q.split('_').pop())];
};
function nrGabung(h, k) { if (k && k.b3) return; // B3 memang per program: jangan digabung
  // data v20 (narasumber per alat, kunci 'k..~tanggal') digabung ke kunci tanggal biasa; yang sudah terisi tidak ditimpa
  let ch = false;
  [h.nr, h.nrs].forEach(M => { if (!M) return; Object.keys(M).forEach(key => { const i = key.indexOf('~'); if (i < 0) return; const pl = key.slice(i + 1), kosong = !(pl in M) || (M === h.nr ? !(M[pl] && M[pl].kid) : !M[pl]); if (kosong) M[pl] = M[key]; delete M[key]; ch = true; }); });
  if (h.sent) Object.keys(h.sent).forEach(key => { if (/^nr_k[0-9a-z]+~/.test(key)) delete h.sent[key]; });
  if (ch) { h.dirty = true; h.upd = Math.max(nowS(), (h.upd || 0) + 1); h.rev = (h.rev || 0) + 1; }
}
/* Pilihan deskripsi Dokumentasi Harian (dipilih PIC): umum + materi narasumber hari itu + praktek per alat (PAPA). Materi tetap bisa diketik sendiri. */
const MATERI_UMUM = ['Pembukaan & Materi Teori', 'Materi Teori', 'Materi Teknis', 'Praktek', 'Evaluasi Teori', 'Evaluasi Praktek', 'Evaluasi Teori & Praktek', 'Seminar', 'Penutupan'];
function materiPilihan(h, k, d) {
  const out = [''], add = t => { t = String(t || '').trim(); if (t && !out.includes(t)) out.push(t); };
  try { Object.keys({ ...((LAPK(k).nr) || {}), ...(h.nr || {}) }).filter(key => key === d || key.indexOf(d + '_') === 0).forEach(key => { const r = nrOf(h, k, key); const m = r.mid && r.mid !== 'manual' ? MATERI_KAT.find(x => x.id === r.mid) : null; add(m ? m.judul : String(r.mtxt || '').split('\n')[0]); }); } catch (e) { }
  MATERI_UMUM.forEach(add);
  if (papaOf(k)) kelasArr(k).filter(Boolean).forEach(kl => { const t = /rigger/i.test(kl) && !/juru\s*ikat/i.test(kl) ? 'Juru Ikat ' + kl : kl; add(`Praktek (${t})`); add(`Evaluasi Praktek (${t})`); });
  const cur = materiOf(h, k, d); if (cur) add(cur);
  return out;
}
const nrSet = (h, k, d) => (h.nr[d] = nrOf(h, k, d)); // salin isian admin dulu supaya semua kolom ikut terkirim
/* ---- Link tanda tangan narasumber: halaman ruangk3.com/narasumber/?k=<kegiatan>&r=<kunci baris> ---- */
const naraLink = (kid, key) => `${location.origin}/narasumber/?k=${encodeURIComponent(kid)}&r=${encodeURIComponent(key)}`;
function naraInfo(h, k, key) { // isi yang dibaca halaman narasumber (nama sesuai baris hari itu)
  const r = nrOf(h, k, key), mk = r.mid && r.mid !== 'manual' ? MATERI_KAT.find(m => m.id === r.mid) : null;
  return { nama: r.nama.trim(), inst: r.inst, materi: mk ? mk.judul : r.mid === 'manual' ? (r.mtxt.split('\n')[0] || '') : '', kegiatan: k.nama || '', tgl: nrDate(key), tempat: k.tempat || '', kota: k.kota || '', zona: k.zona || 'WIB' };
}
async function naraPublish(kid, key, force) { // terbitkan / perbarui info baris di server; lempar error bila gagal
  const k = KEGS[kid], h = hOf(kid), info = naraInfo(h, k, key), hs = fnv(JSON.stringify(info));
  if (!force && h.nshared[key] === hs) return info;
  await window.PicFB.naraPub(kid, key, info); h.nshared[key] = hs; await saveH(kid); return info;
}
let naraT = 0;
function naraRepub(kid) { // nama/materi diubah setelah link dibagikan: perbarui info di server (diam-diam)
  clearTimeout(naraT);
  naraT = setTimeout(async () => { const h = H[kid]; if (!h || !KEGS[kid] || !fbOk() || !online()) return; for (const key of Object.keys(h.nshared || {})) { if (!naraInfo(h, KEGS[kid], key).nama) continue; try { await naraPublish(kid, key); } catch (e) { } } }, 2000);
}
async function naraReset(kid, key, cabut) { // TTD dihapus di aplikasi: kosongkan juga di server supaya link bisa dipakai lagi (cabut = buang info link sekalian)
  if (!fbOk() || !online()) { toast('TTD dihapus di HP ini. Hubungkan internet lalu hapus lagi bila link narasumber perlu dibuka kembali.'); return; }
  try { await (cabut ? window.PicFB.naraCabut(kid, key) : window.PicFB.naraReset(kid, key)); } catch (e) { }
}
function copyText(t) {
  const fb = () => { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:0;top:0;opacity:0'; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } ta.remove(); return ok ? Promise.resolve() : Promise.reject(new Error('copy')); };
  return navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t).catch(fb) : fb();
}
async function naraShare(b, a, k, kid) {
  const key = b.closest('.card2').dataset.day, h = hOf(kid), nm = nrOf(h, k, key).nama.trim();
  if (!nm) { toast('Pilih narasumber dulu.'); return; }
  if (!fbOk() || !online()) { toast('Membuat link perlu internet dan login.'); return; }
  b.disabled = true;
  try { await naraPublish(kid, key, true); } catch (e) { b.disabled = false; toast('Link belum bisa dibuat. ' + friendlyErr(e)); return; }
  b.disabled = false;
  const link = naraLink(kid, key), msg = `Link penandatanganan absensi narasumber – ${k.nama || 'kegiatan'}:\n${link}`;
  if (a === 'nrcopy') { copyText(link).then(() => toast('Link disalin'), () => toast('Tidak bisa menyalin. Gunakan tombol Bagikan.')); return; }
  if (navigator.share) navigator.share({ title: 'Absensi Narasumber', text: msg }).catch(() => { });
  else window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
}
/* ---- Link tanda tangan penandatangan Daftar Nilai (Pengawas = 1, Ahli K3 = 2): memakai halaman ruangk3.com/narasumber/ dengan kunci 'ttn1' / 'ttn2' ---- */
const ttnLink = (kid, n) => naraLink(kid, 'ttn' + n);
function ttnInfo(h, k, n) {
  const days = k.tgl || [];
  return { jenis: 'ttn', nama: lapNama(h, k, 's' + n, 'nama').trim(), inst: String(LAPK(k)['s' + n + 'jab'] || '').replace(/\n/g, ' '), materi: '', kegiatan: k.nama || '', tgl: days[days.length - 1] || '', rentang: rentang(days), tempat: k.tempat || '', kota: k.kota || '', zona: k.zona || 'WIB' };
}
async function ttnPublish(kid, n, force) {
  const k = KEGS[kid], h = hOf(kid), info = ttnInfo(h, k, n), hs = fnv(JSON.stringify(info));
  if (!force && h.tnShared[n] === hs) return info;
  await window.PicFB.naraPub(kid, 'ttn' + n, info); h.tnShared[n] = hs; await saveH(kid); return info;
}
let ttnT = 0;
function ttnRepub(kid) { // nama / tanggal diubah setelah link dibagikan: perbarui info di server (diam-diam)
  clearTimeout(ttnT);
  ttnT = setTimeout(async () => { const h = H[kid]; if (!h || !KEGS[kid] || !fbOk() || !online()) return; for (const n of Object.keys(h.tnShared || {})) { if (!ttnInfo(h, KEGS[kid], n).nama) continue; try { await ttnPublish(kid, n); } catch (e) { } } }, 2000);
}
async function ttnShare(b, a, k, kid) {
  const n = b.dataset.n, h = hOf(kid), nm = lapNama(h, k, 's' + n, 'nama').trim();
  if (!nm) { toast('Isi nama penandatangan dulu.'); return; }
  if (!fbOk() || !online()) { toast('Membuat link perlu internet dan login.'); return; }
  b.disabled = true;
  try { await ttnPublish(kid, n, true); } catch (e) { b.disabled = false; toast('Link belum bisa dibuat. ' + friendlyErr(e)); return; }
  b.disabled = false;
  const link = ttnLink(kid, n), msg = `Link penandatanganan Daftar Nilai – ${k.nama || 'kegiatan'}:\n${link}`;
  if (a === 'ttncopy') { copyText(link).then(() => toast('Link disalin'), () => toast('Tidak bisa menyalin. Gunakan tombol Bagikan.')); return; }
  if (navigator.share) navigator.share({ title: 'TTD Daftar Nilai', text: msg }).catch(() => { });
  else window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
}
let naraOff = null, naraUid = null;
async function naraGot(st) { // TTD yang dikirim narasumber lewat link -> masuk ke baris yang sama (ikut terkirim ke admin lewat jalur biasa)
  for (const kid of Object.keys(st || {})) {
    const h = H[kid], k = KEGS[kid], sk = st[kid]; if (!h || !k || !sk || typeof sk !== 'object') continue;
    for (const key of Object.keys(sk)) {
      if (key === 'ttn1' || key === 'ttn2') { // TTD penandatangan Daftar Nilai lewat link
        const n = key.slice(3), ts = +sk[key] || 1; if (!h.tnShared[n] || ts <= (h.naraSeen[key] || 0)) continue;
        try {
          const u = await window.PicFB.naraTtd(kid, key);
          if (typeof u === 'string' && /^data:image\//.test(u)) { h['n' + n] = u; delete h.sent['n' + n]; h.gone = (h.gone || []).filter(x => x !== 'n' + n); h.naraSeen[key] = ts; touch(kid); renderSoft(); toast(`${lapNama(h, k, 's' + n, 'nama') || (n === '1' ? 'Pengawas' : 'Ahli K3')} sudah tanda tangan`); }
          else h.naraSeen[key] = ts;
        } catch (e) { /* dicoba lagi pada pembaruan berikutnya */ }
        continue;
      }
      const ts = +sk[key] || 1; if (!h.nshared[key] || ts <= (h.naraSeen[key] || 0)) continue;
      try {
        const u = await window.PicFB.naraTtd(kid, key);
        if (typeof u === 'string' && /^data:image\//.test(u)) { h.nrs[key] = u; delete h.sent['nr_' + key]; h.gone = (h.gone || []).filter(x => x !== 'nr_' + key); nrSet(h, k, key); h.naraSeen[key] = ts; touch(kid); renderSoft(); toast(`${nrOf(h, k, key).nama || 'Narasumber'} sudah tanda tangan`); }
        else h.naraSeen[key] = ts;
      } catch (e) { /* dicoba lagi pada pembaruan berikutnya */ }
    }
  }
}
/* ---- Link tanda tangan peserta: halaman ruangk3.com/ttd/?k=<kegiatan>[&kl=<kunci alat/program>] ----
   PIC menerbitkan daftar nama peserta kelas itu ke dh_ttdp/{kid}/{kl|_}; peserta memilih nama lalu langsung tanda tangan (hari ini);
   TTD masuk ke dh_ttdp_ttd + penanda waktu dh_ttdp_st, lalu dipasang ke h.hadir (ikut terkirim ke admin lewat jalur biasa). */
const ttdpKl = kl => (kl != null ? kelasKey(kl) : '_');
const ttdpLink = (kid, klk) => `${location.origin}/ttd/?k=${encodeURIComponent(kid)}${klk && klk !== '_' ? '&kl=' + encodeURIComponent(klk) : ''}`;
const ttdpLinkDar = (kid, klk) => ttdpLink(kid, klk) + '&darurat=1'; // link darurat: peserta yang belum TTD saat kegiatan, hanya aktif setelah tanggal kegiatan lewat
const kegOver = (k, kl) => { const d = daysKl(k, kl).slice().sort(); return d.length > 0 && todayIso() > d[d.length - 1]; };
const daysKl = (k, kl) => { const hk = kl != null && k.hk && k.hk[kelasKey(kl)], a = hk ? (Array.isArray(hk) ? hk : Object.values(hk)) : null; return a && a.length ? a : ((k && k.tgl) || []); };
function ttdpInfo(h, k, kl) { // isi yang dibaca halaman peserta: hanya yang ikut (bukan cancel) dan hari wajib TTD-nya
  const days = daysKl(k, kl);
  const peserta = pesByKl(k, kl == null ? undefined : kl).filter(p => (p.nama || '').trim() && !isBatal(h, p)).map(p => { const hr = days.filter(d => perluHari(h, p, d, days, k)); return { id: p.id, nama: p.nama.trim(), instansi: p.instansi || '', hr, sd: hr.filter(d => sudahTtd(h, p, d)) }; }).filter(p => p.hr.length); // sd = hari yang SUDAH ada TTD-nya di mana pun (APK ini, akun PIC lain, website) -> halaman link tidak memintanya lagi
  return { kegiatan: k.nama || '', kelas: kl != null ? klLabel(kl) : '', tgl: days, tempat: k.tempat || '', kota: k.kota || '', zona: k.zona || 'WIB', peserta };
}
async function ttdpPublish(kid, kl, force, lain) { // terbitkan / perbarui daftar nama di server; lempar error bila gagal. lain=true: link dibuat akun lain, HP ini hanya memperbarui isinya
  const k = KEGS[kid], h = hOf(kid), klk = ttdpKl(kl), info = ttdpInfo(h, k, kl), hs = fnv(JSON.stringify(info));
  if (lain) { h.tpLain = h.tpLain || {}; if (!force && h.tpLain[klk] === hs) return info; await window.PicFB.ttdpPub(kid, klk, info); h.tpLain[klk] = hs; await saveH(kid); return info; }
  if (!force && h.tshared[klk] && h.tshared[klk].hs === hs) return info;
  await window.PicFB.ttdpPub(kid, klk, info); h.tshared[klk] = { kl: kl == null ? null : kl, hs }; await saveH(kid); return info;
}
let TTDP_ST = {}; // snapshot terakhir dh_ttdp_st: link yang sudah dipakai peserta (juga yang dibuat akun PIC lain)
const ttdpKlOf = (k, klk) => klk === '_' ? undefined : kelasArr(k).find(x => kelasKey(x) === klk);
let ttdpT = 0; const ttdpPend = new Set();
function ttdpRepub(kid) { // peserta cancel / remedial / daftar peserta berubah setelah link dibagikan: perbarui daftar nama di server (diam-diam)
  ttdpPend.add(kid); clearTimeout(ttdpT);
  ttdpT = setTimeout(async () => { const ids = [...ttdpPend]; ttdpPend.clear(); for (const id of ids) { const h = H[id]; if (!h || !KEGS[id] || !fbOk() || !online()) continue; for (const klk of Object.keys(h.tshared || {})) { try { await ttdpPublish(id, (h.tshared[klk] || {}).kl == null ? undefined : h.tshared[klk].kl); } catch (e) { } } for (const klk of Object.keys(TTDP_ST[id] || {})) { if (h.tshared[klk]) continue; const kl = ttdpKlOf(KEGS[id], klk); if (klk !== '_' && kl == null) continue; try { await ttdpPublish(id, kl, false, true); } catch (e) { } } } }, 2500);
}
const ttdpRepubAll = () => Object.keys(KEGS).forEach(kid => { const h = H[kid]; if (h && (Object.keys(h.tshared || {}).length || TTDP_ST[kid])) ttdpRepub(kid); }); // data kegiatan / akun PIC lain berubah (mis. Remedial dari website): daftar hari di link TTD ikut diperbarui
async function ttdpShare(b, a, k, kid) {
  if (!fbOk() || !online()) { toast('Membuat link perlu internet dan login.'); return; }
  const kl = curKl(k), klk = ttdpKl(kl); b.disabled = true;
  try { await ttdpPublish(kid, kl, true); } catch (e) { b.disabled = false; toast('Link belum bisa dibuat. ' + friendlyErr(e)); return; }
  b.disabled = false;
  const dar = a === 'tpdshare' || a === 'tpdcopy', link = dar ? ttdpLinkDar(kid, klk) : ttdpLink(kid, klk), msg = `Link ${dar ? 'DARURAT ' : ''}tanda tangan peserta${dar ? ' (untuk yang belum tanda tangan)' : ''} – ${k.nama || 'kegiatan'}${kl != null ? ' (' + klLabel(kl) + ')' : ''}:\n${link}`;
  const nt = $(dar ? '#tpdNote' : '#tpNote'); if (nt) nt.textContent = dar ? 'Link darurat sudah dibuat. Peserta memilih nama dan tanda tangan sekali; hasilnya masuk ke semua hari yang belum diisi.' : 'Link sudah dibuat. Peserta tinggal memilih nama dan tanda tangan.';
  if (a === 'tpcopy' || a === 'tpdcopy') { copyText(link).then(() => toast('Link disalin'), () => toast('Tidak bisa menyalin. Gunakan tombol Bagikan.')); return; }
  if (navigator.share) navigator.share({ title: 'TTD Peserta', text: msg }).catch(() => { });
  else window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
}
let ttdpOff = null, ttdpUid = null;
async function ttdpGot(st) { // TTD yang dikirim peserta lewat link -> masuk ke daftar hadir hari itu (tidak menimpa TTD yang sudah ada)
  const baru = Object.keys(st || {}).some(kid => !TTDP_ST[kid]); TTDP_ST = st || {}; if (baru) ttdpRepubAll();
  for (const kid of Object.keys(st || {})) {
    const h = H[kid], k = KEGS[kid], sk = st[kid]; if (!h || !k || !sk || typeof sk !== 'object') continue;
    for (const klk of Object.keys(sk)) {
      const sm = sk[klk]; if (!h.tshared[klk] || !sm || typeof sm !== 'object') continue;
      for (const key of Object.keys(sm)) {
        const ts = +sm[key] || 1, sk2 = klk + '|' + key; if (ts <= (h.ttdpSeen[sk2] || 0)) continue;
        const [pid, day] = key.split('~'), p = (k.peserta || []).find(x => x.id === pid);
        if (!p || !(k.tgl || []).includes(day) || isBatal(h, p)) { h.ttdpSeen[sk2] = ts; continue; }
        try {
          const u = await window.PicFB.ttdpGet(kid, klk, key);
          if (typeof u === 'string' && /^data:image\//.test(u)) {
            if (!sudahTtd(h, p, day)) { h.hadir[pid] = h.hadir[pid] || {}; h.hadir[pid][day] = u; h.ttdpSeen[sk2] = ts; logA(kid, 'ttdl', day); touch(kid); renderSoft(); toast(`${p.nama} sudah tanda tangan`); }
            else { h.ttdpSeen[sk2] = ts; saveH(kid); }
          } else { h.ttdpSeen[sk2] = ts; }
        } catch (e) { /* dicoba lagi pada pembaruan berikutnya */ }
      }
    }
  }
}
function startTtdp() {
  if (!fbOk() || !window.PicFB.watchTtdp || (ttdpOff && ttdpUid === ME.uid)) return;
  if (ttdpOff) { try { ttdpOff(); } catch (e) { } } ttdpOff = null;
  const uid = ME.uid; ttdpUid = uid;
  try { ttdpOff = window.PicFB.watchTtdp(st => { if (ME && ME.uid === uid) ttdpGot(st).catch(() => { }); }, () => { if (ttdpUid === uid) { ttdpOff = null; ttdpUid = null; } }); } catch (e) { ttdpOff = null; ttdpUid = null; }
}
/* ---------- Link foto dokumentasi (halaman ruangk3.com/foto/) ----------
   PIC membagikan satu link ke pihak lain. Pihak lain memilih Dokumentasi Harian / Dokumentasi Peserta, lalu memotret langsung dari kamera HP-nya (hanya pada tanggal kegiatan).
   Foto masuk ke dh_foto_in/{kid}/{kunci} + penanda dh_foto_st/{kid}/{kunci}. SEMUA HP/akun PIC yang online (dan website Input Kegiatan) mengambil fotonya (h.fshared kini hanya untuk menerbitkan info), memasukkannya ke Dokumentasi Harian / slot foto peserta yang kosong,
   lalu membuang foto di server. Penanda "diklaim" lewat transaksi (hanya satu akun yang menang), jadi foto tidak dobel walau beberapa HP / akun PIC terbuka bersamaan. */
const fotoLink = kid => `${location.origin}/foto/?k=${encodeURIComponent(kid)}`;
function fotoInfo(kid) { // isi yang dibaca halaman foto: hanya peserta yang ikut (bukan cancel / remedial) beserta jumlah foto & yang sudah terisi
  const k = KEGS[kid], h = hOf(kid), ln = LAPK(k);
  const peserta = (k.peserta || []).filter(p => (p.nama || '').trim() && !isBatal(h, p) && !isRem(h, p)).map(p => { const ks = fotoKeysP(k, p); return { id: p.id, nama: p.nama.trim(), instansi: p.instansi || '', kelas: p.kelas ? String(p.kelas) : '', n: ks.length, t: ks.filter(f => fotoAda(h, p, f)).length }; });
  return { nama: k.nama || '', tgl: (k.tgl || []).filter(Boolean), tempat: k.tempat || '', kota: k.kota || '', zona: k.zona || 'WIB', harian: !!ln.harian, noJam: !tsEff(kid), peserta };
}
const FPUB = {}, FSKIP = new Set(), FTMSG = {}; let FOTOST = {}, fotoBusy = false, fotoOff = null, fotoUid = null, fotoWarn = false;
async function fotoPublish(kid, force) { // terbitkan / perbarui info di server; lempar error bila gagal
  const info = fotoInfo(kid), hs = fnv(JSON.stringify(info));
  if (!force && FPUB[kid] === hs) return info;
  await window.PicFB.fotoPub(kid, info); FPUB[kid] = hs; return info;
}
async function fotoOpen(kid) { // layar link dibuka: aktifkan (kegiatan ini ikut diambil fotonya) lalu terbitkan info
  const h = hOf(kid); if (!h.fshared) { h.fshared = true; saveH(kid); }
  const say = m => { FTMSG[kid] = m; const e = $('#ftStat'); if (e) e.textContent = m; };
  if (!fbOk() || !online()) { say('Butuh internet dan login untuk mengaktifkan link.'); return; }
  try { await fotoPublish(kid, true); say('✔ Link aktif. Foto dari link otomatis masuk ke HP ini.'); fotoGot(null).catch(() => { }); }
  catch (e) { say('Link belum bisa diaktifkan. ' + friendlyErr(e)); }
}
async function fotoGot(st) { // ambil foto kiriman link -> Dokumentasi Harian / slot foto peserta yang masih kosong
  if (st) FOTOST = st; if (fotoBusy || !fbOk() || !online()) return 0; fotoBusy = true; let n = 0;
  try {
    const todo = [];
    for (const kid of Object.keys(FOTOST)) { const k = KEGS[kid], sm = FOTOST[kid]; if (!k || !sm || typeof sm !== 'object') continue; /* semua akun/HP PIC ikut mengambil (dulu hanya HP yang membuka layar link = h.fshared, foto tertahan bila HP itu tertutup / pindah HP) */ Object.keys(sm).forEach(key => todo.push([+sm[key] || 0, kid, key])); }
    todo.sort((a, b) => a[0] - b[0]);
    for (const [, kid, key] of todo) {
      const sk = kid + '|' + key; if (FSKIP.has(sk)) continue;
      const h = hOf(kid), k = KEGS[kid], m = /^([hp])~([^~]+)~([a-z0-9]+)$/i.exec(key); if (!m) { FSKIP.add(sk); continue; }
      let slot = '', p = null;
      if (m[1] === 'h') { if (!(k.tgl || []).includes(m[2])) { FSKIP.add(sk); continue; } }
      else { p = (k.peserta || []).find(x => x.id === m[2]); if (!p || isBatal(h, p) || isRem(h, p)) { FSKIP.add(sk); continue; } slot = fotoKeysP(k, p).find(f => !fotoAda(h, p, f)) || ''; if (!slot) { FSKIP.add(sk); if (!fotoWarn) { fotoWarn = true; toast(`Foto ${p.nama} sudah lengkap: foto dari link ditahan di server.`); } continue; } }
      let u; try { u = await window.PicFB.fotoOne(kid, key); } catch (e) { continue; } // dicoba lagi pada putaran berikutnya
      if (typeof u !== 'string' || !/^data:image\/jpeg;base64,/.test(u)) { FSKIP.add(sk); continue; }
      let won = false; try { won = await window.PicFB.fotoClaim(kid, key); } catch (e) { continue; }
      if (!won) continue; // akun / HP lain sudah mengambilnya
      if (m[1] === 'h') (h.hfoto[m[2]] = h.hfoto[m[2]] || []).push({ i: 'w' + m[3], u }); else h[slot][p.id] = u;
      n++; touch(kid); window.PicFB.fotoDrop(kid, key).catch(() => { });
    }
  } finally { fotoBusy = false; }
  if (n) { toast(n === 1 ? '1 foto dari link masuk' : `${n} foto dari link masuk`); renderSoft(); Object.keys(H).forEach(kid => { if (H[kid] && H[kid].fshared && KEGS[kid]) fotoPublish(kid).catch(() => { }); }); }
  return n;
}
function fotoTick() { // tiap 20 dtk: perbarui info (jumlah foto terisi) + coba ambil foto yang tertunda
  if (!fbOk() || !online()) return;
  Object.keys(H).forEach(kid => { if (H[kid] && H[kid].fshared && KEGS[kid]) fotoPublish(kid).catch(() => { }); });
  fotoGot(null).catch(() => { });
}
function startFoto() {
  if (!fbOk() || !window.PicFB.watchFoto || (fotoOff && fotoUid === ME.uid)) return;
  if (fotoOff) { try { fotoOff(); } catch (e) { } } fotoOff = null;
  const uid = ME.uid; fotoUid = uid;
  try { fotoOff = window.PicFB.watchFoto(st => { if (ME && ME.uid === uid) fotoGot(st).catch(() => { }); }, () => { if (fotoUid === uid) { fotoOff = null; fotoUid = null; } }); } catch (e) { fotoOff = null; fotoUid = null; }
}
const fotoMenunggu = kid => Object.keys(FOTOST[kid] || {}).filter(key => !FSKIP.has(kid + '|' + key)).length;
let hasilOff = null, hasilUid = null, hasilSig = '', restoring = new Set(), hasilDenied = 0; // hasilDenied: aturan Firebase menolak membaca hasil akun PIC lain
function stopHasil() { if (ownOff) { try { ownOff(); } catch (e) { } } ownOff = null; ownSig = ''; if (hasilOff) { try { hasilOff.off(); } catch (e) { } } hasilOff = null; hasilUid = null; hasilSig = ''; hasilSigK = ''; OH = {}; OHV++; }
let ownOff = null, ownSig = '';
function startHasilOwn() { // aturan menolak baca hasil akun lain: tetap pantau hasil akun ini (sinkron antar HP dengan akun yang sama)
  if (!hasilDenied || !fbOk() || !window.PicFB.watchHasilOwn) return;
  const kids = Object.keys(KEGS).sort(), sg = ME.uid + '|' + kids.join(','); if (ownOff && sg === ownSig) return;
  if (ownOff) { try { ownOff(); } catch (e) { } } ownSig = sg; const uid = ME.uid;
  try { ownOff = window.PicFB.watchHasilOwn(kids, obj => { if (ME && ME.uid === uid) hasilGot(obj || {}); }); } catch (e) { ownOff = null; }
}
function startHasil() { // hasil akun PIC per kegiatan AKTIF (2026-12-27; dulu seluruh dh_hasil semua kegiatan): akun lain tampak di sini; kerja akun ini dari HP lain ikut terambil
  if (!fbOk() || !window.PicFB.hasilPer) return;
  if (hasilOff && hasilUid === ME.uid) { hasilAtur(); return; }
  if (hasilDenied && Date.now() - hasilDenied < 600000) return; // ditolak aturan: coba lagi tiap 10 menit saja
  if (hasilOff) { try { hasilOff.off(); } catch (e) { } } hasilOff = null;
  const uid = ME.uid; hasilUid = uid; hasilSigK = '';
  try {
    hasilOff = window.PicFB.hasilPer(obj => { if (!(ME && ME.uid === uid)) return; if (hasilDenied) { hasilDenied = 0; if (ownOff) { try { ownOff(); } catch (e) { } } ownOff = null; ownSig = ''; renderSoft(); } hasilGot(obj || {}); clearTimeout(ohT); ohT = setTimeout(() => iPut('oh', OH), 3000); },
      e => { if (/permission/i.test(String((e && (e.code || e.message)) || e || ''))) { const baru = !hasilDenied; hasilDenied = Date.now(); if (hasilOff) { try { hasilOff.off(); } catch (x) { } } if (hasilUid === uid) { hasilOff = null; hasilUid = null; } if (baru) renderSoft(); startHasilOwn(); } });
    const H0 = hasilOff;
    iGet('oh').then(async c => { if (hasilOff !== H0) return; if (c && typeof c === 'object') { H0.awal(c); hasilGot({ ...c, ...OH }); } else hasilPenuh(); }).catch(() => { }); // hasil kegiatan lama dari simpanan HP; belum ada = unduh sekali
    hasilAtur();
  } catch (e) { hasilOff = null; }
}
let hasilSigK = '', ohT = 0, ohFullAt = 0;
const akhirOf = k => (k && k.akhir) || ((k && k.tgl) || []).filter(Boolean).slice().sort().pop() || '';
const isoMundur = d => { const t = new Date(Date.now() - d * 864e5); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
function hasilKids() { // kegiatan yang hasilnya dipantau realtime: hari terakhir <= 45 hari lalu, <= 180 hari & belum Selesai, sedang dibuka, atau punya isian belum terkirim
  const b1 = isoMundur(45), b2 = isoMundur(180);
  return Object.keys(KEGS).filter(kid => { const a = akhirOf(KEGS[kid]); return kid === P.kid || (H[kid] && H[kid].dirty) || !a || a >= b1 || (a >= b2 && !selesaiEff(kid)); }).sort();
}
function hasilAtur() { if (!hasilOff || !hasilOff.atur) return; const ks = hasilKids(), sg = ks.join(','); if (sg === hasilSigK) return; hasilSigK = sg; hasilOff.atur(ks); }
async function hasilPenuh() { // sekali (HP baru / mingguan): hasil SEMUA kegiatan, supaya status kegiatan lama (Selesai oleh akun lain, dst.) tetap benar walau tidak dipantau
  if (!fbOk() || !online() || !window.PicFB.hasilSemua || Date.now() - ohFullAt < 600000) return; ohFullAt = Date.now();
  try { const all = await window.PicFB.hasilSemua(); if (hasilOff && hasilOff.awal) hasilOff.awal(all); hasilGot({ ...all, ...OH }); await iPut('oh', OH); } catch (e) { ohFullAt = 0; }
}
function hasilGot(obj) {
  OH = obj; OHV++; // OVC dibangun ulang per kegiatan saat dibaca
  const me = ME && ME.uid, sg = fnv(JSON.stringify(Object.keys(obj).map(kid => [kid, Object.entries(obj[kid] || {}).filter(([u]) => u !== me).sort((a, b) => a[0] < b[0] ? -1 : 1)])));
  Object.keys(KEGS).forEach(kid => { // akun yang sama dipakai di HP lain dan hasilnya lebih baru dari yang ada di HP ini: ambil, selama HP ini tidak punya data belum terkirim
    const sv = obj[kid] && obj[kid][me], h = H[kid];
    if (sv && h && (sv.upd || 0) > (h.upd || 0) && !h.dirty && !mediaList(h).some(([k, d]) => h.sent[k] !== fnv(d))) restore(kid, h);
  });
  if (sg !== hasilSig) { hasilSig = sg; ttdpRepubAll(); renderSoft(); }
  xmKick();
}
function startNara() {
  if (!fbOk() || !window.PicFB.watchNara || (naraOff && naraUid === ME.uid)) return;
  if (naraOff) { try { naraOff(); } catch (e) { } } naraOff = null;
  const uid = ME.uid; naraUid = uid;
  try { naraOff = window.PicFB.watchNara(st => { if (ME && ME.uid === uid) naraGot(st).catch(() => { }); }, () => { if (naraUid === uid) { naraOff = null; naraUid = null; } }); } catch (e) { naraOff = null; naraUid = null; }
}
function naraPilih(r, kid) {
  if (!kid) { r.kid = r.nama = r.nip = r.inst = r.mid = r.mtxt = ''; return; } // '— Pilih narasumber —': isian baris dikosongkan
  r.kid = kid; const n = naraOf(kid);
  if (n) { r.nama = n.nama; r.nip = n.nip; r.inst = n.inst; }
  if (r.mid && r.mid !== 'manual' && !materiOpsi(kid, r.inst, r.mid).some(m => m.id === r.mid)) { r.mid = ''; r.mtxt = ''; }
}
function materiPilih(r, mid) { r.mid = mid; const m = MATERI_KAT.find(x => x.id === mid); if (m) r.mtxt = m.isi.join('\n'); }
const saveH = kid => iPut('h:' + kid, H[kid]);
const saveK = () => iPut('kegs', KEGS);
const online = () => navigator.onLine !== false;

/* ---------- tanggal ---------- */
const fm = (iso, o) => new Intl.DateTimeFormat('id-ID', o).format(new Date(iso + 'T00:00:00'));
const tglPanjang = i => fm(i, { day: 'numeric', month: 'long', year: 'numeric' });
const tglPendek = i => fm(i, { day: 'numeric', month: 'short' });
const hariNama = i => fm(i, { weekday: 'long' });
function rentang(d) {
  if (!d || !d.length) return '';
  if (d.length < 2) return tglPanjang(d[0]);
  const a = new Date(d[0] + 'T00:00:00'), b = new Date(d[d.length - 1] + 'T00:00:00');
  return a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear() ? `${a.getDate()} – ${tglPanjang(d[d.length - 1])}` : `${tglPendek(d[0])} – ${tglPanjang(d[d.length - 1])}`;
}
const WA_SELESAI = '6285856848758'; // +62 858-5684-8758: tujuan pemberitahuan kegiatan selesai
function waSelesai(kid) { // buka WhatsApp dengan pesan "kegiatan selesai" (dipanggil dari ketukan tombol Selesai)
  const k = KEGS[kid] || {}, pic = String(k.namaTtd || '').trim() || (ME && ME.nama) || '';
  const msg = `*KEGIATAN SELESAI*\n\nKegiatan berikut sudah diselesaikan (laporan 100% lengkap):\n\n📌 *Kegiatan:* ${namaTampil(k)}\n📅 *Tanggal:* ${rentang(k.tgl)}\n📍 *Tempat:* ${k.tempat || '-'}\n👤 *PIC:* ${pic}\n\nTrims.`;
  const url = 'https://wa.me/' + WA_SELESAI + '?text=' + encodeURIComponent(msg);
  try { const w = window.open(url, '_blank'); if (!w) location.href = url; } catch (e) { location.href = url; }
}
const todayIso = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const jamNow = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0'); };

/* ---------- ikon ---------- */
const I = {
  back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  pen: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l4-1 11-11a2.1 2.1 0 00-3-3L5 16l-1 4z"/><path d="M14 7l3 3"/></svg>',
  cam: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z"/><circle cx="12" cy="13.2" r="3.4"/></svg>',
  list: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6.2l1 1 1.8-2M4 12.2l1 1 1.8-2M4 18.2l1 1 1.8-2"/></svg>',
  chev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  pensm: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l4-1 11-11a2.1 2.1 0 00-3-3L5 16l-1 4z"/><path d="M14 7l3 3"/></svg>',
};

/* ---------- hitung ---------- */
function stat(kid, kl) { // kl: hitung khusus satu alat (PAPA); tanpa kl = semua peserta
  const k = KEGS[kid], h = hOf(kid), peserta = pesByKl(k, kl), days = (k && k.tgl) || [];
  const aktif = peserta.filter(p => !isBatal(h, p));
  let ttd = 0, ttdTotal = 0; aktif.forEach(p => days.forEach(d => { if (!perluHari(h, p, d, days, k)) return; ttdTotal++; if (sudahTtd(h, p, d)) ttd++; }));
  return { aktif: aktif.length, batal: peserta.length - aktif.length, remedial: aktif.filter(p => isRem(h, p)).length, ttd, ttdTotal, foto: aktif.filter(p => fotoLengkap(k, h, p)).length, ttdPic: ttdOrgOk(h, k) };
}
/* Status kegiatan di daftar = mengikuti Pratinjau Laporan (lapCek): "Lengkap" hanya bila SEMUA bagian laporan lengkap.
   Belum lengkap: sebelum hari pertama = "Belum mulai"; selama tanggal kegiatan = "Sedang berjalan"; sesudah hari terakhir = "Belum lengkap". */
const LCC = {};
function lapSemua(kid) { // hasil lapCek ringkas (di-cache selama datanya tidak berubah, supaya daftar kegiatan tetap ringan)
  const k = KEGS[kid], h = hOf(kid), sig = [OHV, h.rev || 0, h.upd || 0, fnv(JSON.stringify(k)), Object.keys(XM[kid] || {}).length, Object.keys(SFD[kid] || {}).length, Object.values(SFT[kid] || {}).reduce((a, b) => a + (+b || 0), 0), DEV, todayIso()].join('|');
  if (LCC[kid] && LCC[kid].sig === sig) return LCC[kid].all;
  let all = false; try { all = !!lapCek(kid).all; } catch (e) { all = false; }
  LCC[kid] = { sig, all }; return all;
}
function statusKeg(kid) {
  const k = KEGS[kid] || {}, tg = k.tgl || [], hari = todayIso(), aw = tg[0] || '', ak = tg[tg.length - 1] || '';
  if (lapSemua(kid)) return ['Lengkap', 'ok'];
  if (aw && hari < aw) return ['Belum mulai', ''];
  if (!ak || hari <= ak) return ['Sedang berjalan', 'warn'];
  return ['Belum lengkap', 'bad'];
}
const mediaList = h => {
  const out = [];
  Object.keys(h.hadir).forEach(pid => Object.keys(h.hadir[pid]).forEach(d => { if (h.hadir[pid][d]) out.push([`s_${pid}_${d}`, h.hadir[pid][d]]); }));
  Object.keys(h.foto).forEach(pid => { if (h.foto[pid]) out.push([`f_${pid}`, h.foto[pid]]); });
  FOTO_KEYS.slice(1).forEach(fk => Object.keys(h[fk] || {}).forEach(pid => { if (h[fk][pid]) out.push([`${fMk(fk)}${pid}`, h[fk][pid]]); }));
  if (h.ttdPic) out.push(['pic', h.ttdPic]);
  if (h.n1) out.push(['n1', h.n1]);
  if (h.n2) out.push(['n2', h.n2]);
  Object.keys(h.nrs || {}).forEach(d => { if (h.nrs[d]) out.push([`nr_${d}`, h.nrs[d]]); });
  Object.keys(h.hfoto || {}).forEach(d => (h.hfoto[d] || []).forEach(f => out.push([`d_${d}_${me4()}_${f.i}`, f.u])));
  return out;
};
function pending() {
  let n = 0;
  Object.keys(H).forEach(kid => {
    if (!KEGS[kid]) return; const h = H[kid];
    mediaList(h).forEach(([k, d]) => { if (h.sent[k] !== fnv(d)) n++; });
    if (h.dirty) n++;
    n += (h.gone || []).length;
  });
  return n;
}
const flags = h => {
  const hadir = {}; Object.keys(h.hadir).forEach(pid => { const m = {}; Object.keys(h.hadir[pid]).forEach(d => { if (h.hadir[pid][d]) m[d] = 1; }); if (Object.keys(m).length) hadir[pid] = m; });
  const foto = {}; Object.keys(h.foto).forEach(pid => { if (h.foto[pid]) foto[pid] = 1; });
  const fx = {}; FOTO_KEYS.slice(1).forEach(fk => { const o = {}; Object.keys(h[fk] || {}).forEach(pid => { if (h[fk][pid]) o[pid] = 1; }); fx[fk] = o; });
  const hari = {}; new Set([...Object.keys(h.materi || {}), ...Object.keys(h.hfoto || {})]).forEach(d => { hari[d] = { ids: ((h.hfoto || {})[d] || []).map(f => f.i) }; if (d in (h.materi || {})) hari[d].materi = String(h.materi[d] || ''); });
  const nr = {}, nrk = {}; new Set([...Object.keys(h.nr || {}), ...Object.keys(h.nrs || {})]).forEach(d => { const o = { ...((h.nr || {})[d] || {}) }; if ((h.nrs || {})[d]) o.ttd = 1; const m = NRK_RE.exec(d); if (m[1]) (nrk[m[1]] = nrk[m[1]] || {})[m[2]] = o; else nr[d] = o; });
  const lap = { s1: h.lapN.s1 || {}, s2: h.lapN.s2 || {}, hari, nr, nrk }; if ('nKota' in (h.lapN || {})) lap.nKota = String(h.lapN.nKota || '');
  const mh = {}; mediaList(h).forEach(([k]) => { if (h.sent[k]) mh[k] = h.sent[k]; }); // sidik gambar yang sudah terkirim: website hanya mengunduh gambar yang berubah
  return { dev: DEV, mh, nilai: h.nilai || {}, nlT: h.nlT || {}, kel: h.kel || {}, lap, ttdN1: !!h.n1, ttdN2: !!h.n2, batal: h.batal, remedial: h.remedial || {}, hadir, foto, ...fx, ttdPic: !!h.ttdPic, ttdPicNama: h.ttdPicNama || '', selesai: !!h.selesai, selT: +h.selT || 0, nk: !!h.nk, nkT: +h.nkT || 0, tsOff: !!h.tsOff, tsT: +h.tsT || 0, log: Array.isArray(h.log) ? h.log.slice(-40) : [], admT: h.admT || 0, picNama: (ME && ME.nama) || '', upd: h.upd, rev: h.rev };
};

/* ---------- toast ---------- */
let tT = 0;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('show'), 2800); }

/* ---------- sinkron ke server ---------- */
const fbOk = () => !!window.PicFB && !!ME && window.PicFB.uid() === ME.uid;
function friendlyErr(e) {
  const m = String((e && (e.code || e.message)) || e || '');
  if (/PERMISSION_DENIED|permission/i.test(m)) return 'Aturan Firebase untuk Portal PIC belum dipasang oleh admin.';
  if (/network|timeout|terputus|lambat|fetch/i.test(m)) return 'Sinyal lemah. Akan dicoba lagi.';
  return 'Belum terkirim. Akan dicoba lagi.' + (m ? ' (' + m.slice(0, 80) + ')' : '');
}
/* Hasil satu akun disimpan sebagai SATU berkas di server. Bila akun yang sama dipakai di dua HP, HP yang mengirim belakangan akan menimpa isian HP lain.
   svMerge: sebelum mengirim, baca berkas di server; isian dari HP lain yang belum ada di sini ditambahkan (isian di HP ini menang bila sama), gambarnya diunduh. */
async function svMerge(kid, h) {
  if (!window.PicFB.hasil) return;
  const sv = hasilOff && hasilOff.has && hasilOff.has(kid) ? ((OH[kid] || {})[ME.uid] || null) : await window.PicFB.hasil(kid); /* dipantau realtime: pakai salinan server yang sudah ada (tanpa permintaan tambahan) */ if (!sv || typeof sv !== 'object' || !sv.dev || sv.dev === DEV) return;
  const sig = sv.dev + ':' + (sv.upd || 0) + ':' + (sv.rev || 0); if (h.svSig === sig) return;
  const add = (t, s) => { Object.keys(s || {}).forEach(k => { if (!(k in t)) t[k] = s[k]; }); };
  /* tanda bercap waktu (Selesai, nilai praktek ke evaluator, tanggal-jam watermark, tindakan admin): yang lebih baru menang.
     Dulu tidak digabung, sehingga HP lain dengan akun yang sama menimpa tanda Selesai dengan "belum selesai" -> kegiatan Selesai kembali ke Berjalan. */
  [['selesai', 'selT'], ['nk', 'nkT'], ['tsOff', 'tsT']].forEach(([v, t]) => { if ((+sv[t] || 0) > (+h[t] || 0)) { h[v] = !!sv[v]; h[t] = +sv[t]; } });
  if ((+sv.admT || 0) > (+h.admT || 0)) h.admT = +sv.admT;
  { const L = Array.isArray(h.log) ? h.log : (h.log = []), S2 = Array.isArray(sv.log) ? sv.log : Object.values(sv.log || {}), ada = new Set(L.map(x => x && x.k + '|' + (x.d || '') + '|' + x.t));
    S2.forEach(x => { if (x && x.k && x.t && !ada.has(x.k + '|' + (x.d || '') + '|' + x.t)) L.push(x); }); L.sort((a, b) => a.t - b.t); if (L.length > 40) L.splice(0, L.length - 40); }
  h.remedial = h.remedial || {}; add(h.batal, sv.batal); add(h.remedial, sv.remedial); add(h.kel, sv.kel);
  Object.entries(sv.nilai || {}).forEach(([pid, y]) => { if (y && typeof y === 'object') add(h.nilai[pid] = h.nilai[pid] || {}, y); });
  const l = sv.lap || {}; h.lapN = h.lapN || {};
  ['s1', 's2'].forEach(w => add(h.lapN[w] = h.lapN[w] || {}, l[w]));
  if (l.nKota != null && !('nKota' in h.lapN)) h.lapN.nKota = l.nKota;
  Object.entries(l.hari || {}).forEach(([d, hh]) => { if (hh && hh.materi != null && !(d in h.materi)) h.materi[d] = hh.materi; });
  const nrRow = (key, r) => { if (!r || typeof r !== 'object') return; const { ttd, ...x } = r; if (Object.keys(x).length && !(key in h.nr)) h.nr[key] = x; };
  Object.entries(l.nr || {}).forEach(([d, r]) => nrRow(d, r));
  Object.entries(l.nrk || {}).forEach(([kk, D]) => Object.entries(D || {}).forEach(([d, r]) => nrRow(kk + '~' + d, r)));
  const jobs = [], gone = h.gone || [], want = (key, ada, set) => { if (!ada && !gone.includes(key)) jobs.push([key, set]); };
  Object.entries(sv.hadir || {}).forEach(([pid, days]) => Object.keys(days || {}).forEach(d => want(`s_${pid}_${d}`, h.hadir[pid] && h.hadir[pid][d], u => { (h.hadir[pid] = h.hadir[pid] || {})[d] = u; })));
  Object.keys(sv.foto || {}).forEach(pid => want(`f_${pid}`, h.foto[pid], u => { h.foto[pid] = u; }));
  FOTO_KEYS.slice(1).forEach(fk => Object.keys(sv[fk] || {}).forEach(pid => want(`${fMk(fk)}${pid}`, (h[fk] || {})[pid], u => { (h[fk] = h[fk] || {})[pid] = u; })));
  if (sv.ttdPic) { want('pic', h.ttdPic, u => { h.ttdPic = u; if (!h.ttdPicNama) h.ttdPicNama = sv.ttdPicNama || ''; }); }
  if (sv.ttdN1) want('n1', h.n1, u => { h.n1 = u; }); if (sv.ttdN2) want('n2', h.n2, u => { h.n2 = u; });
  const nrT = (key, r) => { if (r && r.ttd) want('nr_' + key, (h.nrs || {})[key], u => { (h.nrs = h.nrs || {})[key] = u; }); };
  Object.entries(l.nr || {}).forEach(([d, r]) => nrT(d, r)); Object.entries(l.nrk || {}).forEach(([kk, D]) => Object.entries(D || {}).forEach(([d, r]) => nrT(kk + '~' + d, r)));
  Object.entries(l.hari || {}).forEach(([d, hh]) => ((hh && hh.ids) || []).forEach(i => { if (!((h.hfoto[d] || []).some(f => f.i === i))) want(`d_${d}_${me4()}_${i}`, false, u => { (h.hfoto[d] = h.hfoto[d] || []).push({ i, u }); }); }));
  const key = ([k]) => k; let nx = 0, gagal = null;
  await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, async () => { while (!gagal && nx < jobs.length) { const j = jobs[nx++]; try { const u = await window.PicFB.mediaOne(kid, key(j)); if (typeof u === 'string' && u) { j[1](u); h.sent[key(j)] = fnv(u); } } catch (e) { gagal = gagal || e; } } }));
  if (gagal) throw gagal;
  h.svSig = sig; h.rev = (h.rev || 0) + 1; await saveH(kid);
}

/* ---------- Informasi Umum otomatis di beranda ruangk3.com ----------
   Foto dokumentasi harian HARI TERAKHIR kegiatan yang diambil/diunggah lewat APK disimpan juga TANPA watermark (f.c).
   Salinan itu dikirim ke dh_info_foto/{kid}/{uid4}_{id} (maks. 4 per akun) + ringkasan dh_info/{kid}/{uid} {judul, isi, tgl, t, ids[]};
   beranda menampilkannya sebagai berita kategori Informasi Umum. Foto lama (sebelum v93) tidak punya salinan tanpa watermark, jadi tidak ikut. */
const hariAkhir = (k, d) => !!(k && d && Array.isArray(k.tgl) && k.tgl.length && d === k.tgl[k.tgl.length - 1]);
const INFO_MAX = 4;
function infoNode(k, d, ids) {
  const tg = (k.tgl || []).filter(Boolean), awal = tg[0], rentang = awal && awal !== d ? `${tglPanjang(awal)} – ${tglPanjang(d)}` : tglPanjang(d);
  const nama = namaTampil(k) || k.nama || 'Kegiatan training K3', tempat = [k.tempat, k.kota].filter(Boolean).join(', ');
  return { judul: `Dokumentasi ${nama}`, isi: `Dokumentasi hari terakhir kegiatan ${nama}${tempat ? ' di ' + tempat : ''}, ${rentang}.`, tgl: d, t: nowS(), ids };
}
async function infoSync(kid) {
  const k = KEGS[kid], h = H[kid]; if (!k || !h || !window.PicFB.infoPut) return;
  const tg = (k.tgl || []).filter(Boolean), d = tg[tg.length - 1]; if (!d) return;
  const fotos = ((h.hfoto || {})[d] || []).filter(f => f && f.c).slice(0, INFO_MAX), pre = me4() + '_';
  const sig = d + '|' + fotos.map(f => f.i + ':' + f.c.length).join(',') + '|' + (k.nama || '') + '|' + (k.tempat || ''); if (h.infoSig === sig) return;
  const ids = fotos.map(f => pre + f.i), lama = h.infoIds || [], put = {};
  fotos.forEach(f => { if (!lama.includes(pre + f.i)) put[pre + f.i] = f.c; });
  await window.PicFB.infoPut(kid, ids.length ? infoNode(k, d, ids) : null, put, lama.filter(x => !ids.includes(x)));
  h.infoIds = ids; h.infoSig = sig; await saveH(kid);
}
/* beda(a, b): perubahan dari kiriman terakhir a ke isian baru b sebagai peta path -> nilai (null = dihapus), sampai kedalaman 2 (mis. hadir/<pid>, nilai/<pid>, lap/nr). */
const sjs = x => JSON.stringify(x, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((o, kk) => (o[kk] = v[kk], o), {}) : v);
function beda(a, b) {
  const up = {}, isO = x => x && typeof x === 'object' && !Array.isArray(x);
  for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
    const x = (a || {})[k], y = (b || {})[k]; if (sjs(x) === sjs(y)) continue;
    if (isO(x) && isO(y)) { for (const k2 of new Set([...Object.keys(x), ...Object.keys(y)])) if (sjs(x[k2]) !== sjs(y[k2])) up[k + '/' + k2] = y[k2] === undefined ? null : y[k2]; }
    else up[k] = y === undefined ? null : y;
  }
  return up;
}
let retryT = 0;
async function sync() {
  if (ME && window.PicFB && !window.PicFB.uid() && online() && pending()) { syncErr = 'Sesi login berakhir. Hubungi admin atau masuk ulang.'; renderPill(); return; }
  if (syncing || !fbOk() || !online()) { renderPill(); return; }
  if (!pending()) { renderPill(); return; }
  syncing = true; syncErr = ''; renderPill();
  try {
    const urut = Object.keys(H).sort((a, b) => (a === P.kid ? -1 : b === P.kid ? 1 : (H[b].upd || 0) - (H[a].upd || 0))); // kegiatan yang sedang dibuka / baru diubah dikirim lebih dulu
    for (const kid of urut) {
      if (!KEGS[kid]) continue;
      const h = H[kid];
      { // gambar dikirim 3 sekaligus (kualitas/ukuran gambar tidak diubah); bila satu gagal, yang lain dituntaskan lalu error dilempar → dicoba lagi otomatis
        const todo = []; for (const [key, data] of mediaList(h)) { const hs = fnv(data); if (h.sent[key] !== hs) todo.push([key, data, hs]); }
        let nx = 0, gagal = null, nGagal = 0;
        await Promise.all(Array.from({ length: Math.min(2, todo.length) }, async () => { // 2 sekaligus: di sinyal lemah, 4 sekaligus saling berebut dan semuanya kena batas waktu
          while (nGagal < 3 && nx < todo.length) { // satu gambar gagal tidak menghentikan gambar lain; berhenti bila 3 kali gagal (sinyal putus)
            const [key, data, hs] = todo[nx++];
            try { await window.PicFB.putMedia(kid, key, data); h.sent[key] = hs; await saveH(kid); renderPill(); } catch (e) { gagal = gagal || e; nGagal++; }
          }
        }));
        if (gagal) throw gagal;
      }
      for (const key of [...(h.gone || [])]) { await window.PicFB.putMedia(kid, key, ''); h.gone = h.gone.filter(x => x !== key); await saveH(kid); renderPill(); }
      if (h.dirty) {
        try { await svMerge(kid, h); } catch (e) { if (!/permission/i.test(String((e && (e.code || e.message)) || e))) throw e; } // HP lain dengan akun yang sama sudah menulis lebih dulu: gabungkan dulu agar isiannya tidak tertimpa
        const upd = h.upd, F = JSON.parse(JSON.stringify(flags(h))), svAda = !(hasilOff && hasilOff.has && hasilOff.has(kid)) || !!(OH[kid] || {})[ME.uid], up = h.sb && svAda && window.PicFB.patchHasil ? beda(h.sb, F) : null; // dokumen di server hilang: kirim lengkap lagi
        if (up) { if (Object.keys(up).length) await window.PicFB.patchHasil(kid, up); } // hanya bagian yang berubah (2026-12-27): kiriman kecil, HP lain menerima perubahan kecil
        else await window.PicFB.putHasil(kid, F); // pertama kali di HP ini: kirim lengkap
        h.sb = F;
        if (h.upd === upd) h.dirty = false;
        await saveH(kid);
      }
    }
    for (const kid of urut) { if (KEGS[kid]) { try { await infoSync(kid); } catch (e) { } } } // Informasi Umum beranda: gagal tidak menghentikan sinkron, dicoba lagi pada sinkron berikutnya
    lastSync = Date.now(); syncErr = '';
  } catch (e) {
    syncErr = friendlyErr(e); clearTimeout(retryT); retryT = setTimeout(sync, 30000);
  } finally { syncing = false; renderPill(); if (pending() && !syncErr && online()) setTimeout(sync, 500); }
}
let syncT = 0;
function touch(kid) { const h = hOf(kid); h.upd = Math.max(nowS(), (h.upd || 0) + 1); h.rev = (h.rev || 0) + 1; h.dirty = true; saveH(kid); renderPill(); clearTimeout(syncT); syncT = setTimeout(sync, 400); if (Object.keys(h.nshared || {}).length) naraRepub(kid); if (Object.keys(h.tshared || {}).length || TTDP_ST[kid]) ttdpRepub(kid); if (Object.keys(h.tnShared || {}).length) ttnRepub(kid); }

async function restore(kid, old) { // HP baru / data lokal hilang: ambil kembali hasil yang sudah ada di server. old: HP lain dengan akun yang sama sudah mengirim yang lebih baru → gantikan salinan ini
  if (restoring.has(kid)) return; restoring.add(kid);
  try {
    const sv = await window.PicFB.hasil(kid); if (!sv) return;
    if (old && (H[kid] !== old || old.dirty || (sv.upd || 0) <= (old.upd || 0))) return;
    const upd0 = old && old.upd;
    const media = await window.PicFB.media(kid);
    const h = newH(); h.svSig = sv.dev ? sv.dev + ':' + (sv.upd || 0) + ':' + (sv.rev || 0) : ''; h.batal = sv.batal || {}; h.remedial = sv.remedial || {}; h.ttdPicNama = sv.ttdPicNama || ''; h.upd = sv.upd || 0; h.rev = sv.rev || 0; h.selesai = !!sv.selesai; h.selT = +sv.selT || 0; h.nk = !!sv.nk; h.nkT = +sv.nkT || 0; h.tsOff = !!sv.tsOff; h.tsT = +sv.tsT || 0; h.log = Array.isArray(sv.log) ? sv.log : (sv.log ? Object.values(sv.log) : []); h.admT = sv.admT || 0;
    h.nilai = sv.nilai || {}; h.kel = sv.kel || {}; { const l = sv.lap || {}; h.lapN = { s1: l.s1 || {}, s2: l.s2 || {} }; if (l.nKota != null) h.lapN.nKota = l.nKota; Object.keys(l.hari || {}).forEach(d => { if (l.hari[d].materi != null) h.materi[d] = l.hari[d].materi; }); }
    Object.keys((sv.lap || {}).nr || {}).forEach(d => { const { ttd, ...r } = sv.lap.nr[d] || {}; if (Object.keys(r).length) h.nr[d] = r; });
    Object.keys((sv.lap || {}).nrk || {}).forEach(kk => Object.keys(sv.lap.nrk[kk] || {}).forEach(d => { const { ttd, ...r } = sv.lap.nrk[kk][d] || {}; if (Object.keys(r).length) h.nr[kk + '~' + d] = r; }));
    const nrSv = key => { const m = NRK_RE.exec(key); return m[1] ? (((sv.lap || {}).nrk || {})[m[1]] || {})[m[2]] : ((sv.lap || {}).nr || {})[key]; };
    const ids = {}; Object.keys((sv.lap || {}).hari || {}).forEach(d => ((sv.lap.hari[d].ids) || []).forEach(i => { ids[`d_${d}_${me4()}_${i}`] = [d, i]; }));
    const own = key => { // hanya gambar yang tercatat di hasil akun ini (gambar PIC lain tidak ikut)
      if (key === 'pic') return !!sv.ttdPic;
      if (key === 'n1') return !!sv.ttdN1;
      if (key === 'n2') return !!sv.ttdN2;
      if (key.startsWith('nr_')) return !!((nrSv(key.slice(3)) || {}).ttd);
      if (key in ids) return true;
      { const fm = /^f([2-5]?)_/.exec(key); if (fm) { const fk = fm[1] ? 'foto' + fm[1] : 'foto'; return !!(sv[fk] && sv[fk][key.slice(fm[0].length)]); } }
      if (key.startsWith('s_') && key.length > 13) { const date = key.slice(-10), pid = key.slice(2, -11); return !!(sv.hadir && sv.hadir[pid] && sv.hadir[pid][date]); }
      return false;
    };
    Object.keys(media).forEach(key => {
      const d = media[key]; if (typeof d !== 'string' || !d || !own(key)) return;
      if (key === 'pic') h.ttdPic = d;
      else if (key === 'n1') h.n1 = d;
      else if (key === 'n2') h.n2 = d;
      else if (key.startsWith('nr_')) h.nrs[key.slice(3)] = d;
      else if (key in ids) { const [dd, ii] = ids[key]; (h.hfoto[dd] = h.hfoto[dd] || []).push({ i: ii, u: d }); }
      else if (/^f[2-5]?_/.test(key)) { const fm = /^f([2-5]?)_/.exec(key), fk = fm[1] ? 'foto' + fm[1] : 'foto'; (h[fk] = h[fk] || {})[key.slice(fm[0].length)] = d; }
      else { const date = key.slice(-10), pid = key.slice(2, -11); (h.hadir[pid] = h.hadir[pid] || {})[date] = d; }
      h.sent[key] = fnv(d);
    });
    if (old) { if (H[kid] !== old || old.dirty || old.upd !== upd0) return; ['nshared', 'naraSeen', 'tshared', 'ttdpSeen', 'tnShared'].forEach(f => { h[f] = old[f] || {}; }); if (old.fshared) h.fshared = true; if (old.goneAt) h.goneAt = old.goneAt; }
    nrGabung(h, KEGS[kid]); H[kid] = h; await saveH(kid); renderSoft();
  } catch (e) { /* dicoba lagi saat tarik data berikutnya */ } finally { restoring.delete(kid); }
}

/* Kegiatan dari server. Dua jalur memakai fungsi yang sama: pendengar realtime (perubahan dari web tampil dalam hitungan detik)
   dan pull() (cadangan: dipanggil saat dibuka / kembali online / tiap 1 menit bila pendengar putus). */
let AKH = { ok: false, t: 0 }, AKH_L = false, SAMPAH = {}, sampahOff = null, watchMode = '', watchDay = '', lastPart = false; // AKH.ok: semua kegiatan di server sudah punya `akhir` -> cukup pantau kegiatan aktif
let lastSrvObj = {}, goneT = null, lastSrv = '', watchOff = null, watchUid = null, watchGot = 0, pendR = false;
let UPL = 0; // pemilih berkas sedang terbuka: jangan render ulang layar (input bisa hilang sebelum berkas terpilih)
let UT = 0, UTSELF = 0; // waktu terakhir jari/mouse menggulir layar (gulir buatan aplikasi sendiri tidak dihitung)
['touchmove', 'wheel'].forEach(ev => document.addEventListener(ev, () => { UT = Date.now(); }, { passive: true, capture: true }));
document.addEventListener('scroll', () => { if (Date.now() > UTSELF) UT = Date.now(); }, { passive: true, capture: true }); // termasuk gulir lanjutan (inersia) setelah jari lepas
const busy = () => { const a = document.activeElement; return !!CAM || Date.now() < UPL || Date.now() - UT < 700 || !!$('#pad') || !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
function renderSoft() { if (busy()) { pendR = true; return; } pendR = false; render(); } // jangan merusak layar yang sedang diketik/dipakai kamera
setInterval(() => { if (pendR && !busy()) renderSoft(); }, 500);
document.addEventListener('focusout', () => { if (pendR) setTimeout(() => { if (pendR && !busy()) renderSoft(); }, 150); });
async function applyKegs(srv, part) { // part: srv hanya kegiatan aktif (kegiatan lain di HP tetap; dihapus admin = lewat dh_sampah)
  const sg = (part ? 'p' : 'f') + fnv(JSON.stringify(srv)); if (sg === lastSrv) return false; lastSrv = sg; lastPart = !!part;
  const baru = [];
  Object.keys(srv).forEach(kid => { const k = srv[kid]; if (!k || typeof k !== 'object') return; k.id = kid; if (!Array.isArray(k.peserta)) k.peserta = Object.values(k.peserta || {}); { const ks1 = kelasArr(k).filter(Boolean); if (k.papa && !k.b3 && ks1.length === 1) k.peserta.forEach(p => { if (p && (p.nama || '').trim() && p.kelas !== ks1[0]) p.kelas = ks1[0]; }); } /* hanya satu alat: semua peserta ikut alat itu (data lama yang alatnya belum dipilih tidak boleh tersembunyi di kartu 'Tanpa kelas') */ if (!Array.isArray(k.tgl)) k.tgl = Object.values(k.tgl || {}); if (!KEGS[kid]) baru.push(kid); KEGS[kid] = k; });
  lastSrvObj = srv; let tunggu = false;
  Object.keys(KEGS).forEach(kid => { // dihapus admin: buang dari HP. Bila masih ada data belum terkirim, beri waktu 10 menit lalu tetap dibuang (kegiatannya sudah tidak ada, hasilnya tidak bisa dipakai admin)
    const h0 = H[kid];
    if (srv[kid]) { if (h0 && h0.goneAt) { delete h0.goneAt; saveH(kid); } return; }
    if (part) { const sp = SAMPAH[kid]; if (!sp || !((+sp.t || 0) > (+(KEGS[kid] && KEGS[kid].upd) || 0))) return; } // mode aktif: hanya kegiatan yang tercatat dihapus SETELAH versi terakhirnya (dipulihkan = upd lebih baru, tetap)
    const h = H[kid];
    if (h && (h.dirty || mediaList(h).some(([k, d]) => h.sent[k] !== fnv(d)))) {
      if (!h.goneAt) { h.goneAt = Date.now(); saveH(kid); }
      if (Date.now() - h.goneAt < 600000) { tunggu = true; return; }
    }
    delete KEGS[kid]; delete H[kid]; iDel('h:' + kid); iDel('w:' + kid); delete WM[kid]; delete WH[kid]; delete wmSig[kid];
  });
  if (tunggu) { clearTimeout(goneT); goneT = setTimeout(() => { lastSrv = ''; applyKegs(lastSrvObj, lastPart); }, 610000); }
  await saveK(); pullErr = '';
  baru.forEach(kid => { if (!H[kid]) restore(kid); });
  try { admGot(ADM_LAST); } catch (e) { }
  if (!part) { const ok = Object.values(srv).every(k => !k || typeof k !== 'object' || !(Array.isArray(k.tgl) ? k.tgl : Object.values(k.tgl || {})).filter(Boolean).length || !!k.akhir); // semua kegiatan sudah ditandai web (akhir): HP boleh hanya memantau kegiatan aktif
    AKH = { ok, t: Date.now() }; iPut('akh', AKH); if (ok && watchMode === 'full') setTimeout(() => { stopWatch(); startWatch(); }, 0); }
  ttdpRepubAll(); startHasilOwn(); hasilAtur(); renderSoft(); return true;
}
let admOff = null, admUid = null;
function stopAdm() { if (admOff) { try { admOff(); } catch (e) { } } admOff = null; admUid = null; }
function startAdm() { // penanda Selesai / Kembalikan dari admin web (Rekap Kegiatan)
  if (!fbOk() || !window.PicFB.watchAdm || !ME || (admOff && admUid === ME.uid)) return;
  stopAdm(); const uid = ME.uid; admUid = uid;
  try { admOff = window.PicFB.watchAdm(obj => { if (ME && ME.uid === uid) admGot(obj || {}); }, () => { if (admUid === uid) { admOff = null; admUid = null; } }); } catch (e) { admOff = null; admUid = null; }
}
let ADM_LAST = {};
function admGot(obj) { ADM_LAST = obj; // tiap tindakan admin (waktu t lebih baru dari yang pernah dipakai HP ini) diterapkan SEKALI: fin=true -> Selesai, fin=false -> dibuka lagi
  let ch = false;
  Object.keys(KEGS).forEach(kid => {
    const a = obj[kid]; if (!a || typeof a !== 'object') return;
    const h = hOf(kid), t = Number(a.t) || 0; if (t <= (h.admT || 0)) return;
    h.admT = t; const f = !!a.fin; // tindakan admin hanya berlaku bila LEBIH BARU dari tanda Selesai akun ini (dulu tindakan lama "kembalikan" bisa membuka lagi kegiatan yang sudah diselesaikan PIC sesudahnya)
    if (t > (+h.selT || 0)) { h.selesai = f; h.selT = t; if (P.kid === kid && f) { P.screen = 'home'; P.kid = null; P.kl = null; } } touch(kid); ch = true;
  });
  if (ch) { renderSoft(); }
}
function stopWatch() { stopAdm(); if (watchOff) { try { watchOff(); } catch (e) { } } watchOff = null; watchUid = null; watchGot = 0; watchMode = ''; }
function startWatch() {
  startNara(); startTtdp(); startFoto(); startHasil(); startAdm();
  if (!fbOk() || !window.PicFB.watchKegiatan) return;
  const aktif = AKH.ok && !!window.PicFB.watchKegiatanAktif, mode = aktif ? 'aktif' : 'full';
  if (watchOff && watchUid === ME.uid && watchMode === mode && (!aktif || watchDay === todayIso())) return;
  stopWatch();
  const uid = ME.uid; watchUid = uid; watchMode = mode; watchDay = todayIso();
  const err = () => { if (watchUid === uid) { watchOff = null; watchUid = null; watchGot = 0; watchMode = ''; } };
  try {
    if (aktif) { // kegiatan aktif saja: hari terakhir <= 45 hari lalu atau diubah 14 hari terakhir (2026-12-27; dulu seluruh dh_kegiatan sejak awal)
      watchOff = window.PicFB.watchKegiatanAktif(isoMundur(45), Date.now() - 14 * 864e5, srv => { if (ME && ME.uid === uid) { watchGot = Date.now(); applyKegs(srv || {}, true).catch(() => { }); } }, err);
      if (!sampahOff && window.PicFB.watchSampah) { try { sampahOff = window.PicFB.watchSampah(o => { SAMPAH = o || {}; if (watchMode === 'aktif' && watchGot) { lastSrv = ''; applyKegs(lastSrvObj, true).catch(() => { }); } }, () => { sampahOff = null; }); } catch (e) { sampahOff = null; } }
    } else watchOff = window.PicFB.watchKegiatan(srv => { if (ME && ME.uid === uid) { watchGot = Date.now(); applyKegs(srv || {}).catch(() => { }); } }, err);
  } catch (e) { watchOff = null; watchUid = null; watchMode = ''; }
}
async function pull(force) {
  if (!fbOk() || !online()) return;
  if (!AKH_L) { AKH = (await iGet('akh')) || { ok: false, t: 0 }; AKH_L = true; }
  const mingguan = AKH.ok && Date.now() - (AKH.t || 0) > 7 * 864e5; // seminggu sekali tetap diperiksa penuh (kegiatan lama yang diubah / dihapus)
  if (mingguan) { force = true; hasilPenuh(); }
  startWatch(); soffUpdate();
  try {
    const live = !force && watchOff && (watchGot || watchMode === 'aktif'); // pendengar realtime hidup / mode aktif: tak perlu unduh seluruh daftar
    const [srv, prof] = await Promise.all([live ? null : window.PicFB.kegiatan(), window.PicFB.profile(ME.uid)]);
    if (!prof) { await doLogout(true, 'Akun PIC ini sudah dihapus oleh admin utama.'); return; }
    if (prof.aktif === false) { await doLogout(true, 'Akun ini dinonaktifkan oleh admin utama.'); return; }
    if (prof.nama && prof.nama !== ME.nama) { ME.nama = prof.nama; iPut('me', ME); }
    if ((prof.pjk3 === 'jabar' ? 'jabar' : '') !== (ME.pjk3 || '')) { ME.pjk3 = prof.pjk3 === 'jabar' ? 'jabar' : ''; iPut('me', ME); renderSoft(); } // PJK3 akun diubah admin
    if (!srv || !await applyKegs(srv)) { if (pullErr) { pullErr = ''; renderSoft(); } }
  } catch (e) { pullErr = friendlyErr(e); }
}

/* ---------- Pop up pengingat: kegiatan sudah lewat tapi belum lengkap, hanya untuk PIC pemilik kegiatan (nama PIC di kegiatan = nama akun) ---------- */
const ING_HINT = { 'nirwanakrisna28@gmail.com': ['nirwana'], 'kipli.lpmi@gmail.com': ['rafli', 'kipli'] }; // cadangan bila nama akun tidak mirip nama PIC di kegiatan
const ingTok = t => String(t || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
function ingKata() { // kata-kata nama PIC untuk akun yang sedang masuk
  const u = String((ME && ME.user) || '').trim().toLowerCase(), set = new Set([...(ING_HINT[u] || []), ...(ING_HINT[u + '@gmail.com'] || [])]);
  ingTok(ME && ME.nama).filter(t => t.length >= 4).forEach(t => set.add(t)); return set;
}
/* Nama PIC kegiatan (Input Kegiatan > Tanda tangan penyelenggara > Nama = node namaTtd) dicocokkan dengan nama akun PIC (2026-12-25):
   cocok bila semua kata nama yang lebih pendek ada di nama yang lain (gelar & kata < 3 huruf diabaikan; "Rina" cocok "Rina Marlina, S.T",
   tetapi "Rina Marlina" TIDAK cocok "Rina Wulandari"), atau kata cadangan ING_HINT akun ini. Kegiatan yang nama PIC-nya masih kosong tidak tampil (kecuali akun ini sudah mengisi data di kegiatan itu). Kegiatan tidak dihapus dari HP, hanya disembunyikan. */
const GELAR = new Set(['st', 'skm', 'sh', 'se', 'si', 'sp', 'mt', 'mm', 'msi', 'ir', 'dr', 'drs', 'amd', 'skom', 'spd', 'ssi', 'mkes', 'ak']);
const picKata = t => String(t || '').toLowerCase().replace(/,.*$/, ' ').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(x => x.length >= 3 && !GELAR.has(x));
function picCocok(k) {
  const t = picKata(k && k.namaTtd); if (!t.length) return null; // belum ada nama PIC
  const m = picKata(ME && ME.nama), u = String((ME && ME.user) || '').trim().toLowerCase(), hint = [...(ING_HINT[u] || []), ...(ING_HINT[u + '@gmail.com'] || [])];
  if (hint.some(h => t.includes(h))) return true;
  if (!m.length) return false;
  const [a, b] = t.length <= m.length ? [t, new Set(m)] : [m, new Set(t)];
  return a.every(x => b.has(x));
}
const picTampil = k => { const c = picCocok(k); if (c !== null) return c; const h = k && H[k.id]; return !!(h && h.upd); }; // beranda: hanya kegiatan dengan nama PIC akun ini; nama PIC kosong = tidak tampil, kecuali akun ini sudah punya isian di kegiatan itu
function ingMilik(k) { return picCocok(k) === true; }
function ingDaftar() {
  return Object.keys(KEGS).filter(kid => { const k = KEGS[kid]; return k && pjkMilik(k) && !selesaiEff(kid) && ingMilik(k) && statusKeg(kid)[0] === 'Belum lengkap'; })
    .sort((a, b) => String((KEGS[b].tgl || [])[0] || '').localeCompare(String((KEGS[a].tgl || [])[0] || '')))
    .map(kid => { let kurang = []; try { kurang = lapCek(kid).secs.filter(x => x.st !== 'ok').map(x => (x.grp ? x.grp + ' – ' : '') + x.judul + (x.kosong ? ' (belum ada data)' : ' (' + x.ok + '/' + x.total + ')')); } catch (e) { } return { kid, k: KEGS[kid], kurang }; });
}
function ingLengkap() { // kegiatan milik akun ini yang laporannya sudah 100% tetapi belum ditekan Selesai
  return Object.keys(KEGS).filter(kid => { const k = KEGS[kid]; return k && pjkMilik(k) && !selesaiEff(kid) && ingMilik(k) && lapSemua(kid); })
    .sort((a, b) => String((KEGS[b].tgl || [])[0] || '').localeCompare(String((KEGS[a].tgl || [])[0] || ''))).map(kid => ({ kid, k: KEGS[kid] }));
}
let INGAT = false, INGT = null, INGHTML = ''; // INGHTML: isi pop up yang sedang tampil (render() membuat ulang #ovl, jadi pop up dipasang lagi sampai ditutup)
function ingatkan(paksa) {
  if (!ME || P.screen === 'login') return;
  if (INGAT && !paksa) return;
  if (!Object.keys(KEGS).length) return;
  const ov = $('#ovl'); if (!ov) return;
  if (busy() || ov.innerHTML.trim()) { clearTimeout(INGT); INGT = setTimeout(() => ingatkan(paksa), 4000); return; } // layar sedang dipakai (kamera, TTD, isian): tunggu
  const d = ingDaftar(), L = ingLengkap(); INGAT = true; if (!d.length && !L.length) return;
  const kartu = (x, sel) => `<button type="button" class="kcard" data-act="ingopen" data-id="${esc(x.kid)}"${sel ? ' data-sel="1"' : ''}><h3>${esc(namaTampil(x.k))}</h3><small>${esc(rentang(x.k.tgl))}${x.k.tempat ? ' · ' + esc(x.k.tempat) : ''}</small>${sel ? '<small style="color:#15803d">Laporan sudah 100%. Ketuk, lalu tekan tombol Selesai di bagian bawah.</small>' : `<small style="color:#b91c1c">Kurang: ${x.kurang.slice(0, 4).map(esc).join('; ')}${x.kurang.length > 4 ? ` dan ${x.kurang.length - 4} lainnya` : ''}</small>`}</button>`;
  ov.innerHTML = INGHTML = `<div class="overlay"><div class="sheet" role="dialog" aria-modal="true" aria-label="Pengingat kegiatan"><b style="font-family:var(--f-display);font-size:17px">${L.length && !d.length ? '✔ Kegiatan sudah 100%' : d.length && !L.length ? '⚠ Kegiatan belum lengkap' : '🔔 Pengingat kegiatan'}</b>
    ${L.length ? `<div class="hint" style="color:#15803d"><b>Sudah 100%:</b> ${L.length} kegiatan Anda sudah lengkap. Silakan tekan <b>Selesai</b> supaya admin mendapat kabar.</div>${L.map(x => kartu(x, true)).join('')}` : ''}
    ${d.length ? `<div class="hint"><b>Belum lengkap:</b> ${d.length} kegiatan Anda sudah lewat tanggalnya tetapi laporannya masih ada yang kurang. Ketuk kegiatan untuk melengkapi.</div>${d.map(x => kartu(x, false)).join('')}` : ''}
    <div class="row end"><button type="button" class="btn" data-act="padno">Nanti</button></div></div></div>`;
}
let INGH = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) INGH = Date.now(); else if (INGH && Date.now() - INGH > 10 * 60 * 1000) { INGAT = false; INGH = 0; clearTimeout(INGT); INGT = setTimeout(() => ingatkan(), 2500); } }); // dibuka lagi setelah >10 menit di latar: ingatkan lagi

/* ---------- login / keluar ---------- */
async function doLogin(user, pw) {
  if (!window.PicFB) throw new Error(online() ? 'Layanan login belum siap. Muat ulang aplikasi lalu coba lagi.' : 'Tidak ada sinyal. Masuk pertama kali membutuhkan internet.');
  const me = await window.PicFB.login(user, pw);
  ME = me; await iPut('me', ME);
  P = { screen: 'home', kid: null, day: 0, q: '', err: '' };
  render(); startWatch(); pull(); sync();
  INGAT = false; clearTimeout(INGT); INGT = setTimeout(() => ingatkan(), 6000);
}
async function doLogout(force, msg) {
  if (!force && pending()) { askLogout(); return; }
  stopWatch(); stopHasil(); if (naraOff) { try { naraOff(); } catch (e) { } } naraOff = null; naraUid = null; if (ttdpOff) { try { ttdpOff(); } catch (e) { } } ttdpOff = null; ttdpUid = null; if (fotoOff) { try { fotoOff(); } catch (e) { } } fotoOff = null; fotoUid = null; FOTOST = {}; lastSrv = '';
  try { if (window.PicFB) await window.PicFB.logout(); } catch (e) {}
  INGAT = false; INGHTML = ''; clearTimeout(INGT); { const ov = $('#ovl'); if (ov) ov.innerHTML = ''; }
  ME = null; KEGS = {}; const ks = Object.keys(H); H = {};
  await iDel('me'); await iDel('kegs'); await iDel('akh'); await iDel('oh'); AKH = { ok: false, t: 0 }; AKH_L = false; SAMPAH = {}; if (sampahOff) { try { sampahOff(); } catch (e) { } } sampahOff = null; await Promise.all(ks.map(k => iDel('h:' + k)));
  P = { screen: 'login', kid: null, day: 0, q: '', err: msg || '' }; render();
}
function askLogout() {
  const o = $('#ovl'); const n = pending();
  o.innerHTML = `<div class="overlay"><div class="sheet" role="dialog" aria-modal="true"><b style="font-family:var(--f-display);font-size:17px">Keluar dari aplikasi?</b>
    <div class="hint">Masih ada <b>${n}</b> data yang belum terkirim ke server. Bila keluar sekarang, data itu hilang dari HP ini. Sebaiknya tunggu sampai ada sinyal.</div>
    <div class="row end"><button class="btn" data-act="padno">Batal</button><button class="btn bad" data-act="logoutforce">Tetap keluar</button></div></div></div>`;
}

function askPw() {
  $('#ovl').innerHTML = `<div class="overlay"><div class="sheet" role="dialog" aria-modal="true" aria-label="Ganti kata sandi"><b style="font-family:var(--f-display);font-size:17px">Ganti kata sandi</b>
    <div class="hint">Butuh sinyal. Kata sandi baru minimal 6 karakter.</div>
    <div class="field"><label for="pwOld">Kata sandi sekarang</label><input id="pwOld" type="password" autocomplete="current-password"></div>
    <div class="field"><label for="pwNew">Kata sandi baru</label><input id="pwNew" type="password" autocomplete="new-password"></div>
    <div class="err" id="pwErr" role="alert"></div>
    <div class="row end"><button class="btn" data-act="padno">Batal</button><button class="btn pri" data-act="pwok" id="pwBtn">Simpan</button></div></div></div>`;
}
async function savePw() {
  const o = $('#pwOld').value, n = $('#pwNew').value, er = $('#pwErr');
  if (n.length < 6) { er.textContent = 'Kata sandi baru minimal 6 karakter.'; return; }
  if (!online() || !window.PicFB) { er.textContent = 'Tidak ada sinyal. Coba lagi saat online.'; return; }
  $('#pwBtn').disabled = true;
  try { await window.PicFB.changePassword(o, n); $('#ovl').innerHTML = ''; toast('Kata sandi diganti.'); }
  catch (e) { er.textContent = (e && e.message) || 'Gagal mengganti kata sandi.'; $('#pwBtn').disabled = false; }
}

/* ---------- tampilan ---------- */
function pillHtml() {
  const n = pending();
  if (syncErr) return `<button type="button" class="sync err" data-act="sync" title="${esc(syncErr)}"><span class="dot"></span>${n} belum terkirim</button>`;
  if (!online()) return `<button type="button" class="sync off" data-act="sync"><span class="dot"></span>Offline${n ? ` · ${n} menunggu` : ''}</button>`;
  if (syncing) return `<button type="button" class="sync send" data-act="sync"><span class="dot"></span>Mengirim…</button>`;
  if (n) return `<button type="button" class="sync send" data-act="sync"><span class="dot"></span>${n} menunggu</button>`;
  return `<button type="button" class="sync ok" data-act="sync"><span class="dot"></span>Tersinkron</button>`;
}
function renderPill() { $$('.sync').forEach(el => { el.outerHTML = pillHtml(); }); }
const appbar = (title, sub, back) => `<div class="appbar">${back ? `<button type="button" class="back" data-act="back" aria-label="Kembali">${I.back}</button>` : `<img src="${LOGO}" alt="LPMI">`}<div class="ttl"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>${ME ? pillHtml() : ''}</div>`;
const bar = (lbl, a, b) => `<div class="bar${b && a >= b ? ' full' : ''}"><span style="font-weight:500;color:var(--muted)">${lbl}</span><i><b style="width:${b ? Math.min(100, Math.round(a / b * 100)) : 0}%"></b></i><span>${a}/${b}</span></div>`;

/* ---------- pratinjau laporan: cek kelengkapan semua bagian ---------- */
function withKl(kl, fn) { const o = P.kl; P.kl = kl; try { return fn(); } finally { P.kl = o; } }
function ahliAuto(kid, k) { // penandatangan Ahli K3 Daftar Nilai dari Absensi Narasumber (sama dengan website, wrd.js ahliNilai); null = tidak ada, pakai isian manual
  try { const W = window.Wrd; if (!W || !W.ahliNilai) return null; const e = wrdEv(kid, k), g = W.kelasGroups(e).find(x => x.ev.peserta.length), r = W.ahliNilai(g ? g.ev : e);
    return r && r.auto ? r : null; } catch (e) { return null; }
}
function lapCek(kid) {
  const k = KEGS[kid], h = hOf(kid), ln = LAPK(k), papa = papaOf(k), days = k.tgl || [];
  const grp = papa ? klGroups(k) : [{ kl: undefined, n: (k.peserta || []).length }], secs = [];
  const gl = g => papa ? klLabel(g.kl) : '', sfx = g => (g.kl == null ? '' : '~' + g.kl);
  const add = s => { s.kosong = !!s.kosong; s.pct = s.kosong ? 0 : (s.total ? s.ok / s.total : 1); s.st = s.kosong ? 'bad' : (s.ok >= s.total ? 'ok' : s.ok ? 'warn' : 'bad'); s.rows.sort((a, b) => (a.st === 'ok') - (b.st === 'ok')); secs.push(s); return s; };
  const base = (id, judul, to, g) => ({ id, judul, grp: g ? gl(g) : '', to, kl: g ? g.kl : null, ok: 0, total: 0, rows: [], info: [], kurang: '' });
  // 1. Daftar Hadir (TTD peserta)
  grp.forEach(g => {
    const ps = urutKelas(k, pesByKl(k, g.kl)), aktif = ps.filter(p => !isBatal(h, p)), s = base('abs' + sfx(g), 'Daftar Hadir (TTD peserta)', 'abs', g);
    aktif.forEach(p => {
      const need = days.filter(d => perluHari(h, p, d, days, k)), ch = need.map(d => ['Hari ' + (days.indexOf(d) + 1), sudahTtd(h, p, d) ? 'ok' : 'bad']), miss = ch.filter(c => c[1] === 'bad').length;
      s.total += need.length; s.ok += need.length - miss; s.rows.push({ t: p.nama, s: isRem(h, p) ? 'Remedial (TTD hari terakhir saja)' : '', st: miss ? 'bad' : 'ok', chips: ch });
    });
    if (ps.length > aktif.length) s.info.push(`${ps.length - aktif.length} peserta Cancel (tidak dihitung).`);
    if (!ps.length) s.kosong = true; else if (s.total > s.ok) s.kurang = `${s.total - s.ok} TTD belum`;
    add(s);
  });
  // 2. Dokumentasi Peserta (foto)
  const nMax = Math.max(1, ...(k.peserta || []).map(p => fotoN(k, p)));
  grp.forEach(g => {
    const ps = urutKelas(k, pesByKl(k, g.kl)), aktif = ps.filter(p => !isBatal(h, p)), s = base('dok' + sfx(g), 'Dokumentasi Peserta' + (nMax > 1 ? ` (${Math.max(1, ...ps.map(p => fotoN(k, p)))} foto per peserta)` : ''), 'dok', g);
    aktif.forEach(p => {
      const keys = fotoKeysP(k, p), th = keys.map((key, i) => { const own = h[key] && h[key][p.id]; return { pv: `p|${p.id}|${key}`, lb: keys.length === 6 ? `H${fotoHr(key)} Foto ${2 - fotoNo(key) % 2}` : keys.length > 1 ? 'Foto ' + (i + 1) : 'Foto', src: own || '', st: own ? 'own' : webF(p, key) ? 'web' : xF(h, p.id, key) ? 'x' : 'none' }; }), lengkap = isRem(h, p) || th.every(t => t.st !== 'none');
      s.total++; if (lengkap) s.ok++; s.rows.push({ t: p.nama, s: isRem(h, p) ? 'DI BATCH SEBELUMNYA (remedial)' : '', st: lengkap ? 'ok' : 'bad', thumbs: th });
    });
    if (ps.length > aktif.length) s.info.push(`${ps.length - aktif.length} peserta Cancel (tidak dihitung).`);
    if (!ps.length) s.kosong = true; else if (s.total > s.ok) s.kurang = `${s.total - s.ok} peserta belum lengkap`;
    add(s);
  });
  // 3. Dokumentasi Harian
  if (ln.harian) {
    const s = base('dhr', 'Dokumentasi Harian', 'dhr', null); let satu = false;
    days.forEach((d, i) => {
      const m = materiOf(h, k, d).trim(), n = hfN(h, d), ok = !!m && n >= 1; if (n === 1) satu = true;
      s.total++; if (ok) s.ok++;
      s.rows.push({ t: `Hari ${i + 1} · ${tglPendek(d)}`, st: ok ? 'ok' : 'bad', s: m, chips: [['Materi', m ? 'ok' : 'bad'], [n + ' foto', n >= 2 ? 'ok' : n === 1 ? 'warn' : 'bad']], thumbs: (h.hfoto[d] || []).map(f => ({ pv: `d|${d}|${f.i}`, lb: 'Foto', src: f.u, st: 'own' })) });
    });
    if (satu) s.info.push('Disarankan 2 foto per hari (satu halaman laporan memuat 2 foto).');
    if (!days.length) s.kosong = true; else if (s.total > s.ok) s.kurang = `${s.total - s.ok} hari belum lengkap`;
    add(s);
  }
  // 4. Absensi Narasumber
  if (ln.nara) {
    const gn = (k.b3 && papa) ? grp : [{ kl: undefined }];
    gn.forEach(g => {
      const pf = (k.b3 && papa && g.kl) ? kelasKey(g.kl) + '~' : '', ds = k.b3 ? withKl(g.kl, () => absDays(k)) : days, s = base('nar' + (k.b3 && papa ? sfx(g) : ''), 'Absensi Narasumber', 'nar', k.b3 && papa ? g : null); let kosongMateri = 0;
      ds.forEach(d0 => {
        const i = days.indexOf(d0);
        nrKeys(h, k, d0, pf).forEach((key, n) => {
          const r = nrOf(h, k, key), ttd = nrTtd(h, key, k), nama = r.nama.trim(); if (n && !nama && !ttd) return; // baris tambahan yang kosong tidak dicetak
          const ok = !!nama && ttd, mat = !!(r.mid || r.mtxt.trim()); if (ok && !mat) kosongMateri++;
          s.total++; if (ok) s.ok++;
          s.rows.push({ t: `Hari ${i + 1}${n ? ' · narasumber ke-' + (n + 1) : ''} · ${tglPendek(d0)}`, s: nama ? nama + (r.inst ? ' · ' + r.inst : '') : 'Narasumber belum dipilih', st: ok ? 'ok' : 'bad', chips: [['Nama', nama ? 'ok' : 'bad'], ['Materi', mat ? 'ok' : 'warn'], ['TTD', ttd ? 'ok' : 'bad']] });
        });
      });
      if (kosongMateri) s.info.push(`${kosongMateri} baris belum memilih materi (materi kosong di laporan).`);
      if (!s.total) s.kosong = true; else if (s.total > s.ok) s.kurang = `${s.total - s.ok} hari belum lengkap`;
      add(s);
    });
  }
  // 5. Nilai & Kelulusan
  if (ln.nilai || ln.hasil) grp.forEach(g => {
    const ps = urutKelas(k, pesByKl(k, g.kl)), aktif = ps.filter(p => !isBatal(h, p)), s = base('nil' + sfx(g), 'Nilai & Kelulusan', 'nil', g);
    aktif.forEach(p => {
      const ok = nilaiLengkap(h, ln, p), ut = nilaiOf(h, p, 'ut'), up = nilaiOf(h, p, 'up'), kv = kelOf(h, p), ch = [];
      if (ln.nilai) { ch.push(['Teori ' + (ut || '–'), ut ? 'ok' : 'bad']); ch.push(['Praktek ' + (up || '–'), up ? 'ok' : 'warn']); if (semPic(k, ln)) { const sm = nilaiOf(h, p, 'sm'); ch.push(['Seminar ' + (sm || '–'), sm ? 'ok' : 'warn']); } if (ln.evalT) { const et = nilaiOf(h, p, 'et'); ch.push(['Evaluasi ' + (et || '–'), et ? 'ok' : 'bad']); } }
      if (ln.hasil) ch.push([kv === 'lulus' ? 'Lulus' : kv === 'tidak' ? 'Tidak lulus' : 'Belum diisi', kv ? 'ok' : 'bad']);
      s.total++; if (ok) s.ok++; s.rows.push({ t: p.nama, st: ok ? 'ok' : 'bad', chips: ch });
    });
    if (ps.length > aktif.length) s.info.push(`${ps.length - aktif.length} peserta Cancel (otomatis ditulis CANCEL).`);
    if (!ps.length) s.kosong = true; else if (s.total > s.ok) s.kurang = `${s.total - s.ok} peserta belum terisi`;
    add(s);
  });
  // 6. Penandatangan Daftar Nilai
  if (ln.nilai) {
    const s = base('ttn', 'Penandatangan Daftar Nilai', 'ttn', null), jab = x => String(ln[x] || '').replace(/\n/g, ' ') || (x === 's1jab' ? 'Pengawas' : 'Ahli K3');
    const ah = ahliAuto(kid, k); // Pengawas tidak dicetak lagi; Ahli K3 otomatis dari Absensi Narasumber (2026-12-27)
    [['Kota (baris tanggal)', kotaOf(h, k).trim()], ['Nama Ahli K3', (ah && ah.nama) || lapNama(h, k, 's2', 'nama').trim()], ['TTD Ahli K3', ah ? !!ah.ttd : nTtd(h, 2, k)]]
      .forEach(([t, v]) => { s.total++; if (v) s.ok++; s.rows.push({ t, st: v ? 'ok' : 'bad', s: typeof v === 'string' ? v : '' }); });
    if (s.total > s.ok) s.kurang = `${s.total - s.ok} isian belum`;
    add(s);
  }
  // 7. TTD PIC
  { const s = base('pic', 'TTD PIC', 'pic', null), ok = ttdOrgOk(h, k), dari = h.ttdPic ? '' : k.ttdWeb ? 'sudah ada (website)' : xPic(h) ? 'sudah ada (PIC lain)' : '';
    s.total = 1; s.ok = ok ? 1 : 0; s.rows.push({ t: 'Tanda tangan PIC kegiatan', s: dari || (ok ? 'Sudah ditandatangani' : ''), st: ok ? 'ok' : 'bad', thumbs: h.ttdPic ? [{ pv: '', lb: 'TTD', src: h.ttdPic, st: 'own', nopv: true }] : [] });
    if (!ok) s.kurang = 'belum ditandatangani'; add(s); }
  const nOk = secs.filter(s => s.st === 'ok').length, all = nOk === secs.length, avg = secs.reduce((a, s) => a + s.pct, 0) / (secs.length || 1);
  return { secs, nOk, all, pct: all ? 100 : Math.min(99, Math.floor(avg * 100)) };
}
function lapHtml(kid, k) {
  const c = lapCek(kid), op = P.lapOpen || {}, h = hOf(kid), aktif = (k.peserta || []).filter(p => !isBatal(h, p)).length, cx = (k.peserta || []).length - aktif, ln = LAPK(k);
  const chip = ([t, st]) => `<span class="lc ${st}">${esc(t)}${st === 'ok' ? ' ✔' : st === 'bad' ? ' ✖' : ''}</span>`;
  const th = t => t.st === 'own' ? (t.nopv ? `<img class="lth sig" src="${t.src}" alt="${esc(t.lb)}">` : `<img class="lth" src="${t.src}" alt="${esc(t.lb)}" data-act="pv" data-pv="${esc(t.pv)}" title="Ketuk untuk memperbesar">`)
    : t.st === 'none' ? `<span class="lc bad">${esc(t.lb)} ✖</span>` : `<span class="lc ok" ${t.pv ? `data-act="pv" data-pv="${esc(t.pv)}" style="cursor:pointer"` : ''}>${esc(t.lb)}: ${t.st === 'web' ? 'website' : 'PIC lain'} ✔</span>`;
  const body = s => `<div class="lrows">${s.info.map(x => `<div class="hint">${esc(x)}</div>`).join('')}${s.kosong ? '<div class="empty">Belum ada data untuk bagian ini.</div>' : ''}${s.rows.map(r => `<div class="lrow ${r.st}"><div class="lw"><b>${esc(r.t)}</b>${r.s ? `<small>${esc(r.s)}</small>` : ''}</div>${r.chips ? `<div class="lch">${r.chips.map(chip).join('')}</div>` : ''}${r.thumbs && r.thumbs.length ? `<div class="lch">${r.thumbs.map(th).join('')}</div>` : ''}</div>`).join('')}</div>`;
  return `<div class="lapsum ${c.all ? 'ok' : ''}"><div class="pct">${c.pct}%</div><div><b>${c.all ? 'Laporan sudah lengkap ✔' : 'Laporan belum lengkap'}</b><small>${c.nOk} dari ${c.secs.length} bagian lengkap</small></div></div>
    <div class="bar${c.all ? ' full' : ''}" style="grid-template-columns:1fr"><i><b style="width:${c.pct}%"></b></i></div>
    <div class="card2" style="gap:4px"><b>${esc(kNama(k))}</b><small>${esc(rentang(k.tgl))}${k.tempat ? ' · ' + esc(k.tempat) : ''}</small><small>${aktif} peserta aktif${cx ? ` · ${cx} cancel` : ''} · PIC: ${esc((h.ttdPicNama || (ME && ME.nama) || ''))}</small></div>
    ${c.secs.map(s => { const o = !!op[s.id]; return `<div class="lsec ${s.st}"><div class="lhead"><button type="button" class="lt" data-act="lapt" data-s="${esc(s.id)}" aria-expanded="${o}"><span class="lic">${s.st === 'ok' ? '✔' : s.st === 'warn' ? '!' : '✖'}</span><span class="ltx"><b>${esc(s.judul)}</b>${s.grp ? `<em>${esc(s.grp)}</em>` : ''}<small>${s.kosong ? 'Belum ada data' : s.ok + '/' + s.total + ' lengkap'}${s.kurang ? ' · ' + esc(s.kurang) : ''}</small></span><span class="chv">${o ? '▾' : '▸'}</span></button><button type="button" class="btn sm${s.st === 'ok' ? '' : ' pri'}" data-act="lapgo" data-to="${s.to}"${s.kl != null ? ` data-kl="${esc(s.kl)}"` : ''}>${s.st === 'ok' ? 'Buka' : 'Lengkapi'}</button></div>${o ? body(s) : ''}</div>`; }).join('')}
    ${ln.selfie ? '<p class="hint">Absen selfie peserta dikumpulkan lewat link selfie dan dicek di website (tab Laporan), jadi tidak masuk hitungan di sini.</p>' : ''}
    <p class="hint">Persen = rata-rata kelengkapan semua bagian. Ketuk satu bagian untuk melihat rinciannya (baris merah = masih kurang), lalu ketuk <b>Lengkapi</b> untuk langsung mengisinya. Isian yang sudah diisi di website atau akun PIC lain ikut dihitung.</p>`;
}

/* ---------- Pratinjau Word: tampilan seperti berkas Word laporan (kop surat, tabel, tanda tangan) ---------- */
/* ---------- Pratinjau Word = KODE LAPORAN WEBSITE ----------
   js/wrd.js dibuat otomatis dari daftar-hadir/index.html (pic/tools/build-wrd.js): halaman, urutan, pembagian halaman, tabel & gaya sama persis dengan pratinjau di website.
   Di sini hanya menyusun "kegiatan" (data dari admin + isian PIC + gambar akun PIC lain) dan menampilkannya. Gambar yang hanya ada di website ditandai ✔. */
const svgU = s => 'data:image/svg+xml;utf8,' + encodeURIComponent(s);
const FLAG = {
  sig: svgU('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 36"><text x="30" y="27" text-anchor="middle" font-family="Arial" font-size="26" fill="#2e7d5b">✔</text></svg>'),
  foto: svgU('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"><rect width="300" height="200" fill="#eef5f1"/><text x="150" y="95" text-anchor="middle" font-family="Arial" font-size="30" fill="#2e7d5b">✔ Foto sudah ada</text><text x="150" y="130" text-anchor="middle" font-family="Arial" font-size="20" fill="#5b7f6d">(website / PIC lain)</text></svg>')
};
const NLP = {}; // hash terakhir yang diterbitkan PIC untuk halaman narasumber
async function nilaiPubPic(kid) { // halaman /nilai/ membaca dh_nilai/{kid}: terbitkan dari data kegiatan bila belum (website hanya menerbitkannya saat kegiatan diubah / kotak link dibuka)
  const k = KEGS[kid]; if (!k || !LAPK(k).nilai || !fbOk() || !window.PicFB.nilaiPub || !online()) return;
  const h = hOf(kid), node = { nama: k.nama || '', tgl: k.tgl || [], tempat: k.tempat || '', sem: semPic(k, LAPK(k)), kelas: kelasArr(k).filter(Boolean), peserta: (k.peserta || []).filter(p => (p.nama || '').trim() && !isBatal(h, p)).map(p => ({ id: p.id, nama: p.nama.trim(), instansi: p.instansi || '', kelas: p.kelas || '' })) }, sig = fnv(JSON.stringify(node));
  if (NLP[kid] === sig) return; try { await window.PicFB.nilaiPub(kid, node); NLP[kid] = sig; } catch (e) { toast('Link nilai belum bisa disiapkan. Pastikan aturan Firebase "dh_nilai" sudah dipasang.'); }
}
const NLS = {}; let nlBusy = false; // NLS[kid] = penanda dh_nilai_st terakhir yang sudah dibaca
async function nilaiPull(kid, force) { // nilai dari link narasumber -> h.nilai (yang lebih baru menang; waktu PIC = h.nlT)
  const k = KEGS[kid]; if (nlBusy || !k || !LAPK(k).nilai || !fbOk() || !window.PicFB.nilaiIn || !online()) return 0; nlBusy = true;
  try {
    const st = await window.PicFB.nilaiSt(kid); if (!st || (!force && NLS[kid] === st)) return 0;
    const inn = await window.PicFB.nilaiIn(kid), h = hOf(kid), ids = new Set((k.peserta || []).map(p => p.id)); let n = 0;
    Object.entries(inn).forEach(([key, x]) => { const [pid, f] = String(key).split('~'); if (!x || typeof x !== 'object' || (f !== 'up' && f !== 'sm') || !ids.has(pid)) return; const t = +x.t || 0, cur = (h.nlT[pid] && h.nlT[pid][f]) || 0; if (t <= cur) return; (h.nilai[pid] = h.nilai[pid] || {})[f] = String(x.v == null ? '' : x.v); (h.nlT[pid] = h.nlT[pid] || {})[f] = t; n++; });
    NLS[kid] = st; if (n) { touch(kid); renderSoft(); }
    return n;
  } catch (e) { return 0; } finally { nlBusy = false; }
}
const SFD = {}, SFP = {}, SFS = {}, SFT = {}; let sfBusy = false; // selfie peserta untuk pratinjau: SFD[kid][pid~tgl~p|s] = gambar; SFS = penanda di server; SFT = penanda waktu gambar yang sudah dibaca
async function sfLoad(kid) { // selfie dibaca dari server hanya saat tab "Absen Selfie" / layar "Hasil Selfie" dibuka
  if (sfBusy || !fbOk() || !window.PicFB.selfieSt || !online()) return false; sfBusy = true; const D = SFD[kid] = SFD[kid] || {}, T = SFT[kid] = SFT[kid] || {};
  try {
    const st = await window.PicFB.selfieSt(kid); SFS[kid] = st;
    Object.keys(D).forEach(x => { if (!(x in st)) { delete D[x]; delete T[x]; } }); // sudah dihapus (di website / akun PIC lain)
    const need = Object.keys(st).filter(x => !D[x] || T[x] !== st[x]); let nx = 0, n = 0; SFP[kid] = { n: 0, t: need.length };
    await Promise.all(Array.from({ length: Math.min(3, need.length) }, async () => { while (nx < need.length) { const key = need[nx++]; try { const u = await window.PicFB.selfieOne(kid, key); if (typeof u === 'string' && u) { D[key] = u; T[key] = st[key]; } } catch (e) { } SFP[kid].n = ++n; if (n % 4 === 0) renderSoft(); } }));
    SFP[kid] = null; renderSoft(); return true;
  } catch (e) { SFP[kid] = null; return false; }
  finally { sfBusy = false; }
}
const SFSES = { p: 'Pagi', s: 'Siang' };
async function sfDelete(kid, key) { // PIC menghapus satu selfie peserta (server: foto + penanda), supaya peserta bisa selfie ulang lewat link
  const k = KEGS[kid], [pid, d, ses] = key.split('~'), p = k && k.peserta.find(x => x.id === pid);
  if (!online() || !fbOk() || !window.PicFB.selfieDel) { toast('Butuh internet untuk menghapus selfie.'); return false; }
  if (!confirm(`Hapus selfie ${p ? p.nama : 'peserta'} (${SFSES[ses] || ses}, ${tglPendek(d)})?\n\nFoto dihapus dari server dan website, lalu peserta bisa selfie ulang lewat link yang sama.`)) return false;
  try { await window.PicFB.selfieDel(kid, key); }
  catch (e) { toast('Gagal menghapus selfie. Periksa sinyal lalu coba lagi.'); return false; }
  if (SFD[kid]) delete SFD[kid][key]; if (SFT[kid]) delete SFT[kid][key]; if (SFS[kid]) delete SFS[kid][key];
  toast('Selfie dihapus. Minta peserta selfie ulang lewat link.'); return true;
}
function sfmHtml(kid, k) { // layar "Hasil Selfie Peserta": pratinjau + hapus (hanya akun PIC)
  const h = hOf(kid), days = k.tgl || [], di = Math.min(Math.max(+P.sd || 0, 0), Math.max(0, days.length - 1)), d = days[di] || '', st = SFS[kid], D = SFD[kid] || {}, sp = SFP[kid];
  const ps = (k.peserta || []).filter(p => !isBatal(h, p));
  const has = (p, ses) => st ? (`${p.id}~${d}~${ses}` in st) : false;
  const nP = ps.filter(p => has(p, 'p')).length, nS = ps.filter(p => has(p, 's')).length;
  const tabs = days.length > 1 ? `<div class="row" style="flex-wrap:wrap">${days.map((x, i) => `<button type="button" class="btn sm${i === di ? ' pri' : ''}" data-act="sfday" data-i="${i}">Day ${i + 1} · ${esc(tglPendek(x))}</button>`).join('')}</div>` : '';
  const slot = (p, ses) => {
    const key = `${p.id}~${d}~${ses}`, lb = SFSES[ses];
    if (!st) return `<div class="sfs"><small>${lb}</small><span class="lc">…</span></div>`;
    if (!(key in st)) return `<div class="sfs"><small>${lb}</small><span class="lc bad">Belum ✖</span></div>`;
    const u = D[key];
    return `<div class="sfs"><small>${lb}</small>${u ? `<img class="lth" src="${u}" alt="Selfie ${esc(p.nama)} ${lb}" data-act="pv" data-pv="s|${esc(key)}" title="Ketuk untuk memperbesar">` : `<span class="lc">${sp ? 'Memuat…' : 'Belum termuat'}</span>`}<button type="button" class="btn sm bad" data-act="sfdel" data-key="${esc(key)}">Hapus</button></div>`;
  };
  return `<div class="screen"><div class="hint">Cek hasil selfie peserta. Bila ada yang salah foto (wajah tidak jelas, bukan peserta, dll.), ketuk <b>Hapus</b>, lalu minta peserta selfie ulang lewat link yang sama. Hanya akun PIC yang bisa menghapus.</div>
    ${tabs}
    <div class="row"><span class="lc ok">Pagi: ${st ? `${nP}/${ps.length}` : '…'}</span><span class="lc ok">Siang: ${st ? `${nS}/${ps.length}` : '…'}</span><button type="button" class="btn sm" data-act="sfreload">${sp ? `Memuat ${sp.n}/${sp.t}…` : 'Muat ulang'}</button></div>
    ${!st && !sp ? '<div class="empty">Memuat daftar selfie dari server… (butuh internet)</div>' : ''}
    <div class="lrows">${ps.map(p => `<div class="lrow"><div class="lw"><b>${esc(p.nama)}</b>${p.instansi ? `<small>${esc(p.instansi)}</small>` : ''}</div><div class="lch sfsl">${slot(p, 'p')}${slot(p, 's')}</div></div>`).join('') || '<div class="empty">Belum ada peserta.</div>'}</div>
    <button type="button" class="btn pri" data-act="go" data-to="sfl">Bagikan link selfie ke peserta</button></div>`;
}
function wrdEv(kid, k) { // susun "kegiatan" seperti di website dari data admin + isian PIC (HP ini & akun lain) + gambar
  const h = hOf(kid), ov = ovOf(h), ln = LAPK(k), days = (k.tgl || []).slice(), arr = v => Array.isArray(v) ? v : Object.values(v || {});
  const b3 = !!k.b3 || k.jenis === 'b3', jenis = k.jenis || (b3 ? 'b3' : (k.papa ? 'angkat' : '')), kls = kelasArr(k).filter(Boolean), sfd = SFD[kid] || {};
  const n1 = h.n1 || xmGet(kid, 'n1') || wmGet(kid, 'n1') || (ln.s1ttd ? FLAG.sig : ''), n2 = h.n2 || xmGet(kid, 'n2') || wmGet(kid, 'n2') || (ln.s2ttd ? FLAG.sig : '');
  const a = { kegiatan: k.kegiatan || k.nama || '', jenis, papa: !!k.papa, kelas: kls, hari: days, tanggal: days[0] || '', tanggal2: days[days.length - 1] || '', jamMulai: k.jamMulai || '', jamSelesai: k.jamSelesai || '', zona: k.zona || 'WIB', tempat: k.tempat || '', kota: k.kota || '',
    tglTtd: k.tglTtd || '', jabatanTtd: k.jabTtd || '', namaTtd: k.namaTtd || h.ttdPicNama || (ov && ov.ttdNama) || '', ttd: h.ttdPic || xmGet(kid, 'pic') || wmGet(kid, 'pic') || (k.ttdWeb ? FLAG.sig : ''), barisKosong: k.bk || 0, damkar: !!k.damkar };
  const peserta = (k.peserta || []).filter(p => (p.nama || '').trim()).map(p => {
    const ttd = {}; days.forEach(d => { const u = (h.hadir[p.id] && h.hadir[p.id][d]) || xmGet(kid, `s_${p.id}_${d}`) || wmGet(kid, `s_${p.id}_${d}`); if (u) ttd[d] = u; else if (webT(p, d) || xT(h, p.id, d)) ttd[d] = FLAG.sig; });
    const fo = key => (h[key] && h[key][p.id]) || xmGet(kid, fMk(key) + p.id) || wmGet(kid, fMk(key) + p.id) || ((webF(p, key) || xF(h, p.id, key)) ? FLAG.foto : '');
    const sf = {}; days.forEach(d => ['p', 's'].forEach(s => { const u = sfd[`${p.id}~${d}~${s}`]; if (u) (sf[d] = sf[d] || {})[s] = u; }));
    return { id: p.id, nama: p.nama, instansi: p.instansi || '', kelas: p.kelas || '', batal: isBatal(h, p), remedial: isRem(h, p), ut: nilaiOf(h, p, 'ut'), up: nilaiOf(h, p, 'up'), sm: nilaiOf(h, p, 'sm'), et: nilaiOf(h, p, 'et'), hasil: kelOf(h, p), foto: fo('foto'), foto2: fo('foto2'), foto3: fo('foto3'), foto4: fo('foto4'), foto5: fo('foto5'), foto6: fo('foto6'), ttd, sf };
  });
  const hari = {}, px = xmPlan(kid);
  days.forEach(d => {
    const own = (h.hfoto[d] || []).map(f => f.u), oth = px.filter(x => x.key.startsWith('d_' + d + '_')).sort((p, q) => p.key < q.key ? -1 : 1).map(x => xmGet(kid, x.key) || FLAG.foto), fotos = own.concat(oth, wmDay(kid, d).map(x => wmGet(kid, x))), tot = Math.max(+((ln.hn || {})[d]) || 0, fotos.length);
    while (fotos.length < tot) fotos.push(FLAG.foto);
    hari[d] = { materi: materiOf(h, k, d), fotos };
  });
  const row = (key) => { const r = nrOf(h, k, key, true), adm = nrAdmin(k, key); return { ...r, ttd: (h.nrs && h.nrs[key]) || xmGet(kid, 'nr_' + key) || wmGet(kid, 'nr_' + key) || (adm.ttd ? FLAG.sig : '') }; };
  const keysOf = (pfx, adm) => { const s = new Set(adm.map(x => pfx + x)); [h.nr, h.nrs, ov && ov.nr].forEach(o => Object.keys(o || {}).forEach(x => { if (pfx ? x.startsWith(pfx) : !x.includes('~')) s.add(x); })); return [...s]; };
  const nr = {}, nrk = {}, nrOff = {}, nrOffK = {};
  if (b3) {
    kls.forEach(l => { const kk = kelasKey(l), pf = kk + '~', o = {}; keysOf(pf, Object.keys((ln.nrk || {})[kk] || {})).forEach(key => { o[key.slice(pf.length)] = row(key); }); nrk[kk] = o; });
    Object.keys(ln.nrOff || {}).forEach(key => { const m = NRK_RE.exec(key); if (ln.nrOff[key] && m[1]) (nrOffK[m[1]] = nrOffK[m[1]] || {})[m[2]] = 1; });
  } else { keysOf('', Object.keys(ln.nr || {})).forEach(key => { nr[key] = row(key); }); Object.keys(ln.nrOff || {}).forEach(key => { if (ln.nrOff[key]) nrOff[key] = 1; }); }
  const lap = { nilai: !!ln.nilai, evalT: !!ln.evalT, sem: semPic(k, ln), hasil: !!ln.hasil, harian: !!ln.harian, nara: !!ln.nara, selfie: !!ln.selfie, rundown: ln.rundown == null ? null : !!ln.rundown, batch: ln.batch || '', nKota: kotaOf(h, k), nTgl: ln.nTgl || '',
    s1: { jab: ln.s1jab || '', nama: lapNama(h, k, 's1', 'nama'), nip: lapNama(h, k, 's1', 'nip'), ttd: n1 }, s2: { jab: ln.s2jab || '', nama: lapNama(h, k, 's2', 'nama'), nip: '', ttd: n2 }, hari, nr, nrk, nrOff, nrOffK };
  const hk = {}; Object.entries(k.hk || {}).forEach(([kk, v]) => { hk[kk] = arr(v); });
  return { id: kid, created: k.dibuat || 0, acara: a, peserta, lap, hkMap: hk };
}
const WRD_DOCS = [['rd', 'Rundown'], ['dh', 'Daftar Hadir'], ['sf', 'Absen Selfie'], ['nl', 'Daftar Nilai'], ['nr', 'Absensi Narasumber'], ['dy', 'Dokumentasi Harian'], ['dk', 'Dokumentasi Peserta'], ['ln', 'Lulus / Tidak Lulus']]; // urutan halaman = urutan pratinjau/Word di website
const WRC = {}; let wrdPages = '';
function wrdBuild(kid, k) { // semua halaman (per kelompok alat/program) -> {groups:[{label, secs:{rd:[html],..}}]}; disimpan selama datanya tidak berubah
  const h = hOf(kid), sig = [OHV, h.rev || 0, h.upd || 0, fnv(JSON.stringify(k)), Object.keys(XM[kid] || {}).length, Object.keys(SFD[kid] || {}).length, Object.values(SFT[kid] || {}).reduce((a, b) => a + (+b || 0), 0), DEV].join('|');
  if (WRC[kid] && WRC[kid].sig === sig) return WRC[kid];
  const ev = wrdEv(kid, k), groups = [];
  Wrd.kelasGroups(ev).forEach(g => {
    const r = Wrd.renderSet(g.ev), secs = {};
    (r.html.match(/<section class="page [\s\S]*?<\/section>/g) || []).forEach(sec => { const m = /^<section class="page ([^"]*)"/.exec(sec), c = m && /pg-(rd|dh|sf|nl|ln|dy|nr|dk)\b/.exec(m[1]); if (c) (secs[c[1]] = secs[c[1]] || []).push(sec); });
    groups.push({ label: g.kelas || (g.ev.kelasNama ? g.ev.kelasNama : 'Tanpa kelas'), secs });
  });
  return (WRC[kid] = { sig, groups });
}
function wrdFit() { const w = $('.wwrap'); if (!w) return; const z = P.wz === 'full' ? 1 : Math.max(.3, Math.min(1, (w.clientWidth - 20) / 794)); w.style.setProperty('--wz', z.toFixed(3)); }
window.addEventListener('resize', () => { if (P.screen === 'wrd') wrdFit(); });
function wrdHtml(kid, k) {
  if (!window.Wrd) return '<div class="empty">Modul pratinjau belum termuat. Muat ulang aplikasi.</div>';
  let B; try { B = wrdBuild(kid, k); } catch (e) { return `<div class="empty">Pratinjau gagal dibuat: ${esc(String(e && e.message || e))}</div>`; }
  const docs = WRD_DOCS.filter(d => B.groups.some(g => (g.secs[d[0]] || []).length)), cur = docs.find(d => d[0] === P.wd) || docs[0] || WRD_DOCS[1];
  const multi = B.groups.length > 1, gi = Math.min(P.wk == null ? -1 : P.wk, B.groups.length - 1), use = gi >= 0 && multi ? [B.groups[gi]] : B.groups;
  wrdPages = use.map(g => (g.secs[cur[0]] || []).join('')).join('') || '<div style="padding:40px;text-align:center;color:#666">(Belum ada halaman)</div>';
  const nPg = (wrdPages.match(/<section class="page /g) || []).length, sfp = SFP[kid];
  return `<div class="chips" role="tablist">${docs.map(d => `<button type="button" role="tab" data-act="wtab" data-d="${d[0]}" aria-selected="${d[0] === cur[0]}">${esc(d[1])}</button>`).join('')}</div>
    ${multi ? `<div class="chips" role="tablist" aria-label="Alat / program"><button type="button" role="tab" data-act="wgrp" data-i="-1" aria-selected="${gi < 0}">Semua</button>${B.groups.map((x, i) => `<button type="button" role="tab" data-act="wgrp" data-i="${i}" aria-selected="${i === gi}">${esc(x.label)}</button>`).join('')}</div>` : ''}
    <div class="row" style="align-items:center;flex-wrap:wrap"><button type="button" class="btn sm" data-act="wz">${P.wz === 'full' ? '🔍 Pas layar' : '🔍 Ukuran asli (geser)'}</button><span class="hint" style="flex:1 1 180px">${nPg} halaman · tampilan sama dengan pratinjau website. Tanda ✔ = sudah ada di website / akun PIC lain.${sfp ? ` Memuat selfie ${sfp.n}/${sfp.t}…` : ''}</span></div>
    <div class="wwrap"><div id="wrdhost"></div></div>
    <p class="hint">Isi & susunan halaman memakai kode yang sama dengan website Daftar Hadir (pembagian halaman bisa sedikit berbeda di berkas Word asli). Berkas Word dibuat dari website.</p>`;
}
/* ---- Download laporan PDF: seluruh laporan jadi SATU berkas PDF (halaman A4 sama dengan Pratinjau Word) — aktif hanya bila laporan lengkap & kegiatan ditandai Selesai ---- */
let DLB = '';
const tunggu = ms => new Promise(r => setTimeout(r, ms));
function simpanBerkas(blob, nama) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
let KOPDU = null;
async function kopDataUrl() { // kop surat (berkas lokal) -> data URL supaya ikut tergambar di halaman PDF
  if (KOPDU) return KOPDU; const f = async u => { try { const r = await fetch(u), b = await r.blob(); return await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => res(''); fr.readAsDataURL(b); }); } catch (e) { return ''; } };
  return (KOPDU = { head: await f('img/kop-head.png'), foot: await f('img/kop-foot.png') });
}
const A4W = 794, A4H = 1123, PDFS = 2; // piksel CSS per halaman A4 (96 dpi) & skala gambar
async function halamanJpeg(secHtml, kop) { // satu halaman A4 (HTML) -> JPEG, lewat SVG foreignObject
  const box = document.createElement('div'); box.innerHTML = secHtml.split('img/kop-head.png').join(kop.head).split('img/kop-foot.png').join(kop.foot);
  const xml = new XMLSerializer().serializeToString(box).replace(/^<div[^>]*>/, '').replace(/<\/div>$/, '');
  const css = Wrd.CSS.replace(/:host\{[^}]*\}/g, '').replace(/box-shadow:[^;}]*;?/g, '').replace(/margin:0 auto 16px/g, 'margin:0');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${A4W}" height="${A4H}"><foreignObject x="0" y="0" width="${A4W}" height="${A4H}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${A4W}px;height:${A4H}px;overflow:hidden;background:#fff;--accent:#f58220;--accent-d:#c9661a;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;font-size:14px;color:#1d1d1f"><style>${css}</style>${xml}</div></foreignObject></svg>`;
  const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('halaman tidak bisa digambar')); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  const cv = document.createElement('canvas'); cv.width = A4W * PDFS; cv.height = A4H * PDFS; const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.85)); if (!blob) throw new Error('gambar halaman gagal dibuat');
  return new Uint8Array(await blob.arrayBuffer());
}
function susunPdf(jpgs) { // PDF sederhana: satu gambar JPEG penuh per halaman A4 (595 x 842 pt)
  const enc = new TextEncoder(), parts = [], off = []; let len = 0; const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const n = jpgs.length; put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  off[1] = len; put('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  off[2] = len; put(`2 0 obj\n<< /Type /Pages /Count ${n} /Kids [${jpgs.map((_, i) => (3 + i * 3) + ' 0 R').join(' ')}] >>\nendobj\n`);
  jpgs.forEach((jp, i) => {
    const pg = 3 + i * 3, im = pg + 1, ct = pg + 2, cs = 'q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
    off[pg] = len; put(`${pg} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>\nendobj\n`);
    off[im] = len; put(`${im} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${A4W * PDFS} /Height ${A4H * PDFS} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jp.length} >>\nstream\n`); put(jp); put('\nendstream\nendobj\n');
    off[ct] = len; put(`${ct} 0 obj\n<< /Length ${cs.length} >>\nstream\n${cs}\nendstream\nendobj\n`);
  });
  const xr = len, tot = 3 + n * 3; put(`xref\n0 ${tot}\n0000000000 65535 f \n`); for (let i = 1; i < tot; i++) put(String(off[i]).padStart(10, '0') + ' 00000 n \n');
  put(`trailer\n<< /Size ${tot} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
async function unduhLaporan(kid, mode) {
  const k = KEGS[kid], h = k && hOf(kid); if (!k || DLB) return;
  if (!window.Wrd) { toast('Modul laporan belum termuat. Muat ulang aplikasi lalu coba lagi.'); return; }
  if (mode === 'nilai' ? !LAPK(k).nilai : !(selesaiEff(kid) && lapSemua(kid))) { toast(mode === 'nilai' ? 'Kegiatan ini tidak memakai Daftar Nilai.' : 'Download aktif setelah laporan lengkap dan kegiatan ditandai Selesai.'); return; }
  DLB = mode; render();
  try {
    toast('Menyiapkan gambar…');
    const ln = LAPK(k), kurang = () => { const e0 = wrdEv(kid, k), js = JSON.stringify(mode === 'nilai' ? [e0.lap.s1.ttd, e0.lap.s2.ttd] : e0); return (js.split(FLAG.foto).length - 1) + (js.split(FLAG.sig).length - 1); };
    for (let i = 0; i < 3 && kurang() > 0; i++) { // gambar dari website / akun PIC lain harus sudah benar-benar termuat (bukan tanda centang)
      xmKick(); for (let t = 0; t < 120 && (xmBusy || wmBusy); t++) await tunggu(500);
      if (kurang() > 0) { xmSig[kid] = ''; wmSig[kid] = ''; await xmLoad(kid).catch(() => { }); await wmLoad(kid).catch(() => { }); }
    }
    if (ln.selfie && mode !== 'nilai') { await sfLoad(kid).catch(() => { }); }
    const n0 = kurang(); if (n0 > 0) { toast(`${n0} gambar masih belum termuat dari server (butuh internet). Sambungkan internet lalu coba lagi.`); return; }
    const B = wrdBuild(kid, k), kop = await kopDataUrl(), urut = mode === 'nilai' ? ['nl'] : WRD_DOCS.map(d => d[0]), pages = [];
    B.groups.forEach(g => urut.forEach(d => (g.secs[d] || []).forEach(sec => pages.push(sec))));
    if (!pages.length) { toast(mode === 'nilai' ? 'Kegiatan ini tidak memakai Daftar Nilai.' : 'Belum ada halaman laporan untuk dibuat.'); return; }
    const jpgs = [];
    for (let i = 0; i < pages.length; i++) { toast(`Menyusun PDF… halaman ${i + 1}/${pages.length}`); await tunggu(20); jpgs.push(await halamanJpeg(pages[i], kop)); }
    const dasar = String(k.kegiatan || k.nama || 'Kegiatan').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90), nm = (mode === 'nilai' ? 'Daftar Nilai - ' : 'Laporan - ') + dasar + '.pdf';
    simpanBerkas(susunPdf(jpgs), nm); toast(`PDF siap diunduh (${pages.length} halaman): ${nm}`);
  } catch (e) { toast('Gagal menyusun PDF: ' + String(e && e.message || e)); }
  finally { DLB = ''; render(); }
}
function wrdMount() { // halaman A4 ditampilkan di dalam shadow DOM supaya gayanya tidak bercampur dengan aplikasi
  const host = $('#wrdhost'); if (!host || !window.Wrd) return;
  const root = host.shadowRoot || host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${Wrd.CSS}:host{display:block}.wb{width:210mm}</style><div class="wb">${wrdPages}</div>`;
}

let lastRK = '';
function scrollSnap(app) { // posisi gulir layar + kotak gulir di dalamnya (pratinjau Word, deret tab)
  const sc = $('.screen', app), w = $('.wwrap', app);
  return { t: sc ? sc.scrollTop : 0, w: w ? [w.scrollTop, w.scrollLeft] : null, c: $$('.chips', app).map(x => x.scrollLeft) };
}
function scrollBack(app, sn) {
  UTSELF = Date.now() + 250; // gulir yang kita atur sendiri ini bukan gulir pengguna
  const sc = $('.screen', app), w = $('.wwrap', app); if (sc) sc.scrollTop = sn.t;
  if (w && sn.w) { w.scrollTop = sn.w[0]; w.scrollLeft = sn.w[1]; }
  $$('.chips', app).forEach((x, i) => { if (sn.c[i]) x.scrollLeft = sn.c[i]; });
}
function render() {
  const app = $('#app'); if (!app) return;
  if (!ME) P.screen = 'login';
  const kid = P.kid, k = kid && KEGS[kid];
  if (['keg', 'alat', 'abs', 'pic', 'dok', 'nil', 'ttn', 'dhr', 'nar', 'sfl', 'sfm', 'nlk', 'lap', 'wrd'].includes(P.screen) && !k) P.screen = 'home';
  if (k && P.screen === 'alat' && !papaOf(k)) P.screen = 'keg';
  if (k && papaOf(k) && P.kl == null && ['abs', 'dok', 'nil'].includes(P.screen)) P.screen = 'keg'; // layar per alat butuh alat terpilih (narasumber = satu untuk semua alat, boleh dibuka dari daftar alat)
  let h = '';
  if (P.screen === 'login') {
    h = `<div class="screen login"><div style="display:flex;flex-direction:column;align-items:flex-start;gap:4px"><img class="logo" src="${LOGO}" alt="LPMI"><h2 style="font-size:26px">Portal PIC</h2><div class="hint">PT Lintas Pengembangan Manajemen Indonesia</div></div>
      <form id="fLogin" style="display:flex;flex-direction:column;gap:14px" autocomplete="off">
      <div class="hint">Akun dibuat oleh admin utama. Masuk sekali saat ada sinyal; setelah itu aplikasi bisa dipakai tanpa sinyal.</div>
      <div class="field"><label for="lUser">Email atau username</label><input id="lUser" autocapitalize="none" autocomplete="username" spellcheck="false" inputmode="email"></div>
      <div class="field"><label for="lPw">Kata sandi</label><input id="lPw" type="password" autocomplete="current-password"></div>
      ${P.err ? `<div class="err" role="alert">${esc(P.err)}</div>` : ''}
      <button class="btn pri" type="submit" style="min-height:48px" id="bLogin">Masuk</button></form>
      ${online() ? '' : '<div class="pill warn">Tidak ada sinyal</div>'}</div>`;
  } else if (P.screen === 'home') {
    const hari = todayIso(), qq = (P.hq || '').trim().toLowerCase();
    const akhir = x => (x.tgl && x.tgl[x.tgl.length - 1]) || '', awal = x => (x.tgl && x.tgl[0]) || '';
    const semua = Object.values(KEGS).filter(k => pjkMilik(k) && picTampil(k)), selesaiNya = x => selesaiEff(x.id), all = P.showDone ? semua.filter(selesaiNya) : semua.filter(x => !selesaiNya(x)), nSelesai = semua.filter(selesaiNya).length;
    // yang sedang/akan berlangsung di atas (terdekat dulu), lalu yang sudah lewat (terbaru dulu)
    const list = all.filter(x => !qq || String(x.nama).toLowerCase().includes(qq) || namaTampil(x).toLowerCase().includes(qq) || String(x.tempat || '').toLowerCase().includes(qq))
      .sort((a, b) => awal(b).localeCompare(awal(a)) || String(a.nama || '').localeCompare(String(b.nama || ''))); // urut menurut tanggal mulai kegiatan (terbaru di atas)
    h = appbar('Portal PIC', ME.nama + (ME.pjk3 === 'jabar' ? ' · PJK3 LPMI Jawa Barat' : ''), false) + `<div class="screen">${hasilDenied ? `<div class="card2" style="border-color:var(--warn)"><b>⚠ Data akun PIC lain belum bisa dibaca</b><div class="hint">Aturan Firebase belum mengizinkan akun PIC membaca hasil akun PIC lain, jadi tanda "sudah TTD oleh PIC lain" belum muncul. Minta admin memperbarui aturan <b>dh_hasil</b> (lihat pic/README.md). Data Anda sendiri tetap tersimpan dan terkirim.</div></div>` : ''}<div class="hello"><h2>Daftar kegiatan</h2><p class="hint" style="margin:4px 0 0">${qq ? `${list.length} dari ${all.length} kegiatan` : `${all.length} kegiatan ${P.showDone ? 'yang sudah selesai' : 'dari admin utama'}`}.</p></div>
      ${all.length > 4 ? `<div class="field"><input id="homeQ" type="search" placeholder="Cari nama kegiatan atau tempat" aria-label="Cari kegiatan" value="${esc(P.hq || '')}"></div>` : ''}
      ${list.length ? list.map(x => { const s = stat(x.id), st = statusKeg(x.id); return `<button type="button" class="kcard" data-act="open" data-id="${esc(x.id)}"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><h3>${esc(namaTampil(x))}${x.sfx ? ` <span style="display:inline-block;font-size:12px;font-weight:800;color:#1d4ed8;background:#dbeafe;border-radius:6px;padding:0 7px;vertical-align:2px" title="Ada kegiatan lain dengan nama & tanggal yang sama">${esc(x.sfx)}</span>` : ''}</h3><span class="pill ${st[1]}"${String(x.namaTtd || '').trim() ? ' style="white-space:normal;text-align:right;max-width:52%;border-radius:14px;line-height:1.3"' : ''}>${st[0]}${String(x.namaTtd || '').trim() ? ' · ' + esc(String(x.namaTtd).trim()) : ''}</span></div>
        <div class="meta"><span>${esc(rentang(x.tgl))}</span><span>${esc(x.tempat || '')}</span><span>${(x.peserta || []).length} peserta</span></div>
        <div class="bars">${bar('TTD peserta', s.ttd, s.ttdTotal)}${bar('Foto', s.foto, s.aktif)}${bar('TTD PIC', s.ttdPic ? 1 : 0, 1)}</div></button>${P.showDone ? `<button class="btn" type="button" data-act="bukalagi" data-id="${esc(x.id)}" style="margin-top:-6px">Buka lagi di daftar</button>` : ''}`; }).join('')
        : `<div class="empty">${qq ? 'Tidak ada kegiatan yang cocok.' : 'Belum ada kegiatan untuk Anda. Kegiatan muncul di sini bila nama PIC di Input Kegiatan sama dengan nama akun Anda (${esc(ME.nama)}).'}</div>`}
      ${pullErr && !online() ? '' : (pullErr ? `<div class="err">${esc(pullErr)}</div>` : '')}
      ${nSelesai || P.showDone ? `<button class="btn" type="button" data-act="showdone">${P.showDone ? '← Kembali ke kegiatan berjalan' : `Kegiatan selesai (${nSelesai})`}</button>` : ''}
      <button class="btn" type="button" data-act="refresh">Perbarui daftar kegiatan</button>
      <button class="btn" type="button" data-act="upd">Periksa pembaruan aplikasi</button>
      <button class="btn" type="button" data-act="pw">Ganti kata sandi</button>
      <button class="btn" type="button" data-act="logout">Keluar</button></div><p class="hint" style="text-align:center">Versi aplikasi ${APP_VER}</p>`;
  } else if (P.screen === 'keg' || P.screen === 'alat') {
    const papa = papaOf(k), alat = P.screen === 'alat', kl = alat ? P.kl : undefined, s = stat(kid, kl), hh = hOf(kid), ln = LAPK(k);
    const tAbs = `<button type="button" class="tile" data-act="go" data-to="abs"><span class="ic">${I.list}</span><span><b>Absensi TTD Peserta</b><small>${s.ttd}/${s.ttdTotal} tanda tangan${s.batal ? ` · ${s.batal} cancel` : ''}</small></span>${I.chev}</button>`;
    const tPic = `<button type="button" class="tile" data-act="go" data-to="pic"><span class="ic">${I.pen}</span><span><b>TTD PIC</b><small>${s.ttdPic ? (hOf(kid).ttdPic ? 'Sudah ditandatangani' : 'Sudah ditandatangani (di website)') : 'Belum ditandatangani'}</small></span>${I.chev}</button>`;
    const tDok = `<button type="button" class="tile" data-act="go" data-to="dok"><span class="ic">${I.cam}</span><span><b>Dokumentasi Peserta</b><small>${s.foto}/${s.aktif} foto diambil</small></span>${I.chev}</button>`;
    const tNil = ln.nilai || ln.hasil ? (() => { const ps = pesByKl(k, kl).filter(p => !isBatal(hh, p)), isi = ps.filter(p => nilaiLengkap(hh, ln, p)).length;
      return `<button type="button" class="tile" data-act="go" data-to="nil"><span class="ic">${I.list}</span><span><b>Nilai &amp; Kelulusan</b><small>${isi}/${ps.length} peserta terisi</small></span>${I.chev}</button>`; })() : '';
    const tNlk = ln.nilai && !alat ? `<button type="button" class="tile" data-act="go" data-to="nlk"><span class="ic">${I.pen}</span><span><b>Link Nilai Narasumber</b><small>Narasumber mengisi Nilai Praktek${semPic(k, ln) ? ' &amp; Seminar' : ''} lewat link</small></span>${I.chev}</button>` : '';
    const tTtn = ln.nilai ? `<button type="button" class="tile" data-act="go" data-to="ttn"><span class="ic">${I.pen}</span><span><b>Penandatangan Daftar Nilai</b><small>Pengawas ${nTtd(hh, 1, k) ? '✔ sudah TTD' : '– belum TTD'} · Ahli K3 ${nTtd(hh, 2, k) ? '✔ sudah TTD' : '– belum TTD'}</small></span>${I.chev}</button>` : '';
    const tNar = (ln.nara && (!k.b3 || alat)) ? (() => { const ds = (k.b3 ? absDays(k) : (k.tgl || [])).filter(d => !nrOffOf(k, nrPfx(k) + d)), pf = nrPfx(k), n = ds.filter(d => { const r = nrOf(hh, k, pf + d); return r.nama && nrTtd(hh, pf + d, k); }).length; return `<button type="button" class="tile" data-act="go" data-to="nar"><span class="ic">${I.pen}</span><span><b>Absensi Narasumber</b><small>${n}/${ds.length} hari lengkap (nama &amp; TTD)</small></span>${I.chev}</button>`; })() : '';
    const tSf = ln.selfie && !alat ? `<button type="button" class="tile" data-act="go" data-to="sfl"><span class="ic">${I.cam}</span><span><b>Link Absen Selfie Peserta</b><small>Bagikan ke peserta · pagi &amp; siang</small></span>${I.chev}</button><button type="button" class="tile" data-act="go" data-to="sfm"><span class="ic">${I.cam}</span><span><b>Hasil Selfie Peserta</b><small>Lihat foto · hapus bila salah, peserta selfie ulang</small></span>${I.chev}</button>` : '';
    const tFt = !alat ? `<button type="button" class="tile" data-act="go" data-to="ftl"><span class="ic">${I.cam}</span><span><b>Link Foto Dokumentasi</b><small>Bagikan ke pihak lain · foto harian &amp; peserta, hanya pada tanggal kegiatan</small></span>${I.chev}</button>` : '';
    const tLap = (() => { const c = lapCek(kid); return `<button type="button" class="tile lap${c.all ? ' ok' : ''}" data-act="go" data-to="lap"><span class="ic">${I.list}</span><span><b>Pratinjau Laporan</b><small>${c.all ? 'Laporan lengkap ✔' : c.pct + '% lengkap · ' + (c.secs.length - c.nOk) + ' bagian masih kurang'} — cek sebelum selesai</small></span>${I.chev}</button>`; })();
    const tWrd = `<button type="button" class="tile" data-act="go" data-to="wrd"><span class="ic">${I.list}</span><span><b>Pratinjau Word</b><small>Tampilan berkas Word: daftar hadir, nilai, dokumentasi, narasumber</small></span>${I.chev}</button>`;
    const btnSelesai = alat ? '' : (() => { const c = lapCek(kid), ok = !!c.all, nk = nkEff(kid), siap = ok && nk; return `<button class="btn${siap ? ' pri' : ''}" type="button" data-act="selesai" ${siap ? '' : 'disabled aria-disabled="true"'} style="margin-top:6px${siap ? '' : ';opacity:.5'}">✔ Selesai — sembunyikan kegiatan ini dari daftar</button>
      <label class="nkcek${nk ? ' on' : ''}"><input type="checkbox" data-act="nkcek"${nk ? ' checked' : ''}><span><b>Nilai praktek sudah dikirim ke evaluator</b><small>Wajib dicentang sebelum menekan Selesai.</small></span></label>
      <p class="hint">${!ok ? `Tombol Selesai aktif setelah Pratinjau Laporan mencapai <b>100%</b> (sekarang ${c.pct}%) dan kotak nilai praktek di atas dicentang. Lengkapi bagian yang masih kurang di Pratinjau Laporan.` : !nk ? 'Pratinjau Laporan sudah 100%. Centang <b>Nilai praktek sudah dikirim ke evaluator</b> di atas untuk mengaktifkan tombol Selesai.' : 'Pratinjau Laporan sudah 100% dan nilai praktek sudah dikirim. Tekan Selesai bila semua isian sudah final. Kegiatan tidak tampil lagi di daftar, tetapi bisa dibuka lagi lewat "Kegiatan selesai" di halaman daftar. WhatsApp akan terbuka otomatis untuk mengirim kabar selesai ke admin.'}</p>`; })();
    const dlCard = alat ? '' : (() => {
      const lengkap = lapSemua(kid), selesai = selesaiEff(kid), ok = lengkap && selesai, cat = ok ? 'Laporan lengkap dan sudah ditandai Selesai. Siap diunduh sebagai PDF (satu berkas berisi seluruh laporan).' : !lengkap ? 'Belum bisa diunduh: Pratinjau Laporan belum lengkap. Lengkapi dulu semua bagian yang masih kurang.' : 'Laporan sudah lengkap. Tekan tombol ✔ Selesai di atas, lalu tombol download ini aktif.';
      return `<div class="card2 dlbox${ok ? ' ok' : ''}"><b>⬇ Download Laporan</b><div class="hint">${cat}${ln.nilai ? ' Daftar Nilai (PDF) bisa diunduh kapan saja, walau laporan belum lengkap.' : ''}</div>
        <button class="btn pri" type="button" data-act="dlall"${ok && !DLB ? '' : ' disabled'}>${DLB === 'semua' ? 'Menyusun berkas…' : 'Download Laporan (PDF)'}</button>
        <button class="btn" type="button" data-act="dlnil"${ln.nilai && !DLB ? '' : ' disabled'}>${DLB === 'nilai' ? 'Menyusun berkas…' : 'Download Daftar Nilai (PDF)'}</button></div>`; })();
    const tDhr = ln.harian ? (() => { const n = Object.values(hh.hfoto).reduce((a, x) => a + x.length, 0); return `<button type="button" class="tile" data-act="go" data-to="dhr"><span class="ic">${I.cam}</span><span><b>Dokumentasi Harian</b><small>${n} foto · ${(k.tgl || []).length} hari${papa ? ' · satu untuk semua ' + (k.b3 ? 'program' : 'alat') : ''}</small></span>${I.chev}</button>`; })() : '';
    if (alat) {
      h = appbar(k.b3 ? kegKl(k, P.kl) : klLabel(P.kl), k.b3 ? rentang(k.tgl) + (k.tempat ? ' · ' + k.tempat : '') : k.nama, true) + `<div class="screen">
      <div class="hint">${k.b3 ? 'Program' : 'Alat'}: <b>${esc(klLabel(P.kl))}</b> · ${s.aktif + s.batal} peserta. Semua isian di bawah ini khusus ${k.b3 ? 'program' : 'alat'} ini.</div>
      ${tAbs}${tDok}${tNil}${k.b3 ? tNar : ''}${tLap}${tWrd}
      <div class="bars" style="padding:4px 2px">${bar('TTD peserta', s.ttd, s.ttdTotal)}${bar('Foto', s.foto, s.aktif)}</div>
      <p class="hint">Isian tersimpan di HP lebih dulu, lalu dikirim otomatis saat ada sinyal.</p></div>`;
    } else if (papa) {
      h = appbar(kNama(k), rentang(k.tgl) + (k.tempat ? ' · ' + k.tempat : ''), true) + `<div class="screen">
      <div class="hello"><h2 style="font-size:17px">Pilih ${k.b3 ? 'program' : 'alat'}</h2><p class="hint" style="margin:4px 0 0">${k.b3 ? 'TTD peserta, dokumentasi peserta, nilai &amp; kelulusan, dan absensi narasumber dipisah per program. Dokumentasi harian satu untuk semua program (lihat bagian bawah).' : 'TTD peserta, dokumentasi peserta, dan nilai &amp; kelulusan dipisah per alat. Dokumentasi harian dan absensi narasumber satu untuk semua alat (lihat bagian bawah).'}</p></div>
      ${klGroups(k).map(g => { const sg = stat(kid, g.kl); return `<button type="button" class="kcard" data-act="alat" data-kl="${esc(g.kl)}"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><h3>${esc(klLabel(g.kl))}</h3></div>
        <div class="meta"><span>${g.n} peserta</span></div>${g.kl ? '' : '<p class="hint" style="margin:4px 0 0">Alat peserta ini belum dipilih di website (tab Kegiatan &amp; Peserta). Pilih alatnya supaya masuk ke alat yang benar.</p>'}<div class="bars">${bar('TTD peserta', sg.ttd, sg.ttdTotal)}${bar('Foto', sg.foto, sg.aktif)}</div></button>`; }).join('')}
      <div class="hello" style="margin-top:6px"><h2 style="font-size:17px">Untuk semua ${k.b3 ? 'program' : 'alat'}</h2></div>
      ${tSf}${tNlk}${tDhr}${tFt}${k.b3 ? '' : tNar}${tPic}${tTtn}${tLap}${tWrd}
      <div class="bars" style="padding:4px 2px">${bar('TTD peserta', s.ttd, s.ttdTotal)}${bar('Foto', s.foto, s.aktif)}${bar('TTD PIC', s.ttdPic ? 1 : 0, 1)}</div>
      <p class="hint">${k.b3 ? 'Dokumentasi Harian, TTD PIC, dan penandatangan daftar nilai cukup diisi sekali untuk semua program. Absensi Narasumber ada di dalam tiap program.' : 'Dokumentasi Harian, Absensi Narasumber, TTD PIC, dan penandatangan daftar nilai cukup diisi sekali untuk semua alat (masuk ke laporan tiap alat/kelas). Hari ke-5 dan seterusnya (Kelas 1) tercetak hanya di laporan Kelas 1.'} Semua isian tersimpan di HP lebih dulu, lalu dikirim otomatis saat ada sinyal.</p>${btnSelesai}${dlCard}</div>`;
    } else {
      h = appbar(kNama(k), rentang(k.tgl) + (k.tempat ? ' · ' + k.tempat : ''), true) + `<div class="screen">
      ${tAbs}${tSf}${tPic}${tDok}${tNil}${tNlk}${tTtn}${tNar}${tDhr}${tFt}${tLap}${tWrd}
      <div class="bars" style="padding:4px 2px">${bar('TTD peserta', s.ttd, s.ttdTotal)}${bar('Foto', s.foto, s.aktif)}${bar('TTD PIC', s.ttdPic ? 1 : 0, 1)}</div>
      <p class="hint">Semua isian tersimpan di HP lebih dulu, lalu dikirim otomatis saat ada sinyal.</p>${btnSelesai}${dlCard}</div>`;
    }
  } else if (P.screen === 'abs') {
    const days = absDays(k), d = days[P.day] || days[0] || '';
    h = appbar('Absensi TTD Peserta', subK(k), true) + `<div class="screen">
      ${days.length > 1 ? `<div class="chips" role="tablist">${days.map((t, i) => `<button type="button" role="tab" data-act="day" data-i="${i}" aria-selected="${i === P.day}">Hari ${i + 1} · ${esc(tglPendek(t))}</button>`).join('')}</div>` : (d ? `<div class="hint">${esc(hariNama(d))}, ${esc(tglPanjang(d))}</div>` : '')}
      <div class="card2"><b>Link TTD peserta</b><div class="hint">Bagikan ke peserta${curKl(k) != null ? ' kelas/alat ini' : ''} (mis. lewat grup WhatsApp). Peserta membuka link, memilih namanya sendiri, lalu langsung tanda tangan di HP-nya. Hasilnya masuk otomatis ke daftar di bawah.</div>
        <div class="row"><button type="button" class="btn pri" data-act="tpshare">📤 Bagikan link</button><button type="button" class="btn" data-act="tpcopy">Salin link</button></div><div class="hint" id="tpNote">${hOf(P.kid).tshared[ttdpKl(curKl(k))] ? 'Link sudah dibuat. Peserta tinggal memilih nama dan tanda tangan.' : ''}</div></div>
      ${kegOver(k, curKl(k)) ? `<div class="card2"><b>🚨 Darurat: peserta belum TTD</b><div class="hint">Tanggal kegiatan sudah lewat. Bagikan link darurat ke peserta yang belum tanda tangan. Peserta memilih namanya, tanda tangan sekali, dan tanda tangannya otomatis dicatat ke <b>semua hari yang belum diisi</b>. Yang tampil di daftar hanya peserta yang masih punya tanggal kosong. Peserta Remedial hanya diminta tanda tangan di hari terakhir (tanggal ujian); hari berwarna kuning di Word tidak perlu tanda tangan.</div>
        <div class="row"><button type="button" class="btn pri" data-act="tpdshare">🚨 Bagikan link darurat</button><button type="button" class="btn" data-act="tpdcopy">Salin link darurat</button></div><div class="hint" id="tpdNote"></div></div>` : ''}
      <div class="counter" id="absCount"></div>
      <div class="field"><input id="absQ" type="search" placeholder="Cari nama peserta" aria-label="Cari nama peserta" value="${esc(P.q)}"></div>
      <div class="ahead"><span>Status</span><span>Peserta</span><span style="text-align:center">TTD</span></div>
      <div class="alist" id="absList"></div>
      <p class="hint">Ketuk tombol <b>Status</b> untuk mengganti: <b>Hadir</b> → <b>Remedial</b> (baris kuning, hanya tanda tangan di hari terakhir) → <b>Cancel</b> (baris merah, tidak jadi ikut) → Hadir. Warna ini tercetak di daftar hadir beserta kolom Keterangan.</p></div>`;
  } else if (P.screen === 'pic') {
    const hh = hOf(kid);
    h = appbar('TTD PIC', k.nama, true) + `<div class="screen">
      ${hh.ttdPic ? `<div style="text-align:center;border:1px solid var(--line);border-radius:14px;padding:14px"><small>Tanda tangan tersimpan</small><div class="sigbtn done" style="margin:8px auto;max-width:300px;min-height:100px;border-style:solid"><img src="${hh.ttdPic}" alt="TTD PIC" style="max-height:90px"></div><b>${esc(hh.ttdPicNama || ME.nama)}</b><br><small>PIC kegiatan</small></div><button class="btn" type="button" data-act="ttdpic">Ganti tanda tangan</button>`
      : (k.ttdWeb || xPic(hh)) ? `<div class="empty">✔ Tanda tangan penyelenggara <b>sudah ada (${k.ttdWeb ? 'di website' : 'dari PIC lain'})</b>.<br>Tidak perlu tanda tangan lagi di sini (boleh, bila mau diganti).</div><button class="btn" type="button" data-act="ttdpic" style="min-height:48px">Tanda tangan di sini</button>`
      : `<div class="empty">Belum ada tanda tangan PIC.<br>Tanda tangan setelah absensi selesai.</div><button class="btn pri" type="button" data-act="ttdpic" style="min-height:48px">Tanda tangan sekarang</button>`}
      <p class="hint">Tanda tangan dan nama PIC tercetak di bagian bawah daftar hadir.</p></div>`;
  } else if (P.screen === 'dok') {
    const s = stat(kid, curKl(k)), hh = hOf(kid);
    h = appbar('Dokumentasi Peserta', subK(k), true) + `<div class="screen">${tsCard(kid)}<div class="row" style="align-items:center"><span class="pill ${s.foto === s.aktif && s.aktif ? 'ok' : ''}">${s.foto}/${s.aktif} foto</span></div>
      <div class="photos${fotoDua(k) ? ' dk' : ''}">${urutKelas(k, pesKl(k)).map(p => {
        const cx = isBatal(hh, p), rm = isRem(hh, p), keys = fotoKeysP(k, p);
        const slot = (key, i) => { const f0 = hh[key] && hh[key][p.id], xk = fMk(key) + p.id, wo = !f0 && !xmGet(kid, xk) && wmGet(kid, xk), xo = !f0 && (xmGet(kid, xk) || wo), f = f0 || xo, xi = xo ? xmPlan(kid).find(x => x.key === xk) : null, wf = !f && (webF(p, key) || xF(hh, p.id, key)), lb = keys.length === 6 ? 'Foto ' + (2 - fotoNo(key) % 2) + ' hari ' + fotoHr(key) : keys.length > 1 ? 'Foto ' + (i + 1) : 'Foto'; return `${keys.length === 6 && fotoNo(key) % 2 ? `<div class="hrlb">Foto Dokumentasi Hari ${fotoHr(key)}</div>` : ''}<div class="slot"><div class="img">${f ? `<img src="${f}" alt="${lb} ${esc(p.nama)}" data-act="pv" data-pv="p|${esc(p.id)}|${key}" title="Ketuk untuk memperbesar">${xi ? `<span class="by">Oleh: ${esc(xi.nama)}</span>` : wo ? '<span class="by">Dari website</span>' : f0 && ME && ME.nama ? `<span class="by">Oleh: Anda (${esc(ME.nama)})</span>` : ''}` : (cx ? 'Batal ikut' : wf ? `<span data-act="pv" data-pv="p|${esc(p.id)}|${key}" style="cursor:pointer">${webF(p, key) ? '✔ Sudah ada (website)' : xF(hh, p.id, key) ? (online() ? '✔ Sudah ada (PIC lain)<br><small>Memuat foto…</small>' : '✔ Sudah ada (PIC lain)<br><small>Butuh sinyal untuk melihat</small>') : '✔ Sudah ada'}<br><small>Ketuk untuk lihat</small></span>` : 'Belum ada foto')}</div>${cx ? '' : `<div class="slbtns"><button type="button" class="btn sm" data-act="foto" data-pid="${esc(p.id)}" data-slot="${key}" aria-label="${f || wf ? 'Ganti' : 'Ambil'} ${lb.toLowerCase()} ${esc(p.nama)}">${f || wf ? 'Ganti ' : 'Ambil '}${lb.toLowerCase()}</button><label class="btn sm filebtn" data-up-l>⬆ Unggah<input type="file" accept="image/*" data-up="1" data-pid="${esc(p.id)}" data-slot="${key}" aria-label="Unggah ${lb.toLowerCase()} ${esc(p.nama)} dari galeri"></label></div>`}</div>`; };
        return `<div class="ph${cx ? ' cx' : rm ? ' rm' : ''}"><div class="slots">${keys.map(slot).join('')}</div>${rm && !cx ? '<div class="bsb">DI BATCH SEBELUMNYA</div>' : ''}<div class="cap"><b>${esc(p.nama)}</b>${p.instansi || p.kelas ? `<small>${instKel(p)}</small>` : ''}${cx ? '<span class="pill bad">Cancel</span>' : rm ? '<span class="pill warn">Remedial</span>' : ''}</div></div>`; }).join('')}</div>
      <p class="hint">Foto bisa diambil langsung dari kamera (otomatis diberi watermark: nama peserta, kegiatan, titik lokasi, tanggal, jam) atau <b>diunggah dari galeri HP</b> (tombol ⬆ Unggah; watermark memuat nama, kegiatan, tempat, dan tanggal foto). Ketuk foto untuk memperbesar. Ukurannya diperkecil agar cepat terkirim di sinyal lemah.</p></div>`;
  }
  else if (P.screen === 'nil') {
    const ln = LAPK(k);
    h = appbar('Nilai & Kelulusan', subK(k), true) + `<div class="screen">
      <div class="counter" id="nilCount" style="grid-template-columns:repeat(3,1fr)"></div>
      <div class="field"><input id="nilQ" type="search" placeholder="Cari nama peserta" aria-label="Cari nama peserta" value="${esc(P.q)}"></div>
      ${ln.hasil ? `<button type="button" class="btn" data-act="allulus">✔ Tandai semua Lulus</button>` : ''}
      <div class="nlist" id="nilList"></div>
      <p class="hint">${ln.nilai ? 'Isi Nilai Ujian Teori dan Nilai Ujian Praktek' + (semPic(k, ln) ? ' (serta Nilai Seminar)' : '') + ' (angka atau tanda lain, mis. 83.3 atau X). Nilai Praktek' + (semPic(k, ln) ? ' &amp; Seminar' : '') + ' juga bisa diisi narasumber lewat <b>Link Nilai Narasumber</b> di halaman kegiatan. ' : ''}${ln.nilai ? 'Nilai Ujian Teori juga bisa diisi dengan mengetuk Lulus / Tidak lulus di bawah kotaknya (ketuk lagi untuk mengosongkan; angka tetap bisa diketik manual). ' : ''}${ln.hasil ? 'Ketuk <b>Lulus</b> atau <b>Tidak lulus</b> (pilih salah satu; ketuk lagi untuk mengosongkan). Peserta Cancel otomatis ditulis CANCEL. ' : ''}Isian tersimpan di HP dan dikirim otomatis.</p></div>`;
  } else if (P.screen === 'ttn') {
    const hh = hOf(kid), ln = LAPK(k), sg = (w, n, jab, nip) => `<div class="card2"><b>${esc(jab || '')}</b>${ttdBadge(nTtdSrc(hh, k, n))}
      <div class="field"><label for="in_${w}nama">Nama</label><input id="in_${w}nama" data-lap="${w}.nama" value="${esc(lapNama(hh, k, w, 'nama'))}" autocomplete="off" placeholder="Contoh: REPY, ST"></div>
      ${nip ? `<div class="field"><label for="in_${w}nip">NIP</label><input id="in_${w}nip" data-lap="${w}.nip" value="${esc(lapNama(hh, k, w, 'nip'))}" autocomplete="off" placeholder="Contoh: 198512192015041009"></div>` : ''}
      ${hh['n' + n] ? `<div class="sigbtn done" style="margin:4px 0;max-width:300px;min-height:90px;border-style:solid"><img src="${hh['n' + n]}" alt="TTD" style="max-height:84px"></div>` : nTtdSrc(hh, k, n) ? `<div class="hint"><b>Tanda tangan sudah ada (${nTtdSrc(hh, k, n) === 'pic' ? 'diisi PIC lain' : 'di website'}).</b> Tidak perlu tanda tangan lagi; boleh tanda tangan ulang bila ingin mengganti.</div>` : '<div class="hint">Belum ada tanda tangan.</div>'}
      <div class="row"><button type="button" class="btn pri" data-act="nsig" data-n="${n}">${hh['n' + n] ? 'Ganti tanda tangan' : 'Tanda tangan'}</button>${hh['n' + n] ? `<button type="button" class="btn" data-act="nsigdel" data-n="${n}">Hapus</button>` : ''}</div>
      ${lapNama(hh, k, w, 'nama').trim() ? `<div class="row"><button type="button" class="btn" data-act="ttnshare" data-n="${n}">📤 Bagikan link TTD</button><button type="button" class="btn" data-act="ttncopy" data-n="${n}">Salin link</button></div><div class="hint">${hh.tnShared[n] ? 'Link sudah dibuat. ' : ''}Penandatangan membuka link, menandatangani di HP-nya sendiri, lalu tanda tangan masuk otomatis ke sini dan ke Daftar Nilai.</div>` : '<div class="hint">Isi nama dulu agar link tanda tangan bisa dibagikan.</div>'}</div>`;
    h = appbar('Penandatangan Daftar Nilai', k.nama, true) + `<div class="screen">
      <div class="field"><label for="in_kota">Kota (untuk baris tanggal)</label><input id="in_kota" data-lap="kota" value="${esc(kotaOf(hh, k))}" autocomplete="off" placeholder="Contoh: Morowali"></div>
      ${(() => { const ah = ahliAuto(kid, k); return ah ? `<div class="card2"><b>Ahli K3 (otomatis)</b><div class="hint">Diambil dari Absensi Narasumber: <b>${esc(ah.nama)}</b> · ${ah.ttd ? 'tanda tangan narasumber dipakai' : 'tanda tangan narasumber belum ada'}. Isian di bawah hanya dipakai bila tidak ada narasumber Ahli K3 / Evaluasi Praktek.</div></div>` : ''; })()}${sg('s2', 2, (ln.s2jab || '').replace(/\n/g, ' '), false)}
      <p class="hint">Pengawas Ketenagakerjaan tidak lagi dicetak di Daftar Nilai. Nama dan tanda tangan Ahli K3 tercetak di bagian bawah Daftar Nilai. Tanda tangan bisa langsung di HP ini, lewat link yang dibagikan ke penandatangan, atau lewat aplikasi web Daftar Hadir.</p></div>`;
  } else if (P.screen === 'nar') {
    const hh = hOf(kid), days = k.b3 ? absDays(k) : (k.tgl || []);
    const brt = !k.b3 && days.length > 4 && kelasArr(k).filter(Boolean).length > 0 && k.hk && Object.keys(k.hk).length, hk0 = (() => { const v = k.hk && Object.values(k.hk)[0]; return v ? (Array.isArray(v) ? v : Object.values(v)) : []; })();
    h = appbar('Absensi Narasumber', subK(k), true) + `<div class="screen">${days.map((d0, i) => { const ks = nrKeys(hh, k, d0, nrPfx(k)); if (!ks.length) return `<div class="card2"><b>Hari ${i + 1} · ${esc(hariNama(d0))}, ${esc(tglPanjang(d0))}</b><div class="hint">Hari ini tidak ada narasumber (dihapus admin).</div></div>`; return ks.map((d, n) => {
      const r = nrOf(hh, k, d), man = r.kid === '_m', mk = r.mid && r.mid !== 'manual' ? MATERI_KAT.find(m => m.id === r.mid) : null, sg = hh.nrs[d], src = nrTtdSrc(hh, k, d);
      return `<div class="card2" data-day="${esc(d)}"><b>${n ? `Narasumber ke-${n + 1} · Hari ${i + 1}` : `Hari ${i + 1} · ${esc(hariNama(d0))}, ${esc(tglPanjang(d0))}`}</b>${ttdBadge(nrOnline(r) ? 'online' : src)}${brt ? `<small>${hk0.includes(d0) ? 'Semua alat/kelas' : 'Libur Kelas 2/3 & Rigger'}</small>` : ''}
      <div class="field"><label for="nk${i}_${n}">Narasumber</label><select id="nk${i}_${n}" data-nr="kid"><option value="">— Pilih narasumber —</option>${NARA_KAT.map(n => `<option value="${n.id}"${r.kid === n.id ? ' selected' : ''}>${esc(n.nama)}</option>`).join('')}<option value="_m"${man ? ' selected' : ''}>✍️ Isi manual (kosong)</option></select></div>
      ${man ? `<div class="field"><label for="nn${i}_${n}">Nama narasumber</label><input id="nn${i}_${n}" data-nr="nama" value="${esc(r.nama)}" autocomplete="off" placeholder="Contoh: Fido Rinekas, S.T"></div>
        <div class="field"><label for="np${i}_${n}">NIP (boleh kosong)</label><input id="np${i}_${n}" data-nr="nip" value="${esc(r.nip)}" autocomplete="off"></div>
        <div class="field"><label for="ni${i}_${n}">Instansi</label><input id="ni${i}_${n}" data-nr="inst" value="${esc(r.inst)}" autocomplete="off" placeholder="Contoh: Kemnaker"></div>`
        : r.kid ? `<div class="field"><label for="ni${i}_${n}">Instansi (bisa diubah)</label><input id="ni${i}_${n}" data-nr="inst" value="${esc(r.inst)}" autocomplete="off" placeholder="Instansi"></div><div class="nauto"><small>NIP: ${esc(r.nip) || '–'}</small></div>` : ''}
      ${r.kid ? `<div class="field"><label for="nm${i}_${n}">Materi</label><select id="nm${i}_${n}" data-nr="mid"><option value="">— Pilih materi —</option>${materiOpsi(r.kid, r.inst, r.mid).map(m => `<option value="${m.id}"${r.mid === m.id ? ' selected' : ''}>${esc(m.judul)}</option>`).join('')}<option value="manual"${r.mid === 'manual' ? ' selected' : ''}>✍️ Isi manual</option></select></div>` : ''}
      ${mk ? `<div class="nbul">${mk.isi.map(x => `<div><i>↓</i><span>${esc(x)}</span></div>`).join('')}</div>` : r.mid === 'manual' ? `<div class="field"><label for="nt${i}_${n}">Isi materi (satu baris = satu poin)</label><textarea id="nt${i}_${n}" data-nr="mtxt" rows="4" placeholder="Contoh: Evaluasi Teori">${esc(r.mtxt)}</textarea></div>` : ''}
      ${nrOnline(r) ? `<div class="hint"><b>Tanda tangan: Online.</b> Narasumber Kemnaker tidak perlu tanda tangan; kolom Tanda Tangan di laporan otomatis tertulis "Online".</div>${n ? '<div class="row"><button type="button" class="btn" data-act="nrclr">Kosongkan baris</button></div>' : ''}` : `${sg ? `<div class="sigbtn done" style="margin:2px 0;max-width:300px;min-height:90px;border-style:solid"><img src="${sg}" alt="TTD narasumber" style="max-height:84px"></div>` : src ? `<div class="hint"><b>Tanda tangan narasumber sudah ada (${src === 'pic' ? 'diisi PIC lain' : 'di website'}).</b> Tidak perlu tanda tangan lagi; boleh tanda tangan ulang bila ingin mengganti.</div>` : '<div class="hint">Belum ada tanda tangan narasumber.</div>'}
      <div class="row"><button type="button" class="btn pri" data-act="nrsig">${sg ? 'Ganti tanda tangan' : 'Tanda tangan narasumber'}</button>${sg ? '<button type="button" class="btn" data-act="nrsigdel">Hapus</button>' : ''}${n ? '<button type="button" class="btn" data-act="nrclr">Kosongkan baris</button>' : ''}</div>
      ${r.nama.trim() ? `<div class="row"><button type="button" class="btn" data-act="nrshare">📤 Bagikan link ke narasumber</button><button type="button" class="btn" data-act="nrcopy">Salin link</button></div><div class="hint">${hh.nshared[d] ? 'Link sudah dibuat. ' : ''}Narasumber membuka link, menandatangani di HP-nya sendiri, lalu tanda tangan masuk otomatis ke baris ini.</div>` : '<div class="hint">Pilih narasumber dulu agar link penandatanganan bisa dibagikan.</div>'}`}</div>`;
    }).join('') + (ks.length < NR_MAX ? `<button type="button" class="btn" data-act="nradd" data-d="${esc(d0)}">➕ Tambah narasumber di hari ini</button>` : ''); }).join('') || '<div class="empty">Belum ada tanggal kegiatan.</div>'}
      <p class="hint">Pilih nama narasumber: instansi terisi otomatis, lalu pilih materi. Tanda tangan bisa langsung di HP ini, atau bagikan link ke narasumber agar tanda tangan di HP-nya sendiri. Hasilnya muncul di pratinjau admin dan di berkas Word Absensi Narasumber.</p></div>`;
  } else if (P.screen === 'lap') {
    h = appbar('Pratinjau Laporan', kNama(k), true) + `<div class="screen">${lapHtml(kid, k)}<button type="button" class="btn" data-act="wrdgo">📄 Lihat pratinjau Word</button></div>`;
  } else if (P.screen === 'wrd') {
    h = appbar('Pratinjau Word', kNama(k), true) + `<div class="screen wscr">${wrdHtml(kid, k)}</div>`;
  } else if (P.screen === 'sfm') {
    h = appbar('Hasil Selfie Peserta', k.nama, true) + sfmHtml(kid, k);
  } else if (P.screen === 'sfl') {
    const link = `${location.origin}/selfie/?k=${encodeURIComponent(kid)}`;
    h = appbar('Absen Selfie Peserta', k.nama, true) + `<div class="screen">
      <div class="hint">Bagikan link ini ke peserta (mis. lewat grup WhatsApp kelas). Peserta membukanya di HP masing-masing, memilih namanya (tampil lengkap dengan perusahaan), lalu selfie dengan kamera depan. Fotonya otomatis diberi watermark nama, perusahaan, tanggal, jam, dan lokasi kegiatan.</div>
      <div class="field"><label for="sfLink">Link selfie peserta</label><input id="sfLink" readonly value="${esc(link)}" onfocus="this.select()"></div>
      <button type="button" class="btn pri" data-act="sfcopy">Salin link</button>
      <button type="button" class="btn" data-act="sfshare">Bagikan (WhatsApp, dll.)</button>
      <button type="button" class="btn" data-act="go" data-to="sfm">Lihat / hapus hasil selfie peserta</button>
      <a class="btn" href="${esc(link)}" target="_blank" rel="noopener" style="text-align:center;text-decoration:none;display:block">Buka halaman selfie (uji)</a>
      ${kegOver(k) ? `<div class="card2"><b>🚨 Darurat: peserta belum selfie</b><div class="hint">Tanggal kegiatan sudah lewat. Bagikan link darurat ke peserta yang belum selfie. Peserta memilih namanya, selfie sekali, dan fotonya otomatis dicatat ke <b>semua tanggal yang belum selfie</b>. Watermark tiap foto: nama, perusahaan, "ABSEN DARURAT" + tanggal yang diisi, dan lokasi baku "Morowali, IMIP".</div>
        <div class="field"><label for="sfLinkD">Link darurat selfie</label><input id="sfLinkD" readonly value="${esc(link + '&darurat=1')}" onfocus="this.select()"></div>
        <div class="row"><button type="button" class="btn pri" data-act="sfdcopy">Salin link darurat</button><button type="button" class="btn" data-act="sfdshare">🚨 Bagikan link darurat</button></div></div>` : ''}
      <p class="hint">Absen <b>pagi</b> sebelum jam 12.00 dan absen <b>siang</b> jam 12.00 ke atas (mengikuti zona waktu kegiatan). Link hanya berlaku pada hari kegiatan. Setiap peserta hanya bisa sekali per sesi; bila salah foto, hapus selfie-nya lewat <b>Hasil Selfie Peserta</b> (atau admin di Daftar Hadir) agar peserta bisa mengulang. Hasilnya otomatis masuk ke laporan setelah Daftar Hadir.</p></div>`;
  } else if (P.screen === 'nlk') {
    const link = `${location.origin}/nilai/?k=${encodeURIComponent(kid)}&j=up`, linkSm = `${location.origin}/nilai/?k=${encodeURIComponent(kid)}&j=sm`, sm = semPic(k, LAPK(k)), hh = hOf(kid), ps = (k.peserta || []).filter(p => (p.nama || '').trim() && !isBatal(hh, p)), nUp = ps.filter(p => nilaiOf(hh, p, 'up')).length, nSm = ps.filter(p => nilaiOf(hh, p, 'sm')).length;
    h = appbar('Link Nilai Narasumber', k.nama, true) + `<div class="screen">
      <div class="hint">Kirim link ke narasumber (mis. lewat WhatsApp). ${sm ? 'Link <b>Nilai Praktek</b> dan link <b>Nilai Seminar</b> dipisah, jadi bisa dikirim ke narasumber yang berbeda. ' : ''}Narasumber mengisi namanya, lalu mengetik nilai tiap peserta. Tidak perlu login. Nilai masuk otomatis ke menu <b>Nilai &amp; Kelulusan</b> dan ke Daftar Hadir di website.</div>
      <div class="card2"><b>Link Nilai Praktek</b>
      <div class="field"><label for="nlLink">Link Nilai Praktek</label><input id="nlLink" readonly value="${esc(link)}" onfocus="this.select()"></div>
      <div class="row"><button type="button" class="btn pri" data-act="nlcopy">Salin link</button><button type="button" class="btn" data-act="nlshare">Bagikan</button></div>
      <a class="btn" href="${esc(link)}" target="_blank" rel="noopener" style="text-align:center;text-decoration:none;display:block">Buka halaman Nilai Praktek (uji)</a></div>
      ${sm ? `<div class="card2"><b>Link Nilai Seminar</b>
      <div class="field"><label for="nlLinkSm">Link Nilai Seminar</label><input id="nlLinkSm" readonly value="${esc(linkSm)}" onfocus="this.select()"></div>
      <div class="row"><button type="button" class="btn pri" data-act="nlcopysm">Salin link</button><button type="button" class="btn" data-act="nlsharesm">Bagikan</button></div>
      <a class="btn" href="${esc(linkSm)}" target="_blank" rel="noopener" style="text-align:center;text-decoration:none;display:block">Buka halaman Nilai Seminar (uji)</a></div>` : ''}
      <button type="button" class="btn" data-act="nlreload">Ambil nilai terbaru sekarang</button>
      <div class="bars" style="padding:4px 2px">${bar('Nilai Praktek', nUp, ps.length)}${sm ? bar('Nilai Seminar', nSm, ps.length) : ''}</div>
      <p class="hint">Bila PIC atau admin mengetik nilai yang sama, yang dipakai adalah isian <b>paling baru</b>. Boleh diperbaiki kapan saja.</p></div>`;
  } else if (P.screen === 'ftl') {
    const link = fotoLink(kid), hh = hOf(kid), nW = fotoMenunggu(kid);
    h = appbar('Link Foto Dokumentasi', k.nama, true) + `<div class="screen">
      <div class="hint">Bagikan link ini ke pihak lain (mis. lewat WhatsApp) untuk mengambil foto <b>Dokumentasi Harian</b> dan <b>Dokumentasi Peserta</b>. Fotonya diambil langsung dari kamera lewat halaman link, otomatis diberi watermark tanggal, jam, dan tempat.</div>
      ${tsCard(kid)}<div class="card2"><b>Aturan link</b><div class="hint">Link hanya bisa dipakai pada <b>tanggal kegiatan</b> (${esc(rentang(k.tgl))}). Sebelum tanggal itu, halaman link menolak dan menampilkan jadwalnya. Yang membuka link melihat pesan: <i>"Upload foto sesuai dengan tanggal kegiatan, tidak perlu mengupload foto dari timestamp atau aplikasi lain."</i></div></div>
      <div class="field"><label for="ftLink">Link foto dokumentasi</label><input id="ftLink" readonly value="${esc(link)}" onfocus="this.select()"></div>
      <button type="button" class="btn pri" data-act="ftcopy">Salin link</button>
      <button type="button" class="btn" data-act="ftshare">Bagikan (WhatsApp, dll.)</button>
      <a class="btn" href="${esc(link)}" target="_blank" rel="noopener" style="text-align:center;text-decoration:none;display:block">Buka halaman link (uji)</a>
      <button type="button" class="btn" data-act="ftpull">Ambil foto masuk sekarang${nW ? ` (${nW} menunggu)` : ''}</button>
      <div class="hint" id="ftStat">${esc(FTMSG[kid] || 'Mengaktifkan link…')}</div>
      <p class="hint">Foto dari link otomatis masuk saat HP ini terbuka dan ada sinyal: foto harian ditambahkan ke <b>Dokumentasi Harian</b> pada tanggal fotonya, foto peserta mengisi <b>slot foto yang masih kosong</b> (maksimal sesuai jumlah foto peserta itu). Bila ada foto yang salah, hapus seperti biasa di Dokumentasi Harian / Dokumentasi Peserta. Layar ini harus dibuka sekali di HP PIC agar link aktif.</p></div>`;
  } else if (P.screen === 'dhr') {
    const hh = hOf(kid), days = k.tgl || [];
    h = appbar('Dokumentasi Harian', k.nama, true) + `<div class="screen">${tsCard(kid)}${days.map((d, i) => `<div class="card2" data-day="${esc(d)}"><b>Day ${i + 1} · ${esc(hariNama(d))}, ${esc(tglPanjang(d))}</b>
      <div class="field"><label for="in_mp${i}">Deskripsi dokumentasi</label><select id="in_mp${i}" data-mpilih="${esc(d)}">${materiPilihan(hh, k, d).map(o => `<option value="${esc(o)}"${o === materiOf(hh, k, d) ? ' selected' : ''}>${esc(o || '— Pilih deskripsi (mis. Evaluasi Teori) —')}</option>`).join('')}</select></div>
      <div class="field"><label for="in_m${i}">Materi (tertulis di laporan)</label><input id="in_m${i}" data-materi="${esc(d)}" value="${esc(materiOf(hh, k, d))}" autocomplete="off" placeholder="Pilih di atas atau ketik sendiri"></div>
      <div class="hfotos">${(hh.hfoto[d] || []).map(f => `<div class="hf"><img src="${f.u}" alt="Foto dokumentasi" data-act="pv" data-pv="d|${esc(d)}|${esc(f.i)}" title="Ketuk untuk memperbesar"><button type="button" data-act="hdel" data-i="${esc(f.i)}" aria-label="Hapus foto">✕</button><span class="by">Oleh: Anda${ME && ME.nama ? ' (' + esc(ME.nama) + ')' : ''}</span></div>`).join('')}${wmDay(kid, d).map(x => `<div class="hf"><img src="${wmGet(kid, x)}" alt="Foto dokumentasi dari website" data-act="pv" data-pv="x|${esc(x)}" title="Ketuk untuk memperbesar"><span class="by">Dari website</span></div>`).join('')}${xmPlan(kid).filter(x => x.key.startsWith('d_' + d + '_')).sort((a, b) => a.key < b.key ? -1 : 1).map(x => { const u = xmGet(kid, x.key); return u ? `<div class="hf"><img src="${u}" alt="Foto dokumentasi dari ${esc(x.nama)}" data-act="pv" data-pv="x|${esc(x.key)}" title="Ketuk untuk memperbesar"><span class="by">Oleh: ${esc(x.nama)}</span></div>` : `<div class="hf ph0">${online() ? 'Memuat foto…' : 'Foto belum termuat<br><small>butuh sinyal</small>'}<span class="by">Oleh: ${esc(x.nama)}</span></div>`; }).join('')}</div>
      <div class="row"><button type="button" class="btn pri" data-act="hfoto" data-d="${esc(d)}">${I.cam} Ambil foto</button><label class="btn filebtn" data-up-l>⬆ Unggah dari galeri<input type="file" accept="image/*" multiple data-up="1" data-hari="${esc(d)}" aria-label="Unggah foto dokumentasi hari ${i + 1} dari galeri"></label></div></div>`).join('') || '<div class="empty">Belum ada tanggal kegiatan.</div>'}
      <p class="hint">Foto diambil dari kamera aplikasi atau diunggah dari galeri HP (boleh pilih banyak sekaligus), diberi watermark (kegiatan, tempat, lokasi/tanggal) tanpa nama peserta, dan dipotong rasio 3:2. Ketuk foto untuk memperbesar. Tiap halaman laporan memuat 2 foto.</p></div>`;
  }
  const rk = [P.screen, P.kid, P.kl == null ? '' : P.kl, P.screen === 'wrd' ? (P.wd || '') + '|' + (P.wk || 0) : ''].join('|'); // layar yang sama dirender ulang (mis. setelah memilih isian / data dari server): posisi gulir dipertahankan
  const snap = rk === lastRK ? scrollSnap(app) : null; lastRK = rk;
  app.innerHTML = h + '<div id="ovl">' + (INGHTML && ME && P.screen !== 'login' ? INGHTML : '') + '</div>';
  if (P.screen === 'nil') renderNil();
  if (P.screen === 'wrd') { wrdMount(); wrdFit(); if (P.wd === 'sf' && P.kid) sfLoad(P.kid).catch(() => { }); }
  if (P.screen === 'sfm' && P.kid && !SFS[P.kid]) sfLoad(P.kid).catch(() => { });
  if (P.screen === 'abs') renderAbs();
  if (snap) { // kembalikan posisi gulir SETELAH isi layar selesai tersusun (renderAbs/renderNil menambah isi) dan sekali lagi saat gambar sudah ikut menentukan tinggi layar
    const t0 = UT, balik = () => { if (UT === t0 && app.isConnected) scrollBack(app, snap); };
    scrollBack(app, snap); requestAnimationFrame(() => { balik(); setTimeout(balik, 120); setTimeout(balik, 400); });
  }
  if (P.screen === 'login') $('#lUser').focus();
  if (P.kid) xmKick(); // unduh gambar akun PIC lain untuk kegiatan yang dibuka
}

function renderNil() {
  const kid = P.kid, k = KEGS[kid]; if (!k) return;
  const h = hOf(kid), ln = LAPK(k), q = P.q.trim().toLowerCase(), ps = pesKl(k), aktif = ps.filter(p => !isBatal(h, p));
  const lulus = aktif.filter(p => kelOf(h, p) === 'lulus').length, tdk = aktif.filter(p => kelOf(h, p) === 'tidak').length, kosong = aktif.length - lulus - tdk;
  $('#nilCount').innerHTML = `<div><b>${lulus}</b><small>Lulus</small></div><div><b style="color:${tdk ? 'var(--bad)' : 'inherit'}">${tdk}</b><small>Tidak lulus</small></div><div><b>${ln.hasil ? kosong : aktif.filter(p => nilaiOf(h, p, 'ut') || nilaiOf(h, p, 'up')).length}</b><small>${ln.hasil ? 'Belum diisi' : 'Nilai terisi'}</small></div>`;
  const rows = urutKelas(k, ps.filter(p => !q || p.nama.toLowerCase().includes(q) || String(p.instansi || '').toLowerCase().includes(q) || String(p.kelas || '').toLowerCase().includes(q)));
  $('#nilList').innerHTML = rows.length ? rows.map((p, i) => {
    const cx = isBatal(h, p), kv = kelOf(h, p);
    return `<div class="nrow${cx ? ' cx' : ''}" data-pid="${esc(p.id)}"><div class="who"><b>${esc(p.nama)}</b><small>${instKel(p)}</small></div>${cx ? '<span class="pill bad">CANCEL</span>'
      : `${ln.nilai ? (() => { const ut = nilaiOf(h, p, 'ut'); return `<div class="nin"><div class="ncol"><label><span>Nilai Ujian Teori</span><input inputmode="decimal" data-nf="ut" placeholder="Nilai" value="${esc(ut)}" aria-label="Nilai Ujian Teori ${esc(p.nama)}" autocomplete="off"></label><div class="tbtn"><button type="button" class="ckb${ut === 'LULUS' ? ' on' : ''}" data-act="etv" data-v="LULUS" aria-pressed="${ut === 'LULUS'}">${ut === 'LULUS' ? '☑' : '☐'} Lulus</button><button type="button" class="ckb bad${ut === 'TIDAK LULUS' ? ' on' : ''}" data-act="etv" data-v="TIDAK LULUS" aria-pressed="${ut === 'TIDAK LULUS'}">${ut === 'TIDAK LULUS' ? '☑' : '☐'} Tidak lulus</button></div></div><div class="ncol"><label><span>Nilai Ujian Praktek</span><input inputmode="decimal" data-nf="up" placeholder="Nilai" value="${esc(nilaiOf(h, p, 'up'))}" aria-label="Nilai Ujian Praktek ${esc(p.nama)}" autocomplete="off"></label>${semPic(k, ln) ? `<label><span>Nilai Seminar</span><input inputmode="decimal" data-nf="sm" placeholder="Nilai" value="${esc(nilaiOf(h, p, 'sm'))}" aria-label="Nilai Seminar ${esc(p.nama)}" autocomplete="off"></label>` : ''}</div></div>`; })() : ''}
      ${ln.hasil ? `<div class="kel"><button type="button" class="ckb${kv === 'lulus' ? ' on' : ''}" data-act="kel" data-v="lulus" aria-pressed="${kv === 'lulus'}">${kv === 'lulus' ? '☑' : '☐'} Lulus</button><button type="button" class="ckb bad${kv === 'tidak' ? ' on' : ''}" data-act="kel" data-v="tidak" aria-pressed="${kv === 'tidak'}">${kv === 'tidak' ? '☑' : '☐'} Tidak lulus</button></div>` : ''}`}</div>`;
  }).join('') : `<div class="empty">${ps.length ? 'Tidak ada nama yang cocok.' : 'Belum ada peserta di kegiatan ini.'}</div>`;
}
function renderAbs() {
  const kid = P.kid, k = KEGS[kid]; if (!k) return;
  const h = hOf(kid), days = absDays(k), d = days[P.day] || days[0] || '', q = P.q.trim().toLowerCase(), s = stat(kid, curKl(k));
  const peserta = pesKl(k), perlu = peserta.filter(p => perluHari(h, p, d, days, k));
  const sudah = perlu.filter(p => sudahTtd(h, p, d)).length;
  $('#absCount').innerHTML = `<div><b>${sudah}</b><small>Sudah TTD</small></div><div><b>${perlu.length - sudah}</b><small>Belum TTD</small></div><div><b>${s.remedial}</b><small>Remedial</small></div><div><b style="color:${s.batal ? 'var(--bad)' : 'inherit'}">${s.batal}</b><small>Cancel</small></div>`;
  const rows = urutKelas(k, peserta.filter(p => !q || p.nama.toLowerCase().includes(q) || String(p.instansi || '').toLowerCase().includes(q) || String(p.kelas || '').toLowerCase().includes(q)));
  $('#absList').innerHTML = rows.length ? rows.map(p => {
    const cx = isBatal(h, p), rm = isRem(h, p), g = h.hadir[p.id] && h.hadir[p.id][d], wb = !g && (webT(p, d) || xT(h, p.id, d)), luar = !hariPeserta(k, p).includes(d), lewat = !luar && rm && !perluHari(h, p, d, days, k);
    const st = cx ? 'Cancel' : rm ? 'Remedial' : 'Hadir', cls = cx ? ' cx' : rm ? ' rm' : '';
    return `<div class="arow${cls}" data-pid="${esc(p.id)}"><button type="button" class="stbtn${cx ? ' cx' : rm ? ' rm' : ''}" data-act="status" aria-label="Status ${esc(p.nama)}: ${st}. Ketuk untuk mengganti">${st}</button>
      <div class="who"><b>${esc(p.nama)}</b><small>${instKel(p)}</small></div>
      <div>${luar ? `<div class="sigbtn" style="border-style:solid;border-color:var(--line);font-size:11px;text-align:center;opacity:.8">Bukan hari alat ini</div>` : lewat ? `<div class="sigbtn" style="border-style:solid;border-color:var(--line);font-size:11px;text-align:center;opacity:.8">Hanya hari terakhir</div>` : wb ? `<button type="button" class="sigbtn done" data-act="sig" style="font-size:12px;text-align:center" aria-label="Sudah tanda tangan (website / PIC lain): ${esc(p.nama)}. Ketuk untuk tanda tangan ulang">✔ Sudah TTD (${webT(p, d) ? 'website' : 'PIC lain'})</button>` : g ? `<button type="button" class="sigbtn done" data-act="sig" aria-label="Ganti tanda tangan ${esc(p.nama)}"><img src="${g}" alt="TTD ${esc(p.nama)}"></button>` : `<button type="button" class="sigbtn" data-act="sig">${I.pensm} Tanda tangan</button>`}</div></div>`;
  }).join('') : `<div class="empty">${peserta.length ? 'Tidak ada nama yang cocok.' : 'Belum ada peserta di kegiatan ini.'}</div>`;
}

/* ---------- bantalan tanda tangan ---------- */
let padApi = null;
function openPad(title, sub, onSave, existing) {
  const o = $('#ovl');
  o.innerHTML = `<div class="overlay"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div><b style="font-family:var(--f-display);font-size:17px">${esc(title)}</b><br><small>${esc(sub)}</small></div>
   <canvas class="pad" id="pad" aria-label="Area tanda tangan"></canvas><div class="hint" id="padHint">Tanda tangan di dalam kotak dengan jari.</div>
   <div class="row end"><button type="button" class="btn" data-act="padno">Batal</button><button type="button" class="btn" data-act="padclr">Hapus</button><button type="button" class="btn pri" data-act="padok">Simpan</button></div></div></div>`;
  const c = $('#pad'); c.width = 600; c.height = 240;
  const x = c.getContext('2d'); x.strokeStyle = '#14233a'; x.lineWidth = 5; x.lineCap = 'round'; x.lineJoin = 'round';
  let down = false, ink = false, lx = 0, ly = 0;
  if (existing) { const im = new Image(); im.onload = () => { x.drawImage(im, 0, 0, 600, 240); ink = true; }; im.src = existing; }
  const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * 600 / r.width, (e.clientY - r.top) * 240 / r.height]; };
  c.addEventListener('pointerdown', e => { down = true; c.setPointerCapture(e.pointerId); [lx, ly] = pos(e); x.beginPath(); x.arc(lx, ly, 2.4, 0, 7); x.fillStyle = '#14233a'; x.fill(); ink = true; });
  c.addEventListener('pointermove', e => { if (!down) return; const [nx, ny] = pos(e); x.beginPath(); x.moveTo(lx, ly); x.lineTo(nx, ny); x.stroke(); lx = nx; ly = ny; });
  const up = () => { down = false; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  const close = () => { $('#ovl').innerHTML = ''; padApi = null; };
  padApi = {
    clear() { x.clearRect(0, 0, 600, 240); ink = false; },
    ok() { if (!ink) { const hn = $('#padHint'); hn.textContent = 'Tanda tangan masih kosong.'; hn.className = 'err'; return; } const u = c.toDataURL('image/png'); close(); onSave(u); },
    no: close,
  };
}

/* ---------- foto: kamera langsung + watermark ---------- */
let POS = null;
const zonaOf = k => (k && k.zona) || 'WIB';
const pad2 = n => String(n).padStart(2, '0');
function wmLines(k, nama, pos, d, up) {
  const tgl = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  const jam = pad2(d.getHours()) + '.' + pad2(d.getMinutes()) + '.' + pad2(d.getSeconds());
  const lok = up ? 'Foto diunggah dari galeri HP' : pos ? `Lokasi (Maps): ${pos.lat.toFixed(6)}, ${pos.lng.toFixed(6)}${pos.acc ? ' (±' + Math.round(pos.acc) + ' m)' : ''}` : 'Lokasi (Maps): tidak tersedia';
  const tmp = [k.tempat, k.kota].map(x => String(x || '').trim()).filter((x, i, a) => x && a.indexOf(x) === i).join(', '); // nama tempat dari Input Kegiatan
  return [nama, k.nama, tmp ? `Tempat: ${tmp}` : '', lok, !k.id || tsEff(k.id) ? `${tgl} · ${jam} ${zonaOf(k)}` : ''].filter(Boolean); // tanggal & jam opsional per kegiatan (tsEff)
}
function stamp(x, w, h, lines) {
  const f = Math.max(14, Math.round(w / 40)), pad = Math.round(f * .55), gap = Math.round(f * .25), maxW = w - pad * 2;
  const rows = []; // pecah baris panjang (nama kegiatan / tempat) agar tidak terpotong
  lines.forEach((t, i) => {
    const fs = i === 0 ? Math.round(f * 1.25) : f; x.font = (i === 0 ? '700 ' : '') + fs + 'px Arial, sans-serif';
    let cur = ''; String(t).split(' ').forEach(wd => { const tr = cur ? cur + ' ' + wd : wd; if (cur && x.measureText(tr).width > maxW) { rows.push([cur, fs, i === 0]); cur = wd; } else cur = tr; });
    if (cur) rows.push([cur, fs, i === 0]);
  });
  const bh = pad * 2 + rows.reduce((a, r) => a + r[1] + gap, 0) - gap;
  x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, h - bh, w, bh); x.fillStyle = '#fff'; x.textBaseline = 'top';
  let y = h - bh + pad;
  rows.forEach(([t, fs, b]) => { x.font = (b ? '700 ' : '') + fs + 'px Arial, sans-serif'; x.fillText(t, pad, y, maxW); y += fs + gap; });
}
const tidyPos = p => ({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, t: Date.now() });
let JPEG_BERSIH = ''; // salinan foto TANPA watermark dari toJpeg terakhir (hanya bila diminta: dokumentasi harian hari terakhir -> Informasi Umum di beranda)
function toJpeg(src, sw, sh, k, nama, pos, ratio, rot, when, bersih) { // src: video/image/bitmap; ratio: potong tengah ke rasio lebar:tinggi (mis. 1.5 = 3:2, 16/9 = landscape; 0/false = tanpa potong); rot: putaran searah jarum jam (0/90/180/270) agar gambar tegak
  rot = rot || 0; ratio = ratio === true ? 1.5 : (+ratio || 0);
  const q = rot === 90 || rot === 270, uw = q ? sh : sw, uh = q ? sw : sh; // ukuran gambar setelah ditegakkan
  let cx = 0, cy = 0, cw = uw, ch = uh;
  if (ratio) { if (uw / uh > ratio) { cw = uh * ratio; cx = (uw - cw) / 2; } else { ch = uw / ratio; cy = (uh - ch) / 2; } }
  const s = Math.min(1, 1280 / Math.max(cw, ch)), w = Math.round(cw * s), h = Math.round(ch * s);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  // (sx,sy) pada sumber -> (ux,uy) pada gambar tegak -> kanvas = s*(u - c)
  if (rot === 90) x.setTransform(0, s, -s, 0, s * (sh - cx), -s * cy);
  else if (rot === 270) x.setTransform(0, -s, s, 0, -s * cx, s * (sw - cy));
  else if (rot === 180) x.setTransform(-s, 0, 0, -s, s * (sw - cx), s * (sh - cy));
  else x.setTransform(s, 0, 0, s, -s * cx, -s * cy);
  x.drawImage(src, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
  JPEG_BERSIH = bersih ? c.toDataURL('image/jpeg', .78) : '';
  stamp(x, w, h, wmLines(k, nama, pos, when || new Date(), !!when)); // watermark selalu di tepi bawah gambar yang sudah tegak
  return c.toDataURL('image/jpeg', .72);
}
async function prosesFoto(file, k, nama, pos, crop, up, bersih) { // cadangan bila kamera langsung tidak bisa dipakai: kamera bawaan HP
  let src, sw, sh, rev = null;
  try {
    if (window.createImageBitmap) { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); sw = src.width; sh = src.height; }
  } catch (e) { src = null; }
  if (!src) {
    rev = URL.createObjectURL(file);
    src = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = rev; });
    sw = src.naturalWidth || src.width; sh = src.naturalHeight || src.height;
  }
  try { return toJpeg(src, sw, sh, k, nama, up ? null : pos, sw >= sh ? LAND_RATIO : (crop ? 1.5 : 0), 0, up ? new Date(file.lastModified || Date.now()) : null, bersih); } finally { if (rev) URL.revokeObjectURL(rev); if (src.close) src.close(); }
}

let CAM = null;
/* Mode kamera: Portrait (bawaan) atau Landscape (pilih sendiri lewat tombol). Aplikasi terkunci tegak, jadi pada mode Landscape seluruh
   layar kamera diputar 90° mengikuti HP yang dipegang miring (kiri/kanan), pratinjau & foto ditegakkan, watermark ada di tepi bawah foto landscape. */
const CAMMODES = { p: 0, l: 270, r: 90 }; // putaran bingkai video (searah jarum jam) agar gambar tegak: HP diputar ke kiri -> 270°, ke kanan -> 90°
const getMode = () => { try { const m = localStorage.getItem('pic-cammode'); return m in CAMMODES ? m : 'p'; } catch (e) { return 'p'; } };
const setMode = m => { try { localStorage.setItem('pic-cammode', m); } catch (e) { } };
function uiLandscape() { return window.innerWidth > window.innerHeight; } // layar aplikasi sendiri sudah landscape (HP tidak terkunci): tidak perlu diputar
function camRot() { // putaran yang dikenakan pada bingkai video untuk foto & pratinjau
  if (!CAM || uiLandscape()) return 0;
  const v = $('#camV', CAM.el); if (v && v.videoWidth && v.videoWidth >= v.videoHeight) return 0; // bingkai sudah landscape: sudah mengikuti HP
  return CAMMODES[CAM.mode] || 0;
}
const LAND_RATIO = 16 / 9; // foto landscape selalu 16:9 (lebih luas)
function camLand() { return !!CAM && (CAM.mode !== 'p' || uiLandscape()); } // mode landscape dipilih, atau layar aplikasi sendiri sudah landscape
function camRatio() { return camLand() ? LAND_RATIO : (CAM && CAM.hari ? 1.5 : 0); } // rasio hasil foto: landscape 16:9, dokumentasi harian portrait 3:2, selain itu utuh
function camLayout() { // putar layar kamera sesuai mode, lalu atur video & watermark di dalamnya
  if (!CAM) return; const el = CAM.el, st = $('.camstage', el), v = $('#camV', el), wm = $('#camWm', el), cl = $('#camClip', el); if (!st || !v || !wm || !cl) return;
  const rot = camRot(); CAM.rot = rot;
  el.classList.toggle('land', !!rot);
  if (rot) { // kontainer penuh layar diputar: lebar = tinggi layar, tinggi = lebar layar
    const W = window.innerWidth, H = window.innerHeight;
    el.style.cssText = `inset:auto;left:0;top:0;width:${H}px;height:${W}px;transform-origin:0 0;transform:${rot === 270 ? `translateX(${W}px) rotate(90deg)` : `translateY(${H}px) rotate(-90deg)`}`;
  } else el.style.cssText = '';
  $$('[data-act=cammode]', el).forEach(b => b.classList.toggle('on', b.dataset.m === CAM.mode));
  const land = camLand();
  if (!land || !v.videoWidth) { cl.style.cssText = ''; v.style.cssText = ''; wm.style.cssText = ''; return; }
  // Mode landscape: pratinjau menampilkan persis area 16:9 yang akan difoto (bagian di luar area dipotong)
  const W = st.clientWidth, H = st.clientHeight, vw = v.videoWidth, vh = v.videoHeight, q = rot === 90 || rot === 270;
  const uw = q ? vh : vw, uh = q ? vw : vh; // ukuran gambar tegak
  const rw = Math.min(W, H * LAND_RATIO), rh = rw / LAND_RATIO; // area 16:9 di layar
  const sc = Math.max(rw / uw, rh / uh), dw = uw * sc, dh = uh * sc; // gambar tegak menutup area
  cl.style.cssText = `display:block;position:absolute;left:${(W - rw) / 2}px;top:${(H - rh) / 2}px;width:${rw}px;height:${rh}px;overflow:hidden`;
  const ew = q ? dh : dw, eh = q ? dw : dh; // ukuran elemen video sebelum diputar
  v.style.cssText = `position:absolute;left:50%;top:50%;width:${ew}px;height:${eh}px;max-width:none;object-fit:fill;transform:translate(-50%,-50%)${rot ? ` rotate(${rot === 90 ? 90 : -90}deg)` : ''}${v.classList.contains('mirror') ? ' scaleX(-1)' : ''}`;
  wm.style.cssText = `left:${(W - rw) / 2}px;right:auto;width:${rw}px;bottom:${(H - rh) / 2}px;font-size:${Math.max(11, Math.round(rw / 36))}px`;
}
window.addEventListener('resize', () => { if (CAM) camLayout(); });
function camClose() {
  if (!CAM) return;
  try { CAM.stream && CAM.stream.getTracks().forEach(t => t.stop()); } catch (e) { }
  try { if (CAM.watch != null) navigator.geolocation.clearWatch(CAM.watch); } catch (e) { }
  clearInterval(CAM.tick); clearTimeout(CAM.wait);
  CAM.el.remove(); CAM = null;
}
function camStatus() {
  if (!CAM) return;
  const st = $('#camSt', CAM.el), sh = $('#camShot', CAM.el);
  let txt, ok = true;
  if (CAM.pos) txt = `Lokasi terkunci (±${Math.round(CAM.pos.acc || 0)} m)`;
  else if (CAM.perm === 'denied') txt = 'Lokasi DIBLOKIR di pengaturan situs Chrome untuk ruangk3.com. Buka Chrome > ⋮ > Setelan > Setelan situs > Lokasi > ruangk3.com > Izinkan';
  else if (CAM.locErr === 'denied') txt = 'Izin Lokasi ditolak. Aktifkan Lokasi untuk Portal PIC di Pengaturan HP > Aplikasi > Portal PIC > Izin';
  else if (CAM.locErr === 'off') txt = 'Lokasi/GPS HP mati atau tidak tersedia. Nyalakan Lokasi di HP lalu ketuk Ulangi lokasi';
  else if (CAM.waited) txt = 'Lokasi belum didapat. Ketuk Ulangi lokasi (coba di tempat terbuka)';
  else { txt = 'Mencari lokasi…'; ok = false; }
  st.textContent = txt; st.className = CAM.pos ? 'ok' : (CAM.waited || CAM.locErr ? 'bad' : '');
  const dg = $('#camDiag', CAM.el); if (dg) dg.textContent = `diagnosa: izin situs=${CAM.perm || '?'} · kode=${CAM.code == null ? '-' : CAM.code}${CAM.msg ? ' · ' + CAM.msg : ''} · v6`;
  const lb = $('#camLoc', CAM.el); if (lb) lb.hidden = !!CAM.pos || !(CAM.waited || CAM.locErr);
  sh.disabled = !(ok && CAM.live && !CAM.review);
}
function camWm() {
  if (!CAM) return;
  $('#camWm', CAM.el).innerHTML = wmLines(CAM.k, CAM.nama, CAM.pos, new Date()).map((t, i) => i === 0 ? `<b>${esc(t)}</b>` : `<span>${esc(t)}</span>`).join('');
}
async function camStart() {
  const v = $('#camV', CAM.el); CAM.live = false; camStatus();
  try { CAM.stream && CAM.stream.getTracks().forEach(t => t.stop()); } catch (e) { }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return camFallback('Kamera langsung tidak didukung di perangkat ini.');
  try {
    CAM.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: CAM.facing }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    v.srcObject = CAM.stream; v.classList.toggle('mirror', CAM.facing === 'user');
    v.onloadedmetadata = camLayout; v.onresize = camLayout;
    await v.play(); CAM.live = true; camStatus(); camLayout();
  } catch (e) {
    const n = (e && e.name) || '';
    camFallback(/NotAllowed|Security/.test(n) ? 'Izin kamera ditolak. Aktifkan izin Kamera untuk Portal PIC di pengaturan HP, lalu coba lagi.' : /NotFound|Overconstrained/.test(n) ? 'Kamera tidak ditemukan di perangkat ini.' : 'Kamera tidak bisa dibuka (' + (n || 'kesalahan') + '). Tutup aplikasi lain yang memakai kamera lalu coba lagi.');
  }
}
function camFallback(msg) {
  if (!CAM) return;
  const b = $('#camFb', CAM.el); b.hidden = false;
  b.innerHTML = `<p>${esc(msg)}</p><div class="row" style="justify-content:center"><button type="button" class="btn" data-act="camretry">Coba lagi</button><label class="btn pri filebtn">Pakai kamera bawaan HP<input type="file" accept="image/*" capture="environment" id="camFile"></label></div><small>Foto dari kamera bawaan tetap diberi watermark yang sama.</small>`;
  CAM.live = false; camStatus();
}
function openCam(kid, pid, slot, hari) {
  const k0 = KEGS[kid], p = hari ? { nama: '' } : (k0 && k0.peserta.find(x => x.id === pid)); if (!k0 || !p) return;
  const k = (!hari && papaOf(k0) && p.kelas) ? { ...k0, nama: `${k0.nama} – ${p.kelas}` } : k0; // foto peserta PAPA: nama alat ikut di watermark
  const judul = hari ? `Dokumentasi Day ${(k.tgl || []).indexOf(hari) + 1} · ${tglPendek(hari)}` : `${p.nama}${fotoN(k, p) > 1 ? ' · ' + fotoLbl(slot, fotoN(k, p)) : ''}`;
  camClose();
  const el = document.createElement('div'); el.className = 'cam'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Kamera dokumentasi');
  el.innerHTML = `<div class="camtop"><button type="button" class="btn sm" data-act="camx">✕ Tutup</button><div class="camsel"><b>${esc(judul)}</b><span id="camSt"></span><button type="button" class="btn sm" id="camLoc" data-act="camloc" hidden>Ulangi lokasi</button><small id="camDiag" style="opacity:.7;font-size:10.5px"></small></div><button type="button" class="btn sm" data-act="camflip" aria-label="Balik kamera depan/belakang">⟲ Balik</button></div>
    <div class="camrot" role="group" aria-label="Arah foto"><button type="button" data-act="cammode" data-m="p">Portrait<small>HP tegak</small></button><button type="button" data-act="cammode" data-m="l" aria-label="Landscape, HP diputar ke kiri">Landscape ◀<small>putar HP ke kiri</small></button><button type="button" data-act="cammode" data-m="r" aria-label="Landscape, HP diputar ke kanan">Landscape ▶<small>putar HP ke kanan</small></button></div>
    <div class="camstage"><div id="camClip" class="camclip"><video id="camV" playsinline muted autoplay></video></div><img id="camImg" alt="Hasil foto" hidden><div id="camWm" class="camwm"></div><div id="camFb" class="camfb" hidden></div></div>
    <div class="cambar"><div id="camLive"><button type="button" class="shutter" id="camShot" data-act="camshot" aria-label="Ambil foto" disabled></button></div>
    <div id="camRev" class="row" style="justify-content:center;gap:12px" hidden><button type="button" class="btn" data-act="camretake">Ulangi</button><button type="button" class="btn pri" data-act="camuse">Pakai foto</button></div></div>`;
  document.body.appendChild(el);
  CAM = { el, mode: getMode(), kid, pid, k, hari: hari || '', slot: FOTO_KEYS.includes(slot) ? slot : 'foto', nama: p.nama, facing: 'environment', stream: null, live: false, review: null, pos: (POS && Date.now() - POS.t < 120000) ? POS : null, locErr: '', waited: false, watch: null };
  camLocStart();
  CAM.tick = setInterval(() => { camWm(); camLayout(); }, 1000); camWm(); camStatus(); camStart(); camLayout();
}
function camLocStart() { // dua jalur: lokasi cepat (jaringan/Wi-Fi, berfungsi di dalam ruangan) + GPS akurat yang menyusul
  if (!CAM) return;
  const c = CAM;
  try { if (c.watch != null) navigator.geolocation.clearWatch(c.watch); } catch (e) { }
  clearTimeout(c.wait); c.watch = null; c.waited = false; c.locErr = '';
  if (!navigator.geolocation) { c.locErr = 'off'; camStatus(); return; }
  const ok = g => { if (CAM !== c) return; const n = tidyPos(g); if (!c.pos || (n.acc || 1e9) <= (c.pos.acc || 1e9) + 5 || Date.now() - c.pos.t > 60000) { c.pos = POS = n; } c.locErr = ''; camStatus(); camWm(); };
  const bad = er => { if (CAM !== c) return; c.code = er && er.code; c.msg = String((er && er.message) || '').slice(0, 60); if (er && er.code === 1) c.locErr = 'denied'; else if (!c.pos) c.locErr = c.locErr || 'off'; camStatus(); };
  try { if (navigator.permissions && navigator.permissions.query) navigator.permissions.query({ name: 'geolocation' }).then(r => { if (CAM !== c) return; c.perm = r.state; camStatus(); r.onchange = () => { if (CAM === c) { c.perm = r.state; camStatus(); } }; }).catch(() => { }); } catch (e) { }
  try { navigator.geolocation.getCurrentPosition(ok, bad, { enableHighAccuracy: false, maximumAge: 300000, timeout: 12000 }); } catch (e) { bad(e); }
  try { c.watch = navigator.geolocation.watchPosition(ok, bad, { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 }); } catch (e) { bad(e); }
  c.wait = setTimeout(() => { if (CAM === c) { c.waited = true; camStatus(); } }, 10000);
  camStatus();
}
function camShot() {
  const v = $('#camV', CAM.el); if (!v.videoWidth) return;
  const url = toJpeg(v, v.videoWidth, v.videoHeight, CAM.k, CAM.nama, CAM.pos, camRatio(), camRot(), null, hariAkhir(CAM.k, CAM.hari));
  CAM.bersih = JPEG_BERSIH;
  if (!CAM.pos) toast('Foto ini belum memuat lokasi. Tekan Ulangi setelah lokasi terkunci.');
  CAM.review = url; v.pause();
  const im = $('#camImg', CAM.el); im.src = url; im.hidden = false; v.hidden = true; $('#camWm', CAM.el).hidden = true;
  $('#camLive', CAM.el).hidden = true; $('#camRev', CAM.el).hidden = false;
}
function camRetake() {
  CAM.review = null; const v = $('#camV', CAM.el); v.hidden = false; v.play().catch(() => { });
  $('#camImg', CAM.el).hidden = true; $('#camWm', CAM.el).hidden = false; $('#camLive', CAM.el).hidden = false; $('#camRev', CAM.el).hidden = true; camStatus(); camLayout();
}
function camSave(url) {
  const { kid, pid, slot, hari } = CAM, h = hOf(kid);
  if (hari) { const f = { i: Date.now().toString(36), u: url }; if (url === CAM.review && CAM.bersih) f.c = CAM.bersih; else if (url !== CAM.review && JPEG_BERSIH) f.c = JPEG_BERSIH; (h.hfoto[hari] = h.hfoto[hari] || []).push(f); logA(kid, 'fotoh', hari); camClose(); touch(kid); render(); toast('Foto tersimpan'); return; }
  h[slot][pid] = url; logA(kid, 'foto'); camClose(); touch(kid); render(); toast('Foto tersimpan');
}

/* ---------- aksi ---------- */

/* ---------- unggah foto dari galeri + pratinjau ---------- */
async function uploadFoto(inp) {
  const kid = P.kid, k0 = kid && KEGS[kid], files = [...(inp.files || [])].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name || ''));
  const hari = inp.dataset.hari || '', pid = inp.dataset.pid || '', slot = FOTO_KEYS.includes(inp.dataset.slot) ? inp.dataset.slot : 'foto';
  inp.value = ''; UPL = 0;
  if (!k0 || !files.length) { if (k0) toast('Berkas bukan gambar. Pilih foto (JPG/PNG).'); return; }
  const p = hari ? { nama: '' } : k0.peserta.find(x => x.id === pid); if (!p) return;
  const k = (!hari && papaOf(k0) && p.kelas) ? { ...k0, nama: `${k0.nama} – ${p.kelas}` } : k0, h = hOf(kid);
  toast(files.length > 1 ? `Memproses ${files.length} foto…` : 'Memproses foto…');
  let n = 0, bad = 0;
  for (const f of (hari ? files : files.slice(0, 1))) {
    try {
      const url = await prosesFoto(f, k, p.nama, null, !!hari, true, hariAkhir(k, hari));
      if (hari) { const fe = { i: Date.now().toString(36) + (n++).toString(36), u: url }; if (JPEG_BERSIH) fe.c = JPEG_BERSIH; (h.hfoto[hari] = h.hfoto[hari] || []).push(fe); logA(kid, 'fotoh', hari); }
      else { h[slot][pid] = url; n++; logA(kid, 'foto'); }
    } catch (err) { bad++; }
  }
  if (n) { touch(kid); render(); }
  toast(n ? (n === 1 ? 'Foto diunggah' : `${n} foto diunggah`) + (bad ? `, ${bad} gagal dibaca` : '') : 'Foto tidak bisa dibaca. Coba pilih foto lain.');
}
let PV = null;
function pvKeys() { return $$('[data-pv]').map(el => el.dataset.pv).filter((x, i, a) => a.indexOf(x) === i); }
function pvInfo(key) { // judul + gambar (bila ada di HP ini)
  const [t, a, b] = key.split('|'), kid = P.kid, k = KEGS[kid], h = hOf(kid);
  if (t === 'x') { const x = xmPlan(kid).find(y => y.key === a), m = /^d_(\d{4}-\d{2}-\d{2})_/.exec(a), i = m ? ((k && k.tgl) || []).indexOf(m[1]) : -1; const w = !x && /^wd_(\d{4}-\d{2}-\d{2})_/.exec(a), j = w ? ((k && k.tgl) || []).indexOf(w[1]) : i; return { src: xmGet(kid, a) || wmGet(kid, a), cap: `Dokumentasi${j >= 0 ? ' Day ' + (j + 1) + ' · ' + tglPendek((m || w)[1]) : ''}${x ? ' · oleh ' + x.nama : w ? ' · dari website' : ''}`, remoteKey: w ? '' : a }; }
  if (t === 's') { const [pid, d, ses] = a.split('~'), p = k && k.peserta.find(x => x.id === pid), i = ((k && k.tgl) || []).indexOf(d); return { src: (SFD[kid] || {})[a] || '', cap: `${p ? p.nama : 'Peserta'} · Selfie ${SFSES[ses] || ses}${i >= 0 ? ' · Day ' + (i + 1) + ' · ' + tglPendek(d) : ''}`, remoteSf: a, sfKey: a }; }
  if (t === 'd') { const f = (h.hfoto[a] || []).find(x => String(x.i) === b), i = ((k && k.tgl) || []).indexOf(a); return { src: f ? f.u : '', cap: `Dokumentasi Day ${i + 1} · ${tglPendek(a)} · oleh Anda` }; }
  const p = k && k.peserta.find(x => x.id === a), xk = fMk(b) + a, own = (h[b] && h[b][a]) || '', xi = !own && xmPlan(kid).find(y => y.key === xk);
  return { src: own || xmGet(kid, xk) || wmGet(kid, xk), cap: `${p ? p.nama : ''}${p && fotoN(k, p) > 1 ? ' · ' + fotoLbl(b, fotoN(k, p)) : ''}${xi ? ' · oleh ' + xi.nama : own ? ' · oleh Anda' : ''}`, remote: p ? { pid: a, slot: b } : null };
}
function pvClose() { if (PV) { PV.el.remove(); PV = null; } }
async function pvShow(i) {
  if (!PV) return; PV.i = (i + PV.keys.length) % PV.keys.length; const key = PV.keys[PV.i], inf = pvInfo(key), el = PV.el, mine = ++PV.seq;
  $('#pvCap', el).textContent = inf.cap; $('#pvN', el).textContent = `${PV.i + 1}/${PV.keys.length}`;
  const im = $('#pvImg', el), msg = $('#pvMsg', el); im.classList.remove('z'); im.hidden = true; msg.hidden = true;
  $('#pvPrev', el).hidden = $('#pvNext', el).hidden = PV.keys.length < 2;
  let src = inf.src; const dl = $('#pvDel', el); if (dl) dl.hidden = !inf.sfKey;
  if (!src && inf.remoteSf && fbOk() && window.PicFB.selfieOne && online()) { msg.hidden = false; msg.textContent = 'Memuat selfie…'; try { src = await window.PicFB.selfieOne(P.kid, inf.remoteSf); } catch (e) { src = ''; } if (!PV || PV.seq !== mine) return; if (src && typeof src === 'string') { (SFD[P.kid] = SFD[P.kid] || {})[inf.remoteSf] = src; } }
  if (!src && (inf.remote || inf.remoteKey) && fbOk() && window.PicFB.mediaOne && online()) { // foto dari akun PIC lain: ambil dari server
    msg.hidden = false; msg.textContent = 'Memuat foto…';
    try { src = await window.PicFB.mediaOne(P.kid, inf.remoteKey || (fMk(inf.remote.slot) + inf.remote.pid)); } catch (e) { src = ''; }
    if (!PV || PV.seq !== mine) return;
  }
  if (src && typeof src === 'string') { im.src = src; im.hidden = false; msg.hidden = true; }
  else { msg.hidden = false; msg.textContent = inf.remote ? 'Foto ini ada di website / akun PIC lain dan tidak bisa ditampilkan di sini (sudah tercatat lengkap di laporan).' : 'Foto tidak ditemukan.'; }
}
function pvOpen(key) {
  pvClose(); const keys = pvKeys(), i = Math.max(0, keys.indexOf(key));
  const el = document.createElement('div'); el.className = 'pv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Pratinjau foto');
  el.innerHTML = `<div class="pvtop"><button type="button" class="btn sm" data-act="pvx">✕ Tutup</button><b id="pvCap"></b><span id="pvN"></span></div><div class="pvstage"><button type="button" class="pvnav" id="pvPrev" data-act="pvprev" aria-label="Foto sebelumnya">‹</button><div class="pvbox"><img id="pvImg" alt="Pratinjau foto" hidden><p id="pvMsg" hidden></p></div><button type="button" class="pvnav" id="pvNext" data-act="pvnext" aria-label="Foto berikutnya">›</button></div><div class="pvact"><button type="button" class="btn sm bad" id="pvDel" data-act="pvdel" hidden>🗑 Hapus selfie ini</button></div><small class="pvhint">Ketuk foto untuk zoom · geser kiri/kanan untuk foto lain</small>`;
  document.body.appendChild(el); PV = { el, keys, i, seq: 0, x0: null };
  el.addEventListener('touchstart', ev => { PV.x0 = ev.touches.length === 1 ? ev.touches[0].clientX : null; }, { passive: true });
  el.addEventListener('touchend', ev => { if (PV && PV.x0 != null && !$('#pvImg', el).classList.contains('z')) { const dx = ev.changedTouches[0].clientX - PV.x0; if (Math.abs(dx) > 60) pvShow(PV.i + (dx < 0 ? 1 : -1)); } if (PV) PV.x0 = null; }, { passive: true });
  $('#pvImg', el).addEventListener('click', ev => { ev.currentTarget.classList.toggle('z'); });
  pvShow(i);
}
document.addEventListener('keydown', e => { if (!PV) return; if (e.key === 'Escape') pvClose(); else if (e.key === 'ArrowRight') pvShow(PV.i + 1); else if (e.key === 'ArrowLeft') pvShow(PV.i - 1); });
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-up-l]')) UPL = Date.now() + 180000; }, true); // pemilih berkas dibuka
window.addEventListener('focus', () => setTimeout(() => { if (UPL) UPL = Math.min(UPL, Date.now() + 4000); }, 0)); // pemilih tertutup (dipilih / dibatalkan): sisakan beberapa detik untuk menerima berkas
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, kid = P.kid, k = kid && KEGS[kid];
  if (a === 'tscek' && k) { const h = hOf(kid); h.tsOff = !b.checked; h.tsT = nowS(); touch(kid); if (h.fshared) fotoPublish(kid).catch(() => { }); render(); return; }
  if (a === 'nkcek' && k) { const h = hOf(kid), v = !!b.checked; h.nk = v; h.nkT = nowS(); logA(kid, v ? 'nk1' : 'nk0'); touch(kid); render(); return; }
  if (a === 'selesai' && k) { const c = lapCek(kid); if (!c.all) { toast('Belum bisa: Pratinjau Laporan baru ' + c.pct + '%. Tombol Selesai aktif setelah 100%.'); return; } if (!nkEff(kid)) { toast('Centang dulu "Nilai praktek sudah dikirim ke evaluator" di bawah tombol Selesai.'); return; } if (!confirm('Pratinjau Laporan sudah 100%.\n\nTandai kegiatan ini SELESAI dan sembunyikan dari daftar? (bisa dibuka lagi)\n\nSetelah itu WhatsApp akan terbuka untuk mengirim pemberitahuan selesai.')) return; setSelesai(kid, true); render(); toast('Kegiatan ditandai selesai. Laporan lengkap — tombol Download Laporan sudah aktif di bawah.'); waSelesai(kid); setTimeout(() => { const e = $('.dlbox'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'center' }); }, 150); return; }
  if (a === 'bukalagi') { const id = b.dataset.id; setSelesai(id, false); render(); toast('Kegiatan dibuka lagi.'); return; }
  if (a === 'showdone') { P.showDone = !P.showDone; render(); return; }
  if (a === 'sync') { if (!online()) toast('Belum ada sinyal. Data aman di HP dan dikirim otomatis nanti.'); else { const e0 = syncErr; syncErr = ''; sync(); pull(true); toast(e0 ? 'Mengirim ulang. Kendala sebelumnya: ' + e0 : 'Memeriksa dan mengirim data…'); } }
  else if (a === 'ingopen') { INGHTML = ''; $('#ovl').innerHTML = ''; if (b.dataset.sel) setTimeout(() => { const e = $('[data-act=selesai]'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'center' }); }, 250); P.kid = b.dataset.id; P.kl = null; P.from = null; P.lapOpen = {}; P.wd = null; P.wk = -1; P.sd = 0; P.screen = 'keg'; const ds = ((KEGS[P.kid] || {}).tgl || []), t = ds.indexOf(todayIso()); P.day = t >= 0 ? t : 0; P.q = ''; render(); }
  else if (a === 'open') { P.kid = b.dataset.id; P.kl = null; P.from = null; P.lapOpen = {}; P.wd = null; P.wk = -1; P.sd = 0; P.screen = 'keg'; const ds = (KEGS[P.kid].tgl || []), t = ds.indexOf(todayIso()); P.day = t >= 0 ? t : 0; P.q = ''; render(); nilaiPull(P.kid).catch(() => { }); }
  else if (a === 'back') { // dari layar per alat (abs/dok/nil/nar) kembali ke menu alat; dari menu alat ke daftar alat
    if (P.from === 'lap' && P.screen !== 'lap') { P.screen = 'lap'; P.kl = null; P.from = null; }
    else if (P.screen === 'lap' || P.screen === 'wrd') { P.screen = 'keg'; P.kl = null; P.from = null; }
    else if (P.screen === 'keg') P.screen = 'home';
    else if (P.screen === 'alat') { P.screen = 'keg'; P.kl = null; }
    else if (k && papaOf(k) && P.kl != null && ['abs', 'dok', 'nil', 'nar'].includes(P.screen)) P.screen = 'alat';
    else P.screen = 'keg';
    P.q = ''; render();
  }
  else if ((a === 'tpshare' || a === 'tpcopy' || a === 'tpdshare' || a === 'tpdcopy') && k) ttdpShare(b, a, k, kid);
  else if (a === 'nlcopy' || a === 'nlcopysm') { const inp = $(a === 'nlcopy' ? '#nlLink' : '#nlLinkSm'), t = inp.value; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(a === 'nlcopy' ? 'Link Nilai Praktek disalin' : 'Link Nilai Seminar disalin'), () => { inp.select(); toast('Tahan lalu pilih Salin'); }); }
  else if (a === 'nlshare' || a === 'nlsharesm') { const smL = a === 'nlsharesm', t = $(smL ? '#nlLinkSm' : '#nlLink').value, msg = `Input ${smL ? 'Nilai Seminar' : 'Nilai Praktek'} peserta ${k ? k.nama : 'kegiatan'}: ${t}`; if (navigator.share) navigator.share({ title: 'Input Nilai Peserta', text: msg, url: t }).catch(() => { }); else window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank'); }
  else if (a === 'nlreload') { if (!online()) toast('Belum ada sinyal.'); else nilaiPull(kid, true).then(n => { toast(n ? n + ' nilai baru diambil.' : 'Belum ada nilai baru.'); }); }
  else if (a === 'sfcopy') { const t = $('#sfLink').value; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Link disalin'), () => { $('#sfLink').select(); toast('Tahan lalu pilih Salin'); }); }
  else if (a === 'sfdcopy') { const t = $('#sfLinkD').value; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Link darurat disalin'), () => { $('#sfLinkD').select(); toast('Tahan lalu pilih Salin'); }); }
  else if (a === 'sfdshare') { const t = $('#sfLinkD').value, msg = `Link DARURAT absen selfie (untuk yang belum selfie) ${k ? k.nama : 'kegiatan'}: ${t}`; if (navigator.share) navigator.share({ title: 'Absen Selfie Darurat', text: msg, url: t }).catch(() => { }); else window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank'); }
  else if (a === 'sfshare') { const t = $('#sfLink').value, msg = `Absen selfie ${k ? k.nama : 'kegiatan'}: ${t}`; if (navigator.share) navigator.share({ title: 'Absen Selfie', text: msg, url: t }).catch(() => { }); else window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank'); }
  else if (a === 'ftcopy') { const t = $('#ftLink').value; copyText(t).then(() => toast('Link disalin'), () => { $('#ftLink').select(); toast('Tahan lalu pilih Salin'); }); }
  else if (a === 'ftshare') { const t = $('#ftLink').value, msg = `Upload foto dokumentasi ${k ? k.nama : 'kegiatan'} (hanya bisa pada tanggal kegiatan): ${t}`; if (navigator.share) navigator.share({ title: 'Upload Foto Dokumentasi', text: msg, url: t }).catch(() => { }); else window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank'); }
  else if (a === 'ftpull' && k) { if (!fbOk() || !online()) { toast('Butuh internet dan login.'); return; } toast('Memeriksa foto masuk…'); (window.PicFB.fotoStAll ? window.PicFB.fotoStAll() : Promise.resolve(FOTOST)).then(st => fotoGot(st)).then(n => { toast(n ? `${n} foto masuk` : 'Belum ada foto baru'); render(); }).catch(e => toast('Gagal memeriksa. ' + friendlyErr(e))); }
  else if (a === 'alat') { P.kl = b.dataset.kl; P.screen = 'alat'; P.q = ''; render(); }
  else if (a === 'go') { P.screen = b.dataset.to; P.q = ''; P.from = null; render(); if (P.screen === 'ftl' && kid) fotoOpen(kid); if (P.screen === 'nlk' && kid) nilaiPubPic(kid); }
  else if (a === 'wrdgo' && k) { P.screen = 'wrd'; P.from = 'lap'; P.kl = null; render(); }
  else if (a === 'wtab') { P.wd = b.dataset.d; render(); }
  else if (a === 'wgrp') { P.wk = +b.dataset.i; render(); }
  else if (a === 'wz') { P.wz = P.wz === 'full' ? 'fit' : 'full'; render(); }
  else if ((a === 'ttnshare' || a === 'ttncopy') && k) ttnShare(b, a, k, kid);
  else if (a === 'lapt') { P.lapOpen = P.lapOpen || {}; P.lapOpen[b.dataset.s] = !P.lapOpen[b.dataset.s]; render(); }
  else if (a === 'lapgo' && k) { P.kl = b.hasAttribute('data-kl') ? b.dataset.kl : null; P.screen = b.dataset.to; P.from = 'lap'; P.q = ''; P.day = 0; render(); }
  else if (a === 'logout') doLogout(false);
  else if (a === 'logoutforce') { doLogout(true); }
  else if (a === 'pw') askPw();
  else if (a === 'pwok') savePw();
  else if (a === 'upd') { if (!online()) toast('Belum ada sinyal.'); else if (window.__picCek) { toast('Memeriksa pembaruan…'); window.__picCek(true); } }
  else if (a === 'refresh') { if (!online()) toast('Belum ada sinyal.'); else { pull(true).then(() => toast('Daftar kegiatan diperbarui.')); } }
  else if (a === 'day') { P.day = +b.dataset.i; render(); }
  else if (a === 'status' && k) {
    const pid = b.closest('.arow').dataset.pid, p = (k.peserta || []).find(x => x.id === pid), h = hOf(kid); if (!p) return;
    const cur = isBatal(h, p) ? 'cx' : isRem(h, p) ? 'rm' : '', nxt = cur === '' ? 'rm' : cur === 'rm' ? 'cx' : ''; // Hadir -> Remedial -> Cancel -> Hadir
    h.batal[pid] = nxt === 'cx'; h.remedial[pid] = nxt === 'rm'; // false eksplisit = mencabut tanda dari admin
    touch(kid); renderAbs();
    toast(nxt === 'cx' ? 'Ditandai Cancel (baris merah)' : nxt === 'rm' ? 'Ditandai Remedial (baris kuning, TTD hanya hari terakhir)' : 'Dikembalikan ke Hadir');
  }
  else if (a === 'sig' && k) {
    const pid = b.closest('.arow').dataset.pid, p = k.peserta.find(x => x.id === pid), d = (k.tgl || [])[P.day] || (k.tgl || [])[0], h = hOf(kid);
    openPad('Tanda tangan peserta', `${p.nama} · ${d ? tglPanjang(d) : ''}`, u => { h.hadir[pid] = h.hadir[pid] || {}; h.hadir[pid][d] = u; logA(kid, 'ttd', d); touch(kid); renderAbs(); }, h.hadir[pid] && h.hadir[pid][d]);
  }
  else if (a === 'ttdpic' && k) { const h = hOf(kid); openPad('TTD PIC', `${ME.nama} · ${k.nama}`, u => { h.ttdPic = u; h.ttdPicNama = ME.nama; logA(kid, 'ttdpic'); touch(kid); render(); }, h.ttdPic); }
  else if (a === 'foto' && k) openCam(kid, b.dataset.pid, b.dataset.slot);
  else if (a === 'hfoto' && k) openCam(kid, null, null, b.dataset.d);
  else if (a === 'hdel' && k) { const d = b.closest('.card2').dataset.day, h = hOf(kid), id = b.dataset.i; h.hfoto[d] = (h.hfoto[d] || []).filter(f => f.i !== id); if (!h.hfoto[d].length) delete h.hfoto[d]; const key = `d_${d}_${me4()}_${id}`; delete h.sent[key]; if (!h.gone.includes(key)) h.gone.push(key); touch(kid); render(); }
  else if (a === 'kel' && k) {
    const row = b.closest('.nrow'), pid = row.dataset.pid, h = hOf(kid), p = (k.peserta || []).find(x => x.id === pid); if (!p) return;
    const cur = kelOf(h, p); h.kel[pid] = cur === b.dataset.v ? '' : b.dataset.v; touch(kid); renderNil();
  }
  else if ((a === 'dlall' || a === 'dlnil') && k) { unduhLaporan(kid, a === 'dlall' ? 'semua' : 'nilai'); }
  else if (a === 'etv' && k) { // Nilai Ujian Teori (= Evaluasi Teori): pilih Lulus / Tidak lulus (ketuk lagi = kosongkan); nilai angka tetap bisa diketik manual
    const row = b.closest('.nrow'), pid = row.dataset.pid, h = hOf(kid), p = (k.peserta || []).find(x => x.id === pid); if (!p) return;
    const cur = nilaiOf(h, p, 'ut'); (h.nilai[pid] = h.nilai[pid] || {}).ut = cur === b.dataset.v ? '' : b.dataset.v; logA(kid, 'nilai'); touch(kid); renderNil();
  }
  else if (a === 'allulus' && k) { const h = hOf(kid); let n = 0; pesKl(k).forEach(p => { if (!isBatal(h, p) && !kelOf(h, p)) { h.kel[p.id] = 'lulus'; n++; } }); if (n) touch(kid); renderNil(); toast(n ? n + ' peserta ditandai Lulus' : 'Semua peserta sudah terisi'); }
  else if (a === 'nsig' && k) { const h = hOf(kid), n = b.dataset.n, ln = LAPK(k), nm = lapNama(h, k, 's' + n, 'nama'); openPad('Tanda tangan penandatangan', `${nm || (ln['s' + n + 'jab'] || '').replace(/\n/g, ' ')} · ${k.nama}`, u => { h['n' + n] = u; delete h.sent['n' + n]; touch(kid); render(); }, h['n' + n]); }
  else if (a === 'nsigdel' && k) { const h = hOf(kid), n = b.dataset.n; h['n' + n] = ''; delete h.sent['n' + n]; h.gone.includes('n' + n) || h.gone.push('n' + n); touch(kid); render(); if (h.tnShared && h.tnShared[n]) naraReset(kid, 'ttn' + n, false); }
  else if (a === 'nrsig' && k) { const d = b.closest('.card2').dataset.day, h = hOf(kid), r = nrOf(h, k, d); openPad('Tanda tangan narasumber', `${r.nama || 'Narasumber'} · ${tglPanjang(nrDate(d))}`, u => { h.nrs[d] = u; delete h.sent['nr_' + d]; nrSet(h, k, d); logA(kid, 'nara', nrDate(d)); touch(kid); render(); }, h.nrs[d]); }
  else if (a === 'nradd' && k) { const d = b.dataset.d, pf = nrPfx(k), h = hOf(kid), ks = nrKeys(h, k, d, pf); if (ks.length >= NR_MAX) return; let n = 2; while (ks.includes(`${pf}${d}_${n}`) || nrOffOf(k, `${pf}${d}_${n}`)) n++; nrSet(h, k, `${pf}${d}_${n}`); touch(kid); render(); toast('Baris narasumber ditambahkan'); }
  else if (a === 'nrclr' && k) { const d = b.closest('.card2').dataset.day, h = hOf(kid); h.nr[d] = { kid: '', nama: '', nip: '', inst: '', mid: '', mtxt: '' }; if (h.nrs[d]) { h.nrs[d] = ''; delete h.sent['nr_' + d]; if (!h.gone.includes('nr_' + d)) h.gone.push('nr_' + d); } const wasShared = !!h.nshared[d]; delete h.nshared[d]; touch(kid); render(); if (wasShared) naraReset(kid, d, true); toast('Baris dikosongkan (tidak ikut dicetak)'); }
  else if (a === 'nrsigdel' && k) { const d = b.closest('.card2').dataset.day, h = hOf(kid); h.nrs[d] = ''; delete h.sent['nr_' + d]; if (!h.gone.includes('nr_' + d)) h.gone.push('nr_' + d); touch(kid); render(); naraReset(kid, d, false); }
  else if ((a === 'nrshare' || a === 'nrcopy') && k) naraShare(b, a, k, kid);
  else if (a === 'pv') pvOpen(b.dataset.pv);
  else if (a === 'pvx') pvClose();
  else if (a === 'pvdel' && PV) { const key = PV.keys[PV.i], inf = pvInfo(key); if (inf.sfKey) sfDelete(P.kid, inf.sfKey).then(ok => { if (ok) { pvClose(); render(); } }); }
  else if (a === 'sfdel' && k) { sfDelete(kid, b.dataset.key).then(ok => { if (ok) render(); }); }
  else if (a === 'sfday') { P.sd = +b.dataset.i || 0; render(); }
  else if (a === 'sfreload') { if (sfBusy) toast('Sedang memuat…'); else { if (!online()) toast('Belum ada sinyal.'); else { sfLoad(kid).then(ok => toast(ok ? 'Selfie diperbarui.' : 'Gagal memuat. Coba lagi.')); render(); } } }
  else if (a === 'pvprev') pvShow(PV.i - 1);
  else if (a === 'pvnext') pvShow(PV.i + 1);
  else if (a === 'camx') camClose();
  else if (a === 'camshot' && CAM) camShot();
  else if (a === 'camretake' && CAM) camRetake();
  else if (a === 'camuse' && CAM && CAM.review) camSave(CAM.review);
  else if (a === 'cammode' && CAM) { CAM.mode = b.dataset.m; setMode(CAM.mode); camLayout(); }
  else if (a === 'camflip' && CAM) { CAM.facing = CAM.facing === 'environment' ? 'user' : 'environment'; $('#camFb', CAM.el).hidden = true; camStart(); }
  else if (a === 'camloc' && CAM) camLocStart();
  else if (a === 'camretry' && CAM) { $('#camFb', CAM.el).hidden = true; camStart(); }
  else if (a === 'padno' && padApi) padApi.no();
  else if (a === 'padno') { INGHTML = ''; $('#ovl').innerHTML = ''; }
  else if (a === 'padclr' && padApi) padApi.clear();
  else if (a === 'padok' && padApi) padApi.ok();
});
document.addEventListener('change', async e => {
  const kid = P.kid, k = kid && KEGS[kid];
  if (e.target.dataset && e.target.dataset.up) { await uploadFoto(e.target); return; }
  if (e.target.tagName === 'SELECT' && e.target.dataset.mpilih && k) { const d = e.target.dataset.mpilih, v = e.target.value; if (!v) return; const h = hOf(kid); h.materi[d] = v; const inp = e.target.closest('.card2') && e.target.closest('.card2').querySelector('[data-materi]'); if (inp) inp.value = v; touch(kid); toast('Deskripsi dokumentasi disimpan'); return; }
  if (e.target.tagName === 'SELECT' && e.target.dataset.nr && k) { const d = e.target.closest('.card2').dataset.day, h = hOf(kid), r = nrSet(h, k, d); if (e.target.dataset.nr === 'kid') naraPilih(r, e.target.value); else materiPilih(r, e.target.value); touch(kid); render(); return; }
  if (e.target.id === 'camFile' && CAM) {
    const f = e.target.files[0]; if (!f) return;
    toast('Memproses foto…');
    try { const pos = CAM.pos || await new Promise(r => { if (!navigator.geolocation) return r(null); navigator.geolocation.getCurrentPosition(g => r(POS = tidyPos(g)), () => r(null), { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }); }); camSave(await prosesFoto(f, CAM.k, CAM.nama, pos, !!CAM.hari, false, hariAkhir(CAM.k, CAM.hari))); }
    catch (err) { toast('Foto tidak bisa dibaca. Coba ambil ulang.'); }
  }
});
document.addEventListener('input', e => {
  const t = e.target, kid = P.kid, k = kid && KEGS[kid];
  if (t.dataset && t.dataset.nf && k) { const pid = t.closest('.nrow').dataset.pid, h = hOf(kid); (h.nilai[pid] = h.nilai[pid] || {})[t.dataset.nf] = t.value.trim(); (h.nlT[pid] = h.nlT[pid] || {})[t.dataset.nf] = nowS(); logA(kid, 'nilai'); touch(kid); return; }
  if (t.dataset && t.dataset.nr && t.tagName !== 'SELECT' && k) { const d = t.closest('.card2').dataset.day, h = hOf(kid); nrSet(h, k, d)[t.dataset.nr] = t.value; touch(kid); return; }
  if (t.dataset && t.dataset.materi && k) { const h = hOf(kid); h.materi[t.dataset.materi] = t.value; touch(kid); return; }
  if (t.dataset && t.dataset.lap && k) { const h = hOf(kid), [w, f] = t.dataset.lap.split('.'); if (w === 'kota') h.lapN.nKota = t.value; else { h.lapN[w] = h.lapN[w] || {}; h.lapN[w][f] = t.value; } touch(kid); return; }
  if (e.target.id === 'nilQ') { P.q = e.target.value; renderNil(); return; }
  if (e.target.id === 'absQ') { P.q = e.target.value; renderAbs(); }
  else if (e.target.id === 'homeQ') { P.hq = e.target.value; const pos = e.target.selectionStart; render(); const el = $('#homeQ'); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (_) {} } }
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'fLogin') return; e.preventDefault();
  const u = $('#lUser').value.trim(), pw = $('#lPw').value;
  if (!u || !pw) { P.err = 'Isi username dan kata sandi.'; render(); return; }
  const btn = $('#bLogin'); btn.disabled = true; btn.textContent = 'Masuk…';
  try { await doLogin(u, pw); } catch (err) { P.err = (err && err.message) || 'Gagal masuk.'; render(); $('#lUser').value = u; }
});

/* ---------- jaringan ---------- */
window.addEventListener('online', () => { renderPill(); pull(); sync(); }); // pendengar Firebase tersambung lagi sendiri; unduh penuh hanya lewat tombol Sinkron / Muat ulang
window.addEventListener('offline', () => renderPill());
document.addEventListener('visibilitychange', () => { if (!document.hidden) { renderPill(); pull(); sync(); } }); // dulu pull(true) = seluruh dh_kegiatan diunduh tiap aplikasi dibuka kembali
/* Sinkron penuh terjadwal (sama dengan website, Pic.JADWAL_SINKRON di daftar-hadir/index.html): pada waktunya semua kegiatan diunduh ulang dan hasil akun ini dikirim ulang.
   HP yang mati / aplikasi tertutup saat jadwal tiba menjalankannya LANGSUNG begitu dibuka (sekali per jadwal per akun per HP). rev dinaikkan (bukan upd) agar website menggabung ulang tanpa mengubah urutan "terbaru menang". */
const JADWAL_SINKRON = [Date.UTC(2026, 10, 15, 21, 0)]; // 16 Nov 2026 06.00 WIT (= 05.00 WITA = 04.00 WIB)
let jdwT = 0, jdwJalan = false; const jdwDone = new Set();
async function jadwalSinkron() {
  clearTimeout(jdwT); if (!ME || !fbOk() || jdwJalan) return; const now = Date.now();
  for (const t of JADWAL_SINKRON) {
    if (t > now) { if (t - now < 864e5) jdwT = setTimeout(jadwalSinkron, t - now + 500); continue; }
    const k = 'sinkron-jadwal-' + t + '-' + ME.uid; if (now - t > 30 * 864e5 || jdwDone.has(k)) continue;
    if (await iGet(k)) { jdwDone.add(k); continue; }
    if (!online()) return; jdwJalan = true;
    try {
      toast('Sinkron penuh terjadwal: menyamakan absensi dengan website…');
      await pull(true);
      Object.keys(H).forEach(kid => { if (KEGS[kid]) { const h = H[kid]; h.rev = (h.rev || 0) + 1; h.dirty = true; saveH(kid); } });
      ttdpRepubAll(); clearTimeout(syncT); await sync();
      for (let i = 0; i < 120 && (syncing || pending()) && !syncErr; i++) { if (!syncing) await sync(); await new Promise(r => setTimeout(r, 1000)); }
      if (!pending() && !syncErr) { await iPut(k, Date.now()); jdwDone.add(k); toast('Sinkron penuh selesai. Data absensi sudah sama dengan website.'); }
      else jdwT = setTimeout(jadwalSinkron, 60e3); // belum tuntas (sinyal): coba lagi 1 menit
    } catch (e) { jdwT = setTimeout(jadwalSinkron, 60e3); } finally { jdwJalan = false; }
    return;
  }
}
setInterval(() => { if (ME && online()) { pull(); sync(); fotoTick(); jadwalSinkron(); if (P.kid && (P.screen === 'nlk' || P.screen === 'nil')) nilaiPull(P.kid).catch(() => { }); } }, 20000); // cadangan bila pendengar realtime putus
window.addEventListener('pic-fb-ready', () => { if (ME) { pull(); sync(); setTimeout(jadwalSinkron, 3000); } });

/* ---------- pembaruan aplikasi ----------
   Aplikasi (APK/PWA) membuka halaman dari ruangk3.com. Kode di bawah membandingkan berkas aplikasi dengan yang ada di server
   (saat dibuka, kembali aktif/online, dan tiap 1 menit). Bila ada versi baru -> muncul bar hijau "Perbarui" di atas layar.
   Setelah ditekan, aplikasi membersihkan simpanan lama lalu memuat ulang sendiri. Data di HP (IndexedDB) tidak ikut terhapus. */
(() => {
  const FILES = ['./index.html', './js/app.js', './js/wrd.js', './js/firebase.js', './sw.js'];
  let base = null, shown = false, checking = false, bekerja = false;
  const hash = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + ':' + t.length; };
  let serverVer = '';
  async function sig() {
    try { return (await Promise.all(FILES.map(async f => { const r = await fetch(f, { cache: 'no-cache' }); if (!r.ok) throw new Error('x'); const t = await r.text(); if (f === './js/app.js') { const m = /APP_VER = '([^']+)'/.exec(t); serverVer = m ? m[1] : ''; } return hash(t); }))).join('|'); }
    catch (e) { return null; }
  }
  async function muat() {
    if (bekerja) return; bekerja = true;
    const b = document.getElementById('picUpdBtn'); if (b) { b.disabled = true; b.textContent = 'Memperbarui…'; }
    try { if (pending()) await Promise.race([sync(), new Promise(r => setTimeout(r, 6000))]); } catch (e) { }
    try { await Promise.race([Promise.all(FILES.map(f => fetch(f, { cache: 'reload' }).then(r => r.text()))), new Promise(r => setTimeout(r, 8000))]); } catch (e) { } // segarkan simpanan HTTP
    try { if (window.caches) { const ks = await caches.keys(); await Promise.all(ks.filter(k => k.startsWith('pic-')).map(k => caches.delete(k))); } } catch (e) { }
    try { if (navigator.serviceWorker) { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(r => r.unregister())); } } catch (e) { }
    location.reload();
  }
  function bar() {
    if (shown) return; shown = true;
    const d = document.createElement('div'); d.id = 'picUpdBar';
    d.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99999;background:#14532d;color:#fff;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 10px;display:flex;gap:10px;align-items:center;font:600 14px system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.4)';
    d.innerHTML = '<span style="flex:1">Ada versi baru aplikasi.</span><button id="picUpdBtn" type="button" style="background:#fff;color:#14532d;border:0;border-radius:8px;padding:9px 16px;font:700 14px system-ui,sans-serif">Perbarui</button>';
    d.querySelector('button').onclick = muat; document.body.appendChild(d);
  }
  async function cek(manual) {
    if (checking || !navigator.onLine || (document.hidden && manual !== true)) return; checking = true;
    try {
      if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => { });
      const s = await sig(); if (!s) { if (manual === true) toast('Gagal memeriksa. Cek sinyal lalu coba lagi.'); return; }
      if (serverVer && serverVer !== APP_VER) { bar(); if (manual === true) toast('Ada versi baru. Tekan tombol hijau "Perbarui".'); return; }
      if (base === null) { base = s; if (manual === true) toast('Aplikasi sudah versi terbaru (' + APP_VER + ').'); return; }
      if (s === base) { if (manual === true) toast('Aplikasi sudah versi terbaru (' + APP_VER + ').'); return; }
      bar(); if (manual === true) toast('Ada versi baru. Tekan tombol hijau "Perbarui".');
    } finally { checking = false; }
  }
  window.__picCek = cek;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cek(); });
  window.addEventListener('online', cek); window.addEventListener('focus', cek);
  setInterval(cek, 60000);
  setTimeout(cek, 3000);
})();

if (navigator.webdriver) window.__picUji = { st: () => ({ mode: watchMode, ok: AKH.ok, kegs: Object.keys(KEGS).sort(), hk: hasilKids(), oh: Object.keys(OH).sort() }), oh: k => Object.keys(OH[k] || {}), buka: k => { P.kid = k; hasilAtur(); }, batal: (k, pid) => { const h = hOf(k); h.batal[pid] = !h.batal[pid]; touch(k); }, h: k => JSON.parse(JSON.stringify(H[k] || null)), dbg: () => ({ syncing, fb: fbOk(), on: online(), pend: pending(), syncErr }) }; // uji otomatis saja
/* ---------- mulai ---------- */
(async () => {
  const me = await iGet('me');
  if (me) {
    ME = me; KEGS = (await iGet('kegs')) || {};
    for (const kid of Object.keys(KEGS)) { const h = await iGet('h:' + kid); if (h) { H[kid] = { ...newH(), ...h }; nrGabung(H[kid], KEGS[kid]); if (H[kid].dirty) saveH(kid); } }
    P.screen = 'home';
  }
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  if (ME && window.PicFB) { await window.PicFB.ready; if (window.PicFB.uid() !== ME.uid) { /* sesi Firebase habis: data tetap bisa dipakai, kirim butuh login ulang */ syncErr = ''; } pull(); sync(); }
  if (ME) { clearTimeout(INGT); INGT = setTimeout(() => ingatkan(), 5000); } // pengingat kegiatan belum lengkap (juga saat dibuka tanpa sinyal)
})();
window.__pic = { get H() { return H; }, get KEGS() { return KEGS; }, sync, pull, pending };
})();
