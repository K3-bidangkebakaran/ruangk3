#!/usr/bin/env node
/* Membuat daftar-hadir/apps-script/WordServer.gs (penyusun berkas Word di SERVER / Apps Script) dari kode laporan website
   (daftar-hadir/index.html). Isi berkas Word buatan server = kode yang SAMA dengan website, jadi isi & tata letaknya ikut persis.
   Pakai:  node pic/tools/build-gs-word.js        (perlu paket "acorn")
   Jalankan ulang setiap kali kode laporan / Word di website berubah, lalu minta Adrian menempel ulang WordServer.gs di Apps Script.
   Perbedaan dengan website: foto TIDAK dikecilkan (server tidak punya kanvas), semua langkah dibuat sinkron. */
const fs = require('fs'), path = require('path');
let acorn; try { acorn = require('acorn'); } catch (e) { acorn = require('/opt/node-tools/node_modules/acorn'); }
const SRC = path.join(__dirname, '../../daftar-hadir/index.html'), OUT = path.join(__dirname, '../../daftar-hadir/apps-script/WordServer.gs');
const html = fs.readFileSync(SRC, 'utf8');
const i0 = html.lastIndexOf('<script>\n(() => {') + 9, i1 = html.lastIndexOf('</script>');
const code = html.slice(i0, i1), ast = acorn.parse(code, { ecmaVersion: 2022, sourceType: 'script' });
const body = ast.body[0].expression.callee.body.body;
const decl = new Map();
body.forEach(n => {
  if (n.type === 'FunctionDeclaration') decl.set(n.id.name, n);
  else if (n.type === 'VariableDeclaration') n.declarations.forEach(d => { if (d.id.type === 'Identifier') decl.set(d.id.name, n); });
});
const ids = (node, set) => { (function w(n) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(w); return; } if (n.type === 'Identifier') set.add(n.name); for (const k of Object.keys(n)) { if (k === 'type' || k === 'start' || k === 'end') continue; const v = n[k]; if (v && typeof v === 'object') w(v); } })(node); return set; };
// disediakan sendiri (bergantung pada halaman website)
const EXCL = new Set(['S', 'today', 'todayIso', 'orgLocked', 'measurer', 'measEl', 'Cloud', 'Pic', 'Ev', 'toast', '$', '$$']);
const ROOTS = ['skpKey', 'Word', 'kelasGroups', 'kelasFolder', 'normalize', 'hariList', 'hariPendek', 'fmtTglPendek', 'hariTanggal', 'waktu', 'lapTexts', 'LAP_QR', 'KOP_HEAD', 'KOP_FOOT', 'safeName', 'FOTO_KEYS', 'fnv', 'naraNew', 'lapDefault', 'kelasKey'];
const got = new Set(), stm = new Set(), q = [...ROOTS];
while (q.length) { const nm = q.pop(); if (got.has(nm) || !decl.has(nm) || EXCL.has(nm)) continue; got.add(nm); const n = decl.get(nm); stm.add(n); ids(n, new Set()).forEach(x => { if (decl.has(x) && !got.has(x) && !EXCL.has(x)) q.push(x); }); }
let parts = [...stm].sort((a, b) => a.start - b.start).map(n => code.slice(n.start, n.end));
// --- modul Word dibuat sinkron (server): foto tidak dikecilkan, data URL langsung dari Utilities ---
const ganti = (s, a, b, all) => { if (!s.includes(a)) throw new Error('Pola tidak ditemukan (kode Word di website berubah?): ' + a.slice(0, 70)); return all ? s.split(a).join(b) : s.replace(a, b); };
parts = parts.map(p => {
  if (!p.startsWith('const Word = (() => {')) return p;
  const k0 = p.indexOf('  async function kecil('), k1 = p.indexOf('  const toDataUrl = bytes =>'), k2 = p.indexOf('  const MIME =');
  if (k0 < 0 || k1 < 0 || k2 < 0) throw new Error('Struktur kecil/toDataUrl berubah');
  p = p.slice(0, k0) + '  function kecil(url) { return url; } // server: tanpa kanvas, foto dipakai apa adanya\n'
    + '  const toDataUrl = bytes => "data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64," + Utilities.base64Encode(Array.from(bytes, b => (b > 127 ? b - 256 : b)));\n' + p.slice(k2);
  p = ganti(p, 'async function lapFile(', 'function lapFile(');
  p = ganti(p, 'async function berkas(', 'function berkas(');
  p = ganti(p, 'async function gabung(', 'function gabung(');
  p = ganti(p, 'const add = async (key, name, bytes) =>', 'const add = (key, name, bytes) =>');
  p = ganti(p, 'await Promise.all(', '(', true);
  p = ganti(p, 'await ', '', true);
  if (/\basync\b|\bawait\b|new Promise|FileReader|new Image/.test(p)) throw new Error('Masih ada bagian async/DOM di modul Word');
  return p;
});
const all = parts.join('\n');
const bad = ['document.', 'window.', 'localStorage', 'indexedDB', 'navigator.'].filter(x => all.includes(x));
const out = `/* DIBUAT OTOMATIS oleh pic/tools/build-gs-word.js dari daftar-hadir/index.html — JANGAN diedit manual.
   Penyusun berkas Word (Daftar Hadir, Dokumentasi, Nilai, Lulus, Narasumber, Dokumentasi Harian, Selfie, Rundown) yang SAMA dengan website,
   dijalankan di Apps Script (dipanggil wordJalan_ di Code.gs) supaya berkas Word di Drive ikut diperbarui tanpa website dibuka.
   Berkas ini ditempel sebagai berkas skrip KEDUA ("WordServer") di proyek Apps Script Daftar Hadir. */
var WordGS = (function () {
"use strict";
function TextEncoder() {}
TextEncoder.prototype.encode = function (s) { const b = Utilities.newBlob(String(s)).getBytes(); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b[i] & 255; return u; };
function atob(s) { const b = Utilities.base64Decode(s); let r = ""; for (let i = 0; i < b.length; i += 8192) r += String.fromCharCode.apply(null, b.slice(i, i + 8192).map(x => x & 255)); return r; }
const S = null, today = Utilities.formatDate(new Date(), "Asia/Makassar", "yyyy-MM-dd"), todayIso = () => today, orgLocked = () => false;
${all}
return { Word, kelasGroups, kelasFolder, normalize, hariList, hariPendek, fmtTglPendek, hariTanggal, waktu, lapTexts, LAP_QR, KOP_HEAD, KOP_FOOT, safeName, FOTO_KEYS, fnv, kelasKey, skpKey };
})();
`;
fs.writeFileSync(OUT, out);
console.log('WordServer.gs:', Math.round(out.length / 1024) + ' KB;', got.size, 'deklarasi' + (bad.length ? '; PERINGATAN memakai: ' + bad.join(' ') : ''));
