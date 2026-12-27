/* DIBUAT OTOMATIS oleh pic/tools/build-wrd.js dari daftar-hadir/index.html — JANGAN diedit manual (ubah kode di website lalu jalankan ulang).
   Isi: kode pembuat halaman laporan (Daftar Hadir, Selfie, Nilai, Narasumber, Dokumentasi, Lulus, Rundown) yang sama dengan pratinjau website. */
(function () {
"use strict";
const KOP_HEAD = "img/kop-head.png", KOP_FOOT = "img/kop-foot.png"; // gambar kop di APK = berkas lokal
const S = null, today = "", todayIso = () => "", orgLocked = () => false; // tidak dipakai di APK
let measEl = null;
function measurer() { // pengukur tinggi halaman: di dalam shadow DOM sendiri supaya gaya halaman A4 tidak bocor ke aplikasi
  if (!measEl) { const host = document.createElement("div"); host.setAttribute("aria-hidden", "true"); host.style.cssText = "position:absolute;left:-10000px;top:0;visibility:hidden;pointer-events:none"; const sh = host.attachShadow({ mode: "open" }); sh.innerHTML = "<style>" + CSS + "</style>"; measEl = document.createElement("div"); sh.appendChild(measEl); document.body.appendChild(host); }
  return measEl;
}
function hariKelas(ev, k) { return (ev.hkMap && ev.hkMap[kelasKey(k || "")]) || null; } // hari alat/program: dihitung website (node.hk), dikirim apa adanya
const CSS = ":host{all:initial;display:block;--accent:#f58220;--accent-d:#c9661a;font-family:system-ui,-apple-system,\"Segoe UI\",Roboto,Arial,sans-serif;font-size:14px;color:#1d1d1f}*{box-sizing:border-box;margin:0;padding:0}[hidden]{display:none!important}.sign-hint{display:none}\n.page{width:210mm;height:297mm;margin:0 auto 16px;background:#fff;position:relative;overflow:hidden;box-shadow:0 2px 14px rgba(0,0,0,.18);font-family:Arial,Helvetica,sans-serif;color:#1d1d1f;font-size:10.5pt}\n.kop-head{position:absolute;top:0;left:0;width:100%}\n.kop-foot{position:absolute;bottom:0;left:0;width:100%}\n.content{position:absolute;top:40mm;bottom:22mm;left:18mm;right:18mm}\n.page h1{text-align:center;font-size:15pt;letter-spacing:.5px;margin-bottom:5mm;text-decoration:underline;text-underline-offset:3px}\n.page h1 small{font-size:10pt;font-weight:400;text-decoration:none}\ntable.info{border-collapse:collapse;margin-bottom:5mm}\ntable.info td{padding:1.1mm 0;vertical-align:top}\ntable.info .k{width:32mm}table.info .c{width:5mm}\ntable.grid{width:100%;border-collapse:collapse;table-layout:fixed}\ntable.grid th{background:var(--accent);color:#fff;font-size:10pt;padding:2.5mm 2mm;border:1px solid var(--accent-d)}\ntable.grid td{border:1px solid #888;padding:0 2mm;height:12.5mm;font-size:10pt;word-wrap:break-word}\ntable.grid td.no{text-align:center}\ntd.sign{position:relative;padding:0}\n.page,.page *{-webkit-print-color-adjust:exact;print-color-adjust:exact}\ntable.grid tr.batal td{background:#ff6b6b}\ntable.grid tr.remedial td:not(.ket):not(.lastd){background:#fff200}\ntable.grid tr.batal .ttd{display:none}\ntable.grid td.ket{text-align:center;font-weight:700;font-size:9pt;padding:0 1mm}\ntable.grid tr.days th{font-size:8.5pt;padding:1.5mm 1mm;line-height:1.25}\ntable.grid tr.days th span{font-weight:400;font-size:8pt}\ntable.grid.dense th,table.grid.dense td{padding-left:.6mm;padding-right:.6mm}table.grid.dense tr.days th{font-size:8pt;padding:1.2mm .3mm}table.grid.dense tr.days th span{font-size:6pt;letter-spacing:-.2px}table.grid.dense th{font-size:8.5pt}table.grid.dense td{font-size:9pt}table.grid.multi .ttd{font-size:7.5pt;left:1.2mm;top:1mm}\n.ttd{position:absolute;top:1.5mm;font-size:8.5pt;color:#555}.ttd.l{left:2mm}.ttd.r{left:50%}\n.sig-cell{position:absolute;top:1mm;bottom:1mm;display:flex;align-items:center;justify-content:center}\n.sig-cell img{max-width:100%;max-height:10.5mm;display:block}\n.sig-cell.l{left:5mm;width:calc(50% - 5mm)}.sig-cell.r{left:calc(50% + 3mm);right:1mm}\n.sig-cell.c{left:.6mm;right:.6mm;top:3.4mm;bottom:.5mm}.sig-cell.c img{max-height:100%;width:auto} \n.sign-block{width:62mm;margin:5mm 0 0 auto;text-align:center;line-height:1.5}\n.sign-block .space{height:18mm;display:flex;align-items:center;justify-content:center}\n.ttd-img{max-height:18mm;max-width:58mm;display:block}\ntable.doku{table-layout:fixed}\ntable.doku td{height:44mm;padding:2mm}\ntable.doku tr.batal td{background:#ff6b6b;color:#000}\ntable.doku tr.remedial td:not(.foto){background:#fff200;color:#000}\ntable.grid.doku tr.remedial td.foto{background:transparent}\ntable.doku.dk .ph{width:46mm;height:30.7mm}table.doku.dk .ph-img{width:46mm;height:30.7mm}\ntable.doku.d5 td{height:31mm;padding:1.5mm;text-align:center}table.doku.d5 .ph,table.doku.d5 .ph-img{width:39mm;height:26mm}table.doku.d5 td.nama5{text-align:left;vertical-align:middle;font-size:9pt;padding-left:2.5mm;padding-right:1.5mm;word-break:break-word}table.doku.d5 tr.pst td{border-top:2.5px solid #222}table.doku.d5 td.nama5 div{font-size:8.5pt;font-weight:400;margin-top:1mm}table.doku.d5 tr.batal td{background:#ff6b6b}table.doku.d5 tr.remedial td.nama5{background:#fff200}\ntable.doku.dk td{padding:2mm 1.5mm}table.doku.dk td.nama,table.doku.dk td.inst{font-size:9pt}\ntable.doku.sf td{height:46mm}table.doku.sf .ph,table.doku.sf .ph-img{width:30mm;height:40mm;object-fit:cover}table.doku.sf td.nama,table.doku.sf td.inst{font-size:9.5pt}\ntable.doku td.inst{font-size:9.5pt}\ntable.doku td.nama{font-weight:600;padding-left:3mm}\ntable.doku td.foto{text-align:center}\n.ph{height:40mm;width:60mm;margin:0 auto;border-radius:1.5mm;background:repeating-linear-gradient(45deg,#f3f4f6 0 10px,#eceef1 10px 20px);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#9aa0a6;gap:4px;font-size:9pt}\n.ph-img{width:60mm;height:40mm;display:block;margin:0 auto;border-radius:1mm;object-fit:contain}\n.bsb{font-weight:700;font-size:9pt;letter-spacing:.3px;color:#000;text-align:center}.ph.bsb{background:none;font-size:10pt}.bsb:not(.ph){margin-top:1mm}\n.pg-lap{font-family:Calibri,Carlito,\"Liberation Sans Narrow\",\"Arial Narrow\",Arial,sans-serif;color:#000;font-size:11pt}\n.pg-lap .lp-h{text-align:center;font-weight:700;font-size:14pt;line-height:1.3}\n.pg-lap .lp-h.s3{font-size:13pt}\n.pg-lap .lp-h small{font-size:10pt;font-weight:400}\n.pg-lap .lp-h.d{font-size:14pt}\n.pg-lap .lp-h{text-wrap:balance;overflow-wrap:anywhere}\n.pg-lap.x1 .lp-h{font-size:12.5pt}.pg-lap.x1 .lp-h.s3,.pg-lap.x1 .lp-h.d{font-size:12pt}\n.pg-lap.x2 .lp-h{font-size:11pt}.pg-lap.x2 .lp-h.s3,.pg-lap.x2 .lp-h.d{font-size:10.5pt}\n.pg-lap.pg-dy .content{display:flex;flex-direction:column}\n.pg-lap.pg-dy .content>.lp-h,.pg-lap.pg-dy .content>.lp-gap{flex:none}\n.pg-lap .lp-gap{height:2.5mm}\n.pg-cari{width:100%;margin:0 0 6px;padding:7px 9px;border:1px solid var(--line);border-radius:6px;font:inherit;font-size:13px}\n.pg-g{border:1px solid var(--line);border-radius:6px;margin:0 0 6px;background:#fff}\n.pg-g>summary{cursor:pointer;padding:7px 10px;font-weight:600;font-size:13px;list-style-position:inside}\n.pg-g>summary .c{float:right;font-weight:400;color:var(--muted,#64748b);font-size:12px}\n.pg-g>.alat-row{margin:0 8px 4px}\n.lpn-box{border:1px solid var(--line);border-radius:8px;padding:10px 12px 8px;margin:6px 0 4px;background:#fafbfc}\n.lpn-t{font-weight:700;font-size:13px;margin:0 0 8px}\n.as-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 10px;align-items:center;padding:9px 0;border-bottom:1px solid var(--line)}\n.as-row b{font-size:13.5px}.as-row small{display:block;color:var(--muted,#64748b);font-size:12px}\n.as-row .as-in{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px}\n.as-row .as-in input{font-size:13px;padding:6px 8px;border:1px solid var(--line);border-radius:6px;min-width:0}\n.as-ok{color:#15803d;font-weight:700}.as-no{color:#b45309;font-weight:700}\n.pg-lap.pg-lpn .lpn{font-size:11pt;line-height:1.38}\n.pg-lap.pg-lpn .lpn-h{text-align:center;font-weight:700;font-size:13pt;margin:0 0 4mm}\n.lpn .sx{display:grid;grid-template-columns:8mm minmax(0,1fr);margin-top:3mm}\n.lpn .kv{display:grid;grid-template-columns:8mm 7mm 52mm 3mm minmax(0,1fr);margin:.4mm 0}\n.lpn .kv2{display:grid;grid-template-columns:24mm 7mm 24mm 3mm minmax(0,1fr);margin:.4mm 0}\n.lpn .kv3{display:grid;grid-template-columns:31mm 24mm 3mm minmax(0,1fr);margin:.4mm 0 2.4mm}\n.pg-lap.pg-skp .content{display:flex;align-items:center;justify-content:center}\n.pg-lap.pg-skp .content img{max-width:100%;max-height:100%;object-fit:contain}\n.pg-lap.pg-skp .none{border:2px dashed #94a3b8;color:#64748b;padding:30mm 12mm;text-align:center;font-size:12pt}\n.pg-lap.pg-ba .ba-h{text-align:center;font-weight:700;font-size:13pt;text-decoration:underline;line-height:1.3;margin:0 0 4mm}\n.pg-lap.pg-ba p{text-align:justify;margin:0 0 3mm;font-size:11pt;line-height:1.38}\n.pg-lap.pg-ba table.ba{width:100%;border-collapse:collapse;font-size:11pt;margin-top:2mm}\n.pg-lap.pg-ba table.ba td{border:1px solid #000;padding:1mm 1.6mm;vertical-align:top}\n.pg-lap.pg-ba table.ba td.n{text-align:center;vertical-align:middle;font-weight:700}\n.pg-lap.pg-ba table.ba tr.b td{height:21mm}\n.pg-lap.pg-ba table.ba td.sg{text-align:center;vertical-align:middle}\n.pg-lap.pg-ba table.ba td.sg img{max-width:40mm;max-height:19mm}\ntable.lap{width:190mm;margin-left:-8mm;border-collapse:collapse;table-layout:fixed}\ntable.lap th{background:#ffff54;color:#000;font-size:11pt;font-weight:700;border:1px solid #000;padding:.2mm 1.5mm;text-align:center;line-height:1.15}\ntable.lap.nl th{background:#ffd84a}\ntable.lap td{border:1px solid #000;padding:.1mm 1.5mm;font-size:11pt;line-height:1.15;height:4.8mm;vertical-align:middle;word-wrap:break-word}\ntable.lap td.c{text-align:center}\ntable.lap.nr th{background:#d9d9d9}\ntable.lap.rd th{background:#fff;font-size:10pt;border:1px solid #000}\ntable.lap.rd td{height:4.7mm;padding:.1mm 1.2mm;font-size:9.5pt;line-height:1.15;vertical-align:middle}\ntable.lap.rd td.gy{background:#e7e6e6}\ntable.lap.rd td.hr{font-size:10pt}\ntable.lap.rd tr.sep td{height:2.4mm;padding:0;background:#595959}\ntable.lap.nr td{height:17mm;padding:1mm 1.5mm;font-size:11pt;line-height:1.25}\ntable.lap.nr td.mt{text-align:left}\ntable.lap.nr .bl{display:flex;gap:1.5mm;line-height:1.25}\ntable.lap.nr .bl i{font-style:normal;flex:none;width:3mm}\ntable.lap.nr .nip{margin-top:.5mm}\ntable.lap.nr td.sg img{display:block;max-width:26mm;max-height:15mm;margin:0 auto}\ntable.lap td.k{text-align:center;color:#3b3b3b}\ntable.lap tr.merah td{background:#ff6b6b;color:#000;font-weight:700}\n.pg-lap .lp-dt{width:87mm;margin:4mm 0 0 auto;text-align:center}\n.pg-lap .lp-sgs{display:flex;margin-top:1mm}\n.pg-lap .lp-sg{width:87mm;text-align:center}\n.pg-lap .lp-sg .jab{min-height:11mm;line-height:1.3}\n.pg-lap .lp-sg .sp{height:19mm;display:flex;align-items:center;justify-content:center}\n.pg-lap .lp-sg .sp img{max-height:18mm;max-width:60mm}\n.pg-lap .lp-sg .nm{font-weight:700;text-decoration:underline;min-height:5mm}\n.pg-lap .lp-sg .nip{font-size:10.5pt}\n.pg-lap .lp-pn{margin-top:5mm;line-height:1.35}\n.pg-lap .lp-pn .e{padding-left:1.5mm}.pg-lap .lp-pn .e i{display:inline-block;width:6mm;font-style:normal}\n.pg-lap .lp-pn .t{padding-left:7.6mm}\n.pg-lap .lp-dir{width:88mm;margin:3mm 0 0 93mm;text-align:center;line-height:1.35}\n.pg-lap .lp-dir img{display:block;width:22mm;height:22mm;margin:1mm auto}\n.pg-lap .lp-dir .n{font-weight:700;text-decoration:underline}\n.pg-lap .lp-fo{height:94mm;display:flex;align-items:center;justify-content:center}\n.pg-lap.pg-dy .lp-fo{flex:1 1 0;min-height:0;height:auto;max-height:94mm;position:relative}\n.pg-lap.pg-dy .lp-fo .none{height:100%;max-height:94mm}\n.pg-lap.pg-dy .lp-fo img{position:absolute;top:0;bottom:0;left:50%;transform:translateX(-50%);height:100%;width:160mm;max-width:100%}\n.pg-lap .lp-fo img{height:94mm;width:auto;max-width:160mm;object-fit:contain;display:block} \n.pg-lap .lp-fo .none{width:141mm;height:94mm;border:1px dashed #b8bcc4;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#9aa0a6;gap:4px;font-size:10pt;background:repeating-linear-gradient(45deg,#f6f7f8 0 10px,#eff0f2 10px 20px)}";
const NARA_KAT = [
  { id: "repy", nama: "Repy, S.T", nip: "198512192015041001", inst: "Wasnaker Prov. Sulawesi Tengah", grp: "wasnaker" },
  { id: "ronal", nama: "Ronal Sarira, S.T.", nip: "198309172011611007", inst: "Wasnaker Prov. Sulawesi Tengah", grp: "wasnaker" },
  { id: "benny", nama: "Benny, S.H.", nip: "1980061720060110", inst: "Wasnaker Prov. Sulawesi Tengah", grp: "wasnaker" },
  { id: "adrian", nama: "Adrian Anugerah P, S.E", nip: "", inst: "Ahli K3 Penanggulangan Kebakaran", grp: "ahli" },
  { id: "nikma", nama: "Nikmawati, S.T.", nip: "", inst: "Wasnaker Prov. Sulawesi Tengah", grp: "wasnaker" },
  { id: "eldi", nama: "Eldi Prayoga Firdaus, S.T.", nip: "", inst: "Praktisi", grp: "praktisi" },
  { id: "kemnaker", nama: "Kemnaker – RI", nip: "", inst: "Kemnaker – RI", grp: "kemnaker" },
  { id: "fajrin", nama: "Fajrin Alamo, S.T.", nip: "", inst: "Praktisi", grp: "praktisi" },
  { id: "damai", nama: "Damai Boy Lendra Rendika, S.T., M.T.", nip: "", inst: "Praktisi", grp: "praktisi" },
  /* K3 Lingkungan Kerja B3 (inst = nomor telepon seperti di rundown) */
  { id: "harso", nama: "HARSO BANGUN", nip: "", inst: "0812-8938-0000", grp: "harso" },
  { id: "dinas", nama: "DINAS DALAM PERMOHONAN", nip: "", inst: "", grp: "dinas" },
  { id: "wendri", nama: "Dr. Wendri", nip: "", inst: "0813-2270-1326", grp: "wendri" },
  { id: "elien", nama: "Elien, S.T", nip: "", inst: "+62 815-1527-3028", grp: "elien" }
];
const MATERI_KAT = [
  { id: "reg", judul: "Regulasi Kebakaran (Kelas D)", grp: "wasnaker", isi: ["Dasar-dasar dan kebijakan K3", "K3 Penanggulangan Kebakaran", "UU No 1 Tahun 1970", "Kepmenaker No 186 Tahun 1999", "Dasar-dasar pengaman kebakaran", "Teori Api dan Anatomi Kebakaran"] },
  { id: "teori", judul: "Teori Kebakaran (Kelas D)", grp: "ahli", isi: ["Prinsip-prinsip pencegahan", "Teknik Pemadaman Kebakaran", "Sistem Proteksi Pasif (Komprehensif dll)", "Sistem Proteksi Aktif (Apar dan Hydrant)"] },
  /* K3 Penanggulangan Kebakaran Kelas C (6 hari, sesuai rundown LPMI): Hari 1 Dinas, Hari 2-5 Ahli/Praktisi Damkar, Hari 6 Kemnaker */
  { id: "dmc1", judul: "Damkar Kelas C Hari 1 – Regulasi", grp: "dinas", isi: ["Kebijakan K3", "Undang-undang No. 1 Tahun 1970", "Kepmenaker RI No. 186/MEN/1999", "Permenaker RI No. 04/MEN/1980", "Instruksi Menaker No. 11 Tahun 1997", "Permenaker No. 02 Tahun 1983"], sesi: [["Kebijakan K3", "Undang-undang No. 1 Tahun 1970"], ["Kepmenaker RI No. 186/MEN/1999"], ["Permenaker RI No. 04/MEN/1980", "Instruksi Menaker No. 11 Tahun 1997"], ["Permenaker No. 02 Tahun 1983"]] },
  { id: "dmc2", judul: "Damkar Kelas C Hari 2 – Sistem Proteksi Kebakaran", grp: "ahli", isi: ["Sistem Deteksi & Alarm Kebakaran", "Alat Pemadam Api Ringan (APAR)", "Hidrant & Sprinkler", "Sistem Pemadam Kimia", "Sistem Manajemen K3 (SMK3)", "Sarana Evakuasi dan Jalan Keluar"], sesi: [["Sistem Deteksi & Alarm Kebakaran", "Alat Pemadam Api Ringan (APAR)"], ["Hidrant & Sprinkler"], ["Sistem Pemadam Kimia", "Sistem Manajemen K3 (SMK3)"], ["Sarana Evakuasi dan Jalan Keluar"]] },
  { id: "dmc3", judul: "Damkar Kelas C Hari 3 – Pengendalian & Fire Emergency Respon", grp: "ahli", isi: ["Metode Pengendalian Proses Pekerjaan / Penggunaan Peralatan, Instalasi dan Energi Panas Lainnya", "Fire Emergency Respon (FEP)", "Pemeliharaan, Pemeriksaan, Pengujian Proteksi Kebakaran"], sesi: [["Metode Pengendalian Proses Pekerjaan / Penggunaan Peralatan, Instalasi dan Energi Panas Lainnya", "Fire Emergency Respon (FEP)"], ["Fire Emergency Respon (FEP)"], ["Pemeliharaan, Pemeriksaan, Pengujian Proteksi Kebakaran"], ["Pemeliharaan, Pemeriksaan, Pengujian Proteksi Kebakaran"]] },
  { id: "dmc4", judul: "Damkar Kelas C Hari 4 – Pertolongan Pertama", grp: "ahli", isi: ["Prinsip Dasar Pertolongan Pertama", "Penilaian, Cedera, Luka Bakar, dan Kedaruratan Medis", "Bantuan Hidup Dasar (CPR) Teori + Praktek", "Pembalutan & Pembidaian", "Pengangkutan Orang Luka (POL)", "Simulasi First Aid di Tempat Kerja"], sesi: [["Prinsip Dasar Pertolongan Pertama", "Penilaian, Cedera, Luka Bakar, dan Kedaruratan Medis"], ["Bantuan Hidup Dasar (CPR) Teori + Praktek"], ["Pembalutan & Pembidaian", "Pengangkutan Orang Luka (POL)"], ["Simulasi First Aid di Tempat Kerja"]] },
  { id: "dmc5", judul: "Damkar Kelas C Hari 5 – Praktek", grp: "ahli", isi: ["Praktek Rescue dengan SCBA", "Praktek Pemadaman Kebakaran dengan Alat Tradisional", "Praktek Pemadaman Kebakaran dengan APAR", "Praktek Pemadaman Kebakaran dengan Regu Hidrant"], sesi: [["Praktek Rescue dengan SCBA"], ["Praktek Pemadaman Kebakaran dengan Alat Tradisional"], ["Praktek Pemadaman Kebakaran dengan APAR"], ["Praktek Pemadaman Kebakaran dengan Regu Hidrant"]] },
  { id: "dmc6", judul: "Damkar Kelas C Hari 6 – Evaluasi", grp: "kemnaker", isi: ["Evaluasi Teman K3", "Remedial", "Pengumuman Hasil Evaluasi Kelas C"], sesi: [["Evaluasi Teman K3"], ["Evaluasi Teman K3"], ["Remedial"], ["Pengumuman Hasil Evaluasi Kelas C"]] },
  /* Pesawat Angkat & Angkut. isi = poin yang tampil di Absensi Narasumber; sesi = isi tiap sesi belajar di Rundown (urut: 08.00-10.00, 10.15-12.00, 13.00-15.00, 15.15-17.00); app = kolom Aplikasi (mis. ZOOM) */
  { id: "ang1", judul: "Regulasi Pesawat Angkat", grp: "wasnaker", isi: ["Kebijakan dan Dasar-dasar K3", "Undang-Undang No.1 Tahun 1970", "Permenaker No.8 Tahun 2020"], sesi: [["Kebijakan dan Dasar-dasar K3"], ["Undang-Undang No.1 Tahun 1970"], ["Permenaker No.8 Tahun 2020"], ["Permenaker No.8 Tahun 2020"]] },
  { id: "prakw", judul: "Praktek", grp: "wasnaker", sembunyi: 1, isi: ["Praktek"], sesi: [["Praktek"]] },
  { id: "crane2", judul: "Crane Teknis 1", grp: "praktisi", isi: ["Pengetahuan Dasar Crane", "Pengetahuan Dasar Kelistrikan", "Pengetahuan Job Safety Analysis", "Sebab-Sebab Kecelakaan", "Pengetahuan Tenaga Penggerak & Hidrolik Penggerak", "Perangkat Keselamatan Kerja (Safety Devices)"], sesi: [["Pengetahuan Dasar Crane", "Pengetahuan Dasar Kelistrikan"], ["Pengetahuan Job Safety Analysis", "Sebab-Sebab Kecelakaan"], ["Pengetahuan Tenaga Penggerak & Hidrolik Penggerak"], ["Perangkat Keselamatan Kerja (Safety Devices)"]] },
  { id: "crane3", judul: "Crane Teknis 2", grp: "praktisi", isi: ["Faktor-faktor yang mempengaruhi beban kerja aman", "Pengoperasian Aman", "Perawatan dan Pemeriksaan Harian", "Stabilitas"], sesi: [["Faktor-faktor yang mempengaruhi beban kerja aman"], ["Pengoperasian Aman"], ["Perawatan dan Pemeriksaan Harian"], ["Stabilitas"]] },
  { id: "crane4", judul: "Crane Teknis 3 (Kelas 1)", grp: "praktisi", isi: ["Tali Kawat Baja (08.00 – 10.30)", "Alat Bantu Angkat dan Pengikatan (10.30 – 13.45)", "Menghitung Berat Beban (13.45 – 16.15)"], sesi: [["Tali Kawat Baja"], ["Alat Bantu Angkat dan Pengikatan"], ["Menghitung Berat Beban"]] },
  { id: "conv2", judul: "Conveyor Teknis 1", grp: "praktisi", isi: ["Pengoperasian aman pada belt Conveyor", "Pengetahuan Job Safety Analysis", "Sebab-Sebab Kecelakaan", "Pengetahuan Tenaga Penggerak & Hidrolik Penggerak", "Perangkat Keselamatan Kerja (Safety Devices)"], sesi: [["Pengoperasian aman pada belt Conveyor"], ["Pengetahuan Job Safety Analysis", "Sebab-Sebab Kecelakaan"], ["Pengetahuan Tenaga Penggerak & Hidrolik Penggerak"], ["Perangkat Keselamatan Kerja (Safety Devices)"]] },
  { id: "prakp", judul: "Conveyor Teknis 2 (Praktek)", grp: "praktisi", isi: ["Praktek"], sesi: [["Praktek"], ["Praktek"], ["Praktek"]] },
  { id: "eval", judul: "Evaluasi Teori", grp: "kemnaker", isi: ["Evaluasi Teori"], sesi: [["Evaluasi Teori"], ["Evaluasi Teori"]], app: "ZOOM" },
  /* Rigger (Juru Ikat) berdiri sendiri, tanpa Crane */
  { id: "rig1", judul: "Rigger Teknis 1", grp: "praktisi", isi: ["Pengetahuan Tali Kawat Baja", "Pengetahuan Alat Bantu angkat", "Menghitung Berat Beban", "Pengetahuan Cara Mengikat", "Sebab-Sebab Kecelakaan Kerja dan Penanganan-nya", "Tanda Isyarat atau Aba-Aba Pengoperasian Keran Angkat", "Pengoperasian Aman", "Pemeriksaan dan Perawatan Harian"], sesi: [["Pengetahuan Tali Kawat Baja", "Pengetahuan Alat Bantu angkat"], ["Menghitung Berat Beban", "Pengetahuan Cara Mengikat"], ["Sebab-Sebab Kecelakaan Kerja dan Penanganan-nya", "Tanda Isyarat atau Aba-Aba Pengoperasian Keran Angkat"], ["Pengoperasian Aman", "Pemeriksaan dan Perawatan Harian"]] },
  { id: "rig2", judul: "Rigger Teknis 2", grp: "wasnaker", isi: ["Pengetahuan Dasar Keran Angkat Hoist Crane", "Pengetahuan Dasar Kelistrikan", "Pengetahuan Tali Kawat Baja", "Pengetahuan Alat Bantu Angkat"], sesi: [["Pengetahuan Dasar Keran Angkat Hoist Crane"], ["Pengetahuan Dasar Kelistrikan"], ["Pengetahuan Tali Kawat Baja"], ["Pengetahuan Alat Bantu Angkat"]] },
  { id: "rigp", judul: "Evaluasi Praktek", grp: "praktisi", isi: ["Evaluasi Praktek"], sesi: [["Evaluasi Praktek"], ["Evaluasi Praktek"], ["Evaluasi Praktek"], ["Evaluasi Praktek"]] },
  { id: "evalw", judul: "Evaluasi Teori", grp: "wasnaker", isi: ["Evaluasi Teori"], sesi: [["Evaluasi Teori"]] },
  /* K3 Lingkungan Kerja B3: Ahli K3 Kimia (Hari 1-12) & Ruang Terbatas. grp "*" = materi tampil untuk narasumber mana pun */
  { id: "kim1", judul: "Kimia 1 – Dasar & Penyimpanan Bahan Kimia", grp: "harso", isi: ["Pengetahuan Dasar Bahan Kimia Berbahaya", "Penyimpanan dan penanganan Bahan Kimia Berbahaya"], sesi: [["Pengetahuan Dasar Bahan Kimia Berbahaya"], ["Pengetahuan Dasar Bahan Kimia Berbahaya"], ["Penyimpanan dan penanganan Bahan Kimia Berbahaya"], ["Penyimpanan dan penanganan Bahan Kimia Berbahaya"]] },
  { id: "kim2", judul: "Kimia 2 – Hygiene Industri & Toksikologi", grp: "harso", isi: ["Hygiene Industry", "Pengantar Toksikologi Industri", "PAK Paparan Faktor Kimia"], sesi: [["Hygiene Industry"], ["Hygiene Industry"], ["Pengantar Toksikologi Industri"], ["PAK Paparan Faktor Kimia"]] },
  { id: "kim3", judul: "Kimia 3 – Inspeksi Fasilitas & Pengendalian Teknis", grp: "harso", isi: ["Teknik dan Prosedur Inspeksi Fasilitas Kimia", "Pengendalian Teknis BKB"], sesi: [["Teknik dan Prosedur Inspeksi Fasilitas Kimia"], ["Teknik dan Prosedur Inspeksi Fasilitas Kimia"], ["Pengendalian Teknis BKB"], ["Pengendalian Teknis BKB"]] },
  { id: "kim4", judul: "Kimia 4 – LDKB & Tanggap Darurat Kimia", grp: "harso", isi: ["Klasifikasi dan Komunikasi Bahaya Kimia (LDKB & LABEL)", "Tanggap Darurat Kimia"], sesi: [["Klasifikasi dan Komunikasi Bahaya Kimia (LDKB & LABEL)"], ["Klasifikasi dan Komunikasi Bahaya Kimia (LDKB & LABEL)"], ["Tanggap Darurat Kimia"], ["Tanggap Darurat Kimia"]] },
  { id: "kim5", judul: "Kimia 5 – Penilaian Resiko & Major Hazard", grp: "harso", isi: ["Identifikasi Bahaya & Penilaian Resiko Faktor Kimia", "Pengendalian Bahaya Besar / Major Hazard Control"], sesi: [["Identifikasi Bahaya & Penilaian Resiko Faktor Kimia"], ["Identifikasi Bahaya & Penilaian Resiko Faktor Kimia"], ["Pengendalian Bahaya Besar / Major Hazard Control"], ["Pengendalian Bahaya Besar / Major Hazard Control"]] },
  { id: "kim6", judul: "Kimia 6 – Regulasi K3 Kimia", grp: "dinas", isi: ["Undang-Undang No. 1 tahun 1970", "Kebijakan K3 Nasional", "Peraturan Perundang-Undangan K3 bidang Kimia di tempat kerja"], sesi: [["Undang-Undang No. 1 tahun 1970"], ["Kebijakan K3 Nasional"], ["Peraturan Perundang-Undangan K3 bidang Kimia di tempat kerja"], ["Peraturan Perundang-Undangan K3 bidang Kimia di tempat kerja"]] },
  { id: "kim7", judul: "Kimia 7 – APD & Ruang Terbatas", grp: "wendri", isi: ["Manajemen APD", "Prosedur K3 di Ruang Terbatas / Confined Space"], sesi: [["Manajemen APD"], ["Manajemen APD"], ["Prosedur K3 di Ruang Terbatas / Confined Space"], ["Prosedur K3 di Ruang Terbatas / Confined Space"]] },
  { id: "kim8", judul: "Kimia 8 – Korosi & Monitoring Kontaminan", grp: "wendri", isi: ["Pencegahan Korosi", "Teknik & Methoda Monitoring & Analisa Kontaminan di Udara"], sesi: [["Pencegahan Korosi"], ["Pencegahan Korosi"], ["Teknik & Methoda Monitoring & Analisa Kontaminan di Udara"], ["Teknik & Methoda Monitoring & Analisa Kontaminan di Udara"]] },
  { id: "kim9", judul: "Kimia 9 – Kelembagaan K3 & SMK3", grp: "elien", isi: ["Kelembagaan & Keahlian K3", "Pengenalan SMK3", "Audit SMK3"], sesi: [["Kelembagaan & Keahlian K3"], ["Kelembagaan & Keahlian K3"], ["Pengenalan SMK3"], ["Audit SMK3"]] },
  { id: "kim10", judul: "Kimia 10 – P3K, Limbah & Audit SMK3", grp: "elien", isi: ["P3K Kimia", "Pengelolaan Limbah Kimia Berbahaya", "Audit SMK3"], sesi: [["P3K Kimia"], ["P3K Kimia"], ["Pengelolaan Limbah Kimia Berbahaya"], ["Audit SMK3"]] },
  { id: "kim11", judul: "Kimia 11 – PKL & Laporan", grp: "elien", isi: ["PKL", "Penyusunan Laporan"], sesi: [["PKL"], ["PKL"], ["Penyusunan Laporan"], ["Penyusunan Laporan"]] },
  { id: "kim12", judul: "Kimia 12 – Evaluasi & Seminar", grp: "kemnaker", isi: ["Evaluasi", "Seminar"], sesi: [["Evaluasi"], ["Evaluasi"], ["Seminar"], ["Seminar"]] },
  { id: "prt1", judul: "Penyelamat RT 1 – Regulasi & Izin Kerja", grp: "*", isi: ["Peraturan Perundang-Undangan K3 Ruang Terbatas", "Dasar-Dasar K3 Ruang Terbatas", "Dasar K3 Ruang Terbatas", "Prosedur Ijin Kerja di Ruang Terbatas"], sesi: [["Peraturan Perundang-Undangan K3 Ruang Terbatas"], ["Peraturan Perundang-Undangan K3 Ruang Terbatas", "Dasar-Dasar K3 Ruang Terbatas"], ["Dasar K3 Ruang Terbatas", "Prosedur Ijin Kerja di Ruang Terbatas"], ["Prosedur Ijin Kerja di Ruang Terbatas"]] },
  { id: "prt2", judul: "Penyelamat RT 2 – Tanggap Darurat, APD & Penyelamatan", grp: "*", isi: ["Prosedur Tanggap Darurat & Komunikasi di Ruang Terbatas", "P3K di Ruang Terbatas", "Alat Pelindung Diri/APD di Ruang Terbatas dan Alat Bantu Pernafasan", "Teknik Penyelamatan di Ruang Terbatas"], sesi: [["Prosedur Tanggap Darurat & Komunikasi di Ruang Terbatas"], ["P3K di Ruang Terbatas", "Alat Pelindung Diri/APD di Ruang Terbatas dan Alat Bantu Pernafasan"], ["Alat Pelindung Diri/APD di Ruang Terbatas dan Alat Bantu Pernafasan", "Teknik Penyelamatan di Ruang Terbatas"], ["Teknik Penyelamatan di Ruang Terbatas"]] },
  { id: "trt1", judul: "Teknisi RT 1 – Tanggap Darurat, APD & P3K", grp: "*", isi: ["Rencana Prosedur Tanggap Darurat & P3K", "Alat Pelindung Diri di Ruang Terbatas", "Teknik Penyelamatan di Ruang Terbatas", "Teknik P3K di Ruang Terbatas"], sesi: [["Rencana Prosedur Tanggap Darurat & P3K"], ["Alat Pelindung Diri di Ruang Terbatas"], ["Teknik Penyelamatan di Ruang Terbatas"], ["Teknik P3K di Ruang Terbatas"]] },
  { id: "trt2", judul: "Teknisi RT 2 – Risiko Bahaya & Program Memasuki RT", grp: "*", isi: ["Karakteristik Bahan Kimia Berbahaya", "Identifikasi Resiko Bahaya Ruang Terbatas", "Program Memasuki Ruang Terbatas"], sesi: [["Karakteristik Bahan Kimia Berbahaya"], ["Identifikasi Resiko Bahaya Ruang Terbatas"], ["Identifikasi Resiko Bahaya Ruang Terbatas", "Program Memasuki Ruang Terbatas"], ["Program Memasuki Ruang Terbatas"]] },
  { id: "trt3", judul: "Teknisi RT 3 – Deteksi Gas & Log Out Tag Out", grp: "*", isi: ["Teknik Pengukuran dan Deteksi Gas Ruang Terbatas", "Prosedur Log Out Tag Out"], sesi: [["Teknik Pengukuran dan Deteksi Gas Ruang Terbatas"], ["Teknik Pengukuran dan Deteksi Gas Ruang Terbatas"], ["Prosedur Log Out Tag Out"], ["Prosedur Log Out Tag Out"]] },
  { id: "trt4", judul: "Teknisi RT 4 – Regulasi & Izin Kerja", grp: "*", isi: ["Peraturan Perundang-Undangan K3 Ruang Terbatas", "Dasar-Dasar K3 Ruang Terbatas", "Prosedur Ijin Kerja di Ruang Terbatas"], sesi: [["Peraturan Perundang-Undangan K3 Ruang Terbatas"], ["Dasar-Dasar K3 Ruang Terbatas"], ["Dasar-Dasar K3 Ruang Terbatas"], ["Prosedur Ijin Kerja di Ruang Terbatas"]] },
  { id: "rtev", judul: "Evaluasi & Praktek (Ruang Terbatas)", grp: "*", isi: ["Evaluasi", "Praktek"], sesi: [["Evaluasi"], ["Evaluasi"], ["Praktek"], ["Praktek"]] },
  /* Teknisi K3 Deteksi Gas (3 hari: Hari 1-2 online, Hari 3 offline); narasumber diisi sendiri */
  { id: "tdg1", judul: "Deteksi Gas 1", grp: "*", isi: ["Dasar-Dasar K3", "Kebijakan K3", "Peraturan Perundang-Undangan K3 Ruang Terbatas"], sesi: [["Dasar-Dasar K3"], ["Kebijakan K3"], ["Peraturan Perundang-Undangan K3 Ruang Terbatas"], ["Peraturan Perundang-Undangan K3 Ruang Terbatas"]] },
  { id: "tdg2", judul: "Deteksi Gas 2", grp: "*", isi: ["Prosedur Ijin Kerja di Ruang Terbatas", "Karakteristik Gas Atmosfir", "Pengenalan Alat Deteksi Gas", "Metode Deteksi Gas Atmosfir"], sesi: [["Prosedur Ijin Kerja di Ruang Terbatas"], ["Karakteristik Gas Atmosfir", "Pengenalan Alat Deteksi Gas"], ["Metode Deteksi Gas Atmosfir"], ["Metode Deteksi Gas Atmosfir"]] },
  { id: "tdg3", judul: "Deteksi Gas 3", grp: "*", isi: ["Evaluasi Online", "Evaluasi Praktek"], sesi: [["Evaluasi Online"], ["Evaluasi Online"], ["Evaluasi Praktek"], ["Evaluasi Praktek"]] },
  /* Ahli K3 Muda Lingkungan Kerja (7 hari, materi per hari sesuai rundown; narasumber diisi sendiri, nama pemateri tidak diambil) */
  { id: "lkm1", judul: "Ahli K3 Muda LK Hari 1 – Kebijakan & Risiko Kesehatan", grp: "*", isi: ["Kebijakan umum pelaksanaan pembinaan dan pengawasan K3 & Persyaratan K3 Lingkungan Kerja", "Pengenalan risiko Kesehatan dan promosi kesehatan"], sesi: [["Kebijakan umum pelaksanaan pembinaan dan pengawasan K3 & Persyaratan K3 Lingkungan Kerja"], ["Kebijakan umum pelaksanaan pembinaan dan pengawasan K3 & Persyaratan K3 Lingkungan Kerja"], ["Pengenalan risiko Kesehatan dan promosi kesehatan"], ["Pengenalan risiko Kesehatan dan promosi kesehatan"]] },
  { id: "lkm2", judul: "Ahli K3 Muda LK Hari 2 – Hygiene Industri & Ventilasi", grp: "*", isi: ["Program Hygiene Industri: Antisipasi, rekognisi, evaluasi dan pengendalian bahaya di tempat kerja", "Ventilasi Industri"], sesi: [["Program Hygiene Industri: Antisipasi, rekognisi, evaluasi dan pengendalian bahaya di tempat kerja"], ["Program Hygiene Industri: Antisipasi, rekognisi, evaluasi dan pengendalian bahaya di tempat kerja"], ["Ventilasi Industri"], ["Ventilasi Industri"]] },
  { id: "lkm3", judul: "Ahli K3 Muda LK Hari 3 – Materi SKKNI", grp: "*", isi: ["Materi SKKNI"], sesi: [["Materi SKKNI"], ["Materi SKKNI"], ["Materi SKKNI"], ["Materi SKKNI"]] },
  { id: "lkm4", judul: "Ahli K3 Muda LK Hari 4 – Sistem Informasi & Sampel Ergonomi/Psikologi", grp: "*", isi: ["Sistim informasi lingkungan kerja", "Teknik pengumpulan sampel faktor ergonomi dan psikologi", "Praktek pengumpulan sampel faktor ergonomi dan psikologi"], sesi: [["Sistim informasi lingkungan kerja"], ["Sistim informasi lingkungan kerja", "Teknik pengumpulan sampel faktor ergonomi dan psikologi"], ["Teknik pengumpulan sampel faktor ergonomi dan psikologi"], ["Praktek pengumpulan sampel faktor ergonomi dan psikologi"]] },
  { id: "lkm5", judul: "Ahli K3 Muda LK Hari 5 – Sampel Fisika/Kimia/Biologi, PKL & Pelaporan", grp: "*", isi: ["Teknik pengumpulan sampel faktor fisika, kimia, dan biologi", "PKL Pengukuran Ventilasi Industri, pengumpulan sampel faktor fisika, kimia, biologi", "Penyusunan Pelaporan Hasil Pengukuran sesuai Permenaker No. 5 Tahun 2018"], sesi: [["Teknik pengumpulan sampel faktor fisika, kimia, dan biologi"], ["Teknik pengumpulan sampel faktor fisika, kimia, dan biologi", "PKL Pengukuran Ventilasi Industri, pengumpulan sampel faktor fisika, kimia, biologi"], ["PKL Pengukuran Ventilasi Industri, pengumpulan sampel faktor fisika, kimia, biologi"], ["Penyusunan Pelaporan Hasil Pengukuran sesuai Permenaker No. 5 Tahun 2018"]] },
  { id: "lkm6", judul: "Ahli K3 Muda LK Hari 6 – Uji Kompetensi", grp: "*", isi: ["Uji Kompetensi"], sesi: [["Uji Kompetensi"], ["Uji Kompetensi"], ["Uji Kompetensi"], ["Uji Kompetensi"]] },
  { id: "lkm7", judul: "Ahli K3 Muda LK Hari 7 – Evaluasi Teori & Seminar", grp: "*", isi: ["Evaluasi Teori", "Seminar Hasil Pengukuran dan Evaluasi Praktek"], sesi: [["Evaluasi Teori"], ["Evaluasi Teori"], ["Seminar Hasil Pengukuran dan Evaluasi Praktek"], ["Seminar Hasil Pengukuran dan Evaluasi Praktek"]] },
  /* Ahli K3 Pesawat Tenaga dan Produksi (26 hari, materi per hari sesuai rundown; narasumber diisi sendiri) */
  {"id": "ptp1", "judul": "Ahli K3 PTP Hari 1 – UU. No. 1 Tahun 1970, Tentang Keselamatan Kerja dst.", "grp": "*", "isi": ["UU. No. 1 Tahun 1970, Tentang Keselamatan Kerja", "Permen No. 38 / 2016 Tentang Pesawat Tenaga dan Produksi"], "sesi": [["UU. No. 1 Tahun 1970, Tentang Keselamatan Kerja"], ["UU. No. 1 Tahun 1970, Tentang Keselamatan Kerja"], ["Permen No. 38 / 2016 Tentang Pesawat Tenaga dan Produksi"], ["Permen No. 38 / 2016 Tentang Pesawat Tenaga dan Produksi"]]},
  {"id": "ptp2", "judul": "Ahli K3 PTP Hari 2 – Kebijakan K3 & Job Safety Analysis", "grp": "*", "isi": ["Kebijakan K3", "Job Safety Analysis"], "sesi": [["Kebijakan K3"], ["Kebijakan K3"], ["Job Safety Analysis"], ["Job Safety Analysis"]]},
  {"id": "ptp3", "judul": "Ahli K3 PTP Hari 3 – Sistem Manajemen K3 & Investigasi Kecelakaan Kerja", "grp": "*", "isi": ["Sistem Manajemen K3", "Investigasi Kecelakaan Kerja"], "sesi": [["Sistem Manajemen K3"], ["Sistem Manajemen K3"], ["Investigasi Kecelakaan Kerja"], ["Investigasi Kecelakaan Kerja"]]},
  {"id": "ptp4", "judul": "Ahli K3 PTP Hari 4 – Jenis-Jenis Mesin Perkakas dan Produksi serta Perlengkapannya", "grp": "*", "isi": ["Jenis-Jenis Mesin Perkakas dan Produksi serta Perlengkapannya"], "sesi": [["Jenis-Jenis Mesin Perkakas dan Produksi serta Perlengkapannya"], ["Jenis-Jenis Mesin Perkakas dan Produksi serta Perlengkapannya"], ["Jenis-Jenis Mesin Perkakas dan Produksi serta Perlengkapannya"], ["Jenis-Jenis Mesin Perkakas dan Produksi serta Perlengkapannya"]]},
  {"id": "ptp5", "judul": "Ahli K3 PTP Hari 5 – Jenis-Jenis Penggerak Mula termasuk Transmisi Tenaga Mekanik dan Perlengkapannya", "grp": "*", "isi": ["Jenis-Jenis Penggerak Mula termasuk Transmisi Tenaga Mekanik dan Perlengkapannya"], "sesi": [["Jenis-Jenis Penggerak Mula termasuk Transmisi Tenaga Mekanik dan Perlengkapannya"], ["Jenis-Jenis Penggerak Mula termasuk Transmisi Tenaga Mekanik dan Perlengkapannya"], ["Jenis-Jenis Penggerak Mula termasuk Transmisi Tenaga Mekanik dan Perlengkapannya"], ["Jenis-Jenis Penggerak Mula termasuk Transmisi Tenaga Mekanik dan Perlengkapannya"]]},
  {"id": "ptp6", "judul": "Ahli K3 PTP Hari 6 – Pengelasan dan Pengujian Tidak Merusak (Non Destructive Test)", "grp": "*", "isi": ["Pengelasan dan Pengujian Tidak Merusak (Non Destructive Test)"], "sesi": [["Pengelasan dan Pengujian Tidak Merusak (Non Destructive Test)"], ["Pengelasan dan Pengujian Tidak Merusak (Non Destructive Test)"], ["Pengelasan dan Pengujian Tidak Merusak (Non Destructive Test)"], ["Pengelasan dan Pengujian Tidak Merusak (Non Destructive Test)"]]},
  {"id": "ptp7", "judul": "Ahli K3 PTP Hari 7 – Jenis-Jenis Tanur (Furnace), Kiln dan Perlengkapannya", "grp": "*", "isi": ["Jenis-Jenis Tanur (Furnace), Kiln dan Perlengkapannya"], "sesi": [["Jenis-Jenis Tanur (Furnace), Kiln dan Perlengkapannya"], ["Jenis-Jenis Tanur (Furnace), Kiln dan Perlengkapannya"], ["Jenis-Jenis Tanur (Furnace), Kiln dan Perlengkapannya"], ["Jenis-Jenis Tanur (Furnace), Kiln dan Perlengkapannya"]]},
  {"id": "ptp8", "judul": "Ahli K3 PTP Hari 8 – Kelistrikan dan Alat Kontrol Otomatis", "grp": "*", "isi": ["Kelistrikan dan Alat Kontrol Otomatis"], "sesi": [["Kelistrikan dan Alat Kontrol Otomatis"], ["Kelistrikan dan Alat Kontrol Otomatis"], ["Kelistrikan dan Alat Kontrol Otomatis"], ["Kelistrikan dan Alat Kontrol Otomatis"]]},
  {"id": "ptp9", "judul": "Ahli K3 PTP Hari 9 – Pemeriksaan/Pengujian Tanur (Furnace) dan Kiln", "grp": "*", "isi": ["Pemeriksaan/Pengujian Tanur (Furnace) dan Kiln"], "sesi": [["Pemeriksaan/Pengujian Tanur (Furnace) dan Kiln"], ["Pemeriksaan/Pengujian Tanur (Furnace) dan Kiln"], ["Pemeriksaan/Pengujian Tanur (Furnace) dan Kiln"], ["Pemeriksaan/Pengujian Tanur (Furnace) dan Kiln"]]},
  {"id": "ptp10", "judul": "Ahli K3 PTP Hari 10 – Pemeriksaan/Pengujian Penggerak Mula termasuk Transmisi Tenaga Mekanik", "grp": "*", "isi": ["Pemeriksaan/Pengujian Penggerak Mula termasuk Transmisi Tenaga Mekanik"], "sesi": [["Pemeriksaan/Pengujian Penggerak Mula termasuk Transmisi Tenaga Mekanik"], ["Pemeriksaan/Pengujian Penggerak Mula termasuk Transmisi Tenaga Mekanik"], ["Pemeriksaan/Pengujian Penggerak Mula termasuk Transmisi Tenaga Mekanik"], ["Pemeriksaan/Pengujian Penggerak Mula termasuk Transmisi Tenaga Mekanik"]]},
  {"id": "ptp11", "judul": "Ahli K3 PTP Hari 11 – Teknik Pondasi & Pemeriksaan dan Pengujian Pondasi", "grp": "*", "isi": ["Teknik Pondasi", "Pemeriksaan dan Pengujian Pondasi"], "sesi": [["Teknik Pondasi"], ["Teknik Pondasi"], ["Pemeriksaan dan Pengujian Pondasi"], ["Pemeriksaan dan Pengujian Pondasi"]]},
  {"id": "ptp12", "judul": "Ahli K3 PTP Hari 12 – Pemeriksaan/Pengujian Mesin Perkakas dan Produksi", "grp": "*", "isi": ["Pemeriksaan/Pengujian Mesin Perkakas dan Produksi"], "sesi": [["Pemeriksaan/Pengujian Mesin Perkakas dan Produksi"], ["Pemeriksaan/Pengujian Mesin Perkakas dan Produksi"], ["Pemeriksaan/Pengujian Mesin Perkakas dan Produksi"], ["Pemeriksaan/Pengujian Mesin Perkakas dan Produksi"]]},
  {"id": "ptp13", "judul": "Ahli K3 PTP Hari 13 – Penyusunan Inspection Test Plan (ITP)", "grp": "*", "isi": ["Penyusunan Inspection Test Plan (ITP)"], "sesi": [["Penyusunan Inspection Test Plan (ITP)"], ["Penyusunan Inspection Test Plan (ITP)"], ["Penyusunan Inspection Test Plan (ITP)"], ["Penyusunan Inspection Test Plan (ITP)"]]},
  {"id": "ptp14", "judul": "Ahli K3 PTP Hari 14 – Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)", "grp": "*", "isi": ["Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)"], "sesi": [["Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)"], ["Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)"], ["Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)"], ["Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)"]]},
  {"id": "ptp15", "judul": "Ahli K3 PTP Hari 15 – Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)", "grp": "*", "isi": ["Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)"], "sesi": [["Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)"], ["Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)"], ["Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)"], ["Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)"]]},
  {"id": "ptp16", "judul": "Ahli K3 PTP Hari 16 – Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar) dst.", "grp": "*", "isi": ["Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)", "Mekanikal Teknik Terapan/ Elemen Mesin"], "sesi": [["Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)"], ["Dasar - Dasar Penilaian Perhitungan Konstruksi Pesawat Tenaga dan Produksi (Standar)"], ["Mekanikal Teknik Terapan/ Elemen Mesin"], ["Mekanikal Teknik Terapan/ Elemen Mesin"]]},
  {"id": "ptp17", "judul": "Ahli K3 PTP Hari 17 – Membaca Gambar Teknik & Proses Pembuatan, Pemasangan dan Perbaikan/Modifikasi", "grp": "*", "isi": ["Membaca Gambar Teknik", "Proses Pembuatan, Pemasangan dan Perbaikan/Modifikasi"], "sesi": [["Membaca Gambar Teknik"], ["Membaca Gambar Teknik"], ["Proses Pembuatan, Pemasangan dan Perbaikan/Modifikasi"], ["Proses Pembuatan, Pemasangan dan Perbaikan/Modifikasi"]]},
  {"id": "ptp18", "judul": "Ahli K3 PTP Hari 18 – Pengetahuan Bahan & Korosi dan Pencegahannya", "grp": "*", "isi": ["Pengetahuan Bahan", "Korosi dan Pencegahannya"], "sesi": [["Pengetahuan Bahan"], ["Pengetahuan Bahan"], ["Korosi dan Pencegahannya"], ["Korosi dan Pencegahannya"]]},
  {"id": "ptp19", "judul": "Ahli K3 PTP Hari 19 – Praktek Kerja Lapangan I (Mesin Penggerak Mula)", "grp": "*", "isi": ["Praktek Kerja Lapangan I (Mesin Penggerak Mula)"], "sesi": [["Praktek Kerja Lapangan I (Mesin Penggerak Mula)"], ["Praktek Kerja Lapangan I (Mesin Penggerak Mula)"], ["Praktek Kerja Lapangan I (Mesin Penggerak Mula)"], ["Praktek Kerja Lapangan I (Mesin Penggerak Mula)"]]},
  {"id": "ptp20", "judul": "Ahli K3 PTP Hari 20 – Praktek Kerja Lapangan II (Mesin Perkakas dan Produksi)", "grp": "*", "isi": ["Praktek Kerja Lapangan II (Mesin Perkakas dan Produksi)"], "sesi": [["Praktek Kerja Lapangan II (Mesin Perkakas dan Produksi)"], ["Praktek Kerja Lapangan II (Mesin Perkakas dan Produksi)"], ["Praktek Kerja Lapangan II (Mesin Perkakas dan Produksi)"], ["Praktek Kerja Lapangan II (Mesin Perkakas dan Produksi)"]]},
  {"id": "ptp21", "judul": "Ahli K3 PTP Hari 21 – Praktek Kerja Lapangan III (Furnace / Kiln)", "grp": "*", "isi": ["Praktek Kerja Lapangan III (Furnace / Kiln)"], "sesi": [["Praktek Kerja Lapangan III (Furnace / Kiln)"], ["Praktek Kerja Lapangan III (Furnace / Kiln)"], ["Praktek Kerja Lapangan III (Furnace / Kiln)"], ["Praktek Kerja Lapangan III (Furnace / Kiln)"]]},
  {"id": "ptp22", "judul": "Ahli K3 PTP Hari 22 – Penyusunan Laporan Riksa Uji", "grp": "*", "isi": ["Penyusunan Laporan Riksa Uji"], "sesi": [["Penyusunan Laporan Riksa Uji"], ["Penyusunan Laporan Riksa Uji"], ["Penyusunan Laporan Riksa Uji"], ["Penyusunan Laporan Riksa Uji"]]},
  {"id": "ptp23", "judul": "Ahli K3 PTP Hari 23 – Penyusunan Laporan Riksa Uji", "grp": "*", "isi": ["Penyusunan Laporan Riksa Uji"], "sesi": [["Penyusunan Laporan Riksa Uji"], ["Penyusunan Laporan Riksa Uji"], ["Penyusunan Laporan Riksa Uji"], ["Penyusunan Laporan Riksa Uji"]]},
  {"id": "ptp24", "judul": "Ahli K3 PTP Hari 24 – Ujian Tulis Online di Teman K3", "grp": "*", "isi": ["Ujian Tulis Online di Teman K3"], "sesi": [["Ujian Tulis Online di Teman K3"], ["Ujian Tulis Online di Teman K3"], ["Ujian Tulis Online di Teman K3"], ["Ujian Tulis Online di Teman K3"]]},
  {"id": "ptp25", "judul": "Ahli K3 PTP Hari 25 – Seminar & Interview", "grp": "*", "isi": ["Seminar", "Interview"], "sesi": [["Seminar"], ["Seminar"], ["Interview"], ["Interview"]]},
  {"id": "ptp26", "judul": "Ahli K3 PTP Hari 26 – Penyusunan OJT", "grp": "*", "isi": ["Penyusunan OJT"], "sesi": [["Penyusunan OJT"], ["Penyusunan OJT"], ["Penyusunan OJT"], ["Penyusunan OJT"]]}
];
const naraNew = () => ({ kid: "", nama: "", nip: "", inst: "", mid: "", mtxt: "", ttd: "" });
const NR_KEY = /^(\d{4}-\d{2}-\d{2})(?:_(\d+))?$/, NR_MAX = 4;
const nrIso = k => (NR_KEY.exec(k) || [])[1] || "";
const nrOff = (L, k) => !!(L && L.nrOff && L.nrOff[k]);
const nrKeys = (L, d) => nrOff(L, d) ? [] : [d, ...Object.keys(L.nr || {}).filter(k => { const m = NR_KEY.exec(k); return m && m[1] === d && m[2] && !nrOff(L, k); }).sort((a, b) => +a.split("_")[1] - +b.split("_")[1])];
const nrKosong = r => !(r && (r.kid || r.nama || r.mtxt || r.ttd || r.inst));
const nrCetak = (L, days) => days.flatMap(d => nrKeys(L, d).filter((k, i) => i === 0 || !nrKosong((L.nr || {})[k])));
const kelasKey = l => "k" + fnv(String(l)).split(":")[0];
const nrOnline = r => !!r && /kemnaker/i.test([r.kid, r.nama, r.inst].join(" "));
const nrEf = r => (r && r.kid ? r : naraNew());
function nrMigrasi(ev) { // isian narasumber per alat (versi sebelumnya, lap.nrk) digabung ke satu isian bersama (lap.nr); yang sudah terisi tidak ditimpa
  const L = ev && ev.lap; if (!L || !L.nrk || !Object.keys(L.nrk).length || isB3(ev.acara)) return; // B3: isian per program dipertahankan
  L.nr = L.nr || {};
  Object.keys(L.nrk).forEach(kk => Object.keys(L.nrk[kk] || {}).forEach(d => { const r = L.nrk[kk][d]; if (r && r.kid && !(L.nr[d] && L.nr[d].kid)) L.nr[d] = { ...r }; }));
  L.nrk = {};
}
const lapDefault = () => ({
  nilai: true, evalT: false, hasil: true, harian: true, nara: true, selfie: false, sem: null, rundown: null, nr: {}, nrk: {}, nrOffK: {}, batch: "", nKota: "", nTgl: "",
  s1: { jab: "PENGAWAS KETENAGAKERJAAN\nSULAWESI TENGAH", nama: "", nip: "", ttd: "" },
  s2: { jab: "AHLI PENANGGULANGAN KEBAKARAN", nama: "", ttd: "" },
  hari: {}
});
const AHLI_RX = /ahli[^()/]*(muda[^()/]*(lingkungan|\blk\b)|lingkungan\s*kerja|pesawat\s*angkat|pesawat\s*angkut|\bpapa\b|kebakaran|damkar|pesawat\s*tenaga|\bptp\b)/i;
const ahliOn = a => { if (!a) return false; const t = [a.kegiatan, ...kelasList(a), a.kelasDamkar ? "Kelas " + a.kelasDamkar : ""].join(" | "); return AHLI_RX.test(t); };
const semOn = ev => { const L = (ev && ev.lap) || {}; return L.sem != null ? !!L.sem : ahliOn(ev && ev.acara); };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function kelasList(a) {
  const o = [], src = Array.isArray(a && a.kelas) ? a.kelas : String((a && a.kelas) || "").split(/\r?\n/);
  src.forEach(k => { k = String(k == null ? "" : k).replace(/\s+/g, " ").trim(); if (k && !o.includes(k)) o.push(k); });
  return o;
}
const J_DAMKAR = "K3 PENANGGULANGAN KEBAKARAN", J_ANGKAT = "K3 PESAWAT ANGKAT PESAWAT ANGKUT";
const B3_PROG = ["Petugas Penyelamat Ruang Terbatas (Rescuer Ruang Terbatas)", "Petugas Kimia", "Petugas K3 Asbes", "Petugas K3 Pestisida", "Teknisi K3 Deteksi Gas", "Ahli K3 Muda Bidang Lingkungan Kerja", "Ahli K3 Bidang Lingkungan Kerja Madya", "Ahli K3 Bidang Lingkungan Kerja Utama", "Ahli K3 Bidang Kimia", "Trainer Bidang Lingkungan Kerja dan Bahan Berbahaya (ALPK3I)", "Teknisi Ruang Terbatas"];
const PROG_BID = {
  b3: { j: "K3 LINGKUNGAN KERJA BAHAN BERBAHAYA DAN BERACUN", s: "K3 LKBB", n: "B3 (Lingkungan Kerja)", prog: B3_PROG },
  ptp: { j: "K3 PESAWAT TENAGA DAN PRODUKSI", s: "K3 PTP", n: "PTP (Pesawat Tenaga dan Produksi)", grup: [["Ahli K3 & Teknisi", ["Ahli K3 Pesawat Tenaga dan Produksi", "Teknisi Pesawat Tenaga dan Produksi"]], ["Operator Penggerak Mula", ["Operator Engine Biogas", "Operator Kincir Angin", "Operator Kompresor", "Operator Kompresor Gas", "Operator Motor Diesel", "Operator Pompa Air", "Operator Turbin", "Operator Turbin Air", "Operator Turbin Gas"]], ["Operator Mesin Produksi & Perkakas", ["Operator Batching Plant", "Operator Charging Machine", "Operator Cone Penetratiion Testing Rig", "Operator Converter", "Operator Mesin Nut Kernel", "Operator Mesin Amplas", "Operator Mesin Batch Off", "Operator Mesin Blasting", "Operator Mesin Blister", "Operator Mesin Bubut", "Operator Mesin Clinching", "Operator Mesin Coating", "Operator Mesin Coding", "Operator Mesin Cogpad", "Operator Mesin Cone Mill", "Operator Mesin Convering", "Operator Mesin Corrugated", "Operator Mesin Daur Ulang", "Operator Mesin Desulfurisasi", "Operator Mesin Detektor Logam", "Operator Mesin Dipping", "Operator Mesin Extruksi", "Operator Mesin Fermentasi", "Operator Mesin Filter", "Operator Mesin Finishing", "Operator Mesin Frais", "Operator Mesin Gergaji Rantai", "Operator Mesin Gerinda", "Operator Mesin Granulasi", "Operator Mesin Gurdi", "Operator Mesin Inspeksi", "Operator Mesin Jahit", "Operator Mesin Kegging", "Operator Mesin Konversi", "Operator Mesin Label", "Operator Mesin Manufacturing", "Operator Mesin Methanasi", "Operator Mesin Molding", "Operator Mesin Pasteurisasi", "Operator Mesin Pasteurisasi UHT", "Operator Mesin Patri", "Operator Mesin Pelapis", "Operator Mesin Pelapis Isolator", "Operator Mesin Pelapis Tablet", "Operator Mesin Pelurus", "Operator Mesin Pembersih Botol", "Operator Mesin Pembuat Ban", "Operator Mesin Pembuat Gelas Plastik", "Operator Mesin Pembuat Mie", "Operator Mesin Pembuat Pegas", "Operator Mesin Pembuat Plate", "Operator Mesin Pembuat Tabung", "Operator Mesin Pemintal", "Operator Mesin Pemisah", "Operator Mesin Penarik", "Operator Mesin Pencacah", "Operator Mesin Pencetak", "Operator Mesin Pengaduk", "Operator Mesin Pengecatan", "Operator Mesin Pengemas", "Operator Mesin Pengering", "Operator Mesin Penggulung", "Operator Mesin Penghancur", "Operator Mesin Pengisi", "Operator Mesin Pengisian", "Operator Mesin Pengolah Debu", "Operator Mesin Pengolah Makanan", "Operator Mesin Pengolahan Air Limbah", "Operator Mesin Penuang", "Operator Mesin Penulisan", "Operator Mesin Penutup Botol", "Operator Mesin Penyambung", "Operator Mesin Penyemprot", "Operator Mesin Penyusun", "Operator Mesin Perakit", "Operator Mesin Perakitan", "Operator Mesin Pilin", "Operator Mesin Pintal", "Operator Mesin Potong Laser", "Operator Mesin Press", "Operator Mesin Proses Elektrik", "Operator Mesin Reduksi", "Operator Mesin Reforming", "Operator Mesin Reliever", "Operator Mesin Removal CO2", "Operator Mesin Roll Logam", "Operator Mesin Sekrap", "Operator Mesin Senai", "Operator Mesin Sterilisasi", "Operator Mesin Tapping", "Operator Mesin Tekuk", "Operator Mesin Tempa", "Operator Mesin Tipler Thresher", "Operator Mesin Utility Refrigerant", "Operator Mesin Viewing", "Operator Mesin Wetline"]], ["Operator Tanur", ["Operator Basic Oxygen Furnace", "Operator Blast Furnace", "Operator Crucible Furnace", "Operator Cupola Furnace", "Operator Electric Arc Furnace (EAF)", "Operator Gas Furnace", "Operator Ladel", "Operator Oven/Kiln", "Operator Tanur Induksi"]]] }, // semua Non Kelas (berkas TemanK3 tanpa keterangan kelas)
  pubt: { j: "K3 PESAWAT UAP, BEJANA TEKANAN DAN TANGKI TIMBUN", s: "K3 PUBT", n: "PUBT (Pesawat Uap, Bejana Tekanan & Tangki Timbun)", prog: ["Operator Pesawat Uap Kelas 1", "Operator Pesawat Uap Kelas 2", "Teknisi Pesawat Uap", "Teknisi Bejana Tekanan dan Tangki Timbun", "Ahli K3 Bidang Pesawat Uap dan Bejana Tekanan", "Trainer Bidang Pesawat Uap dan Bejana Tekanan (ALPK3I)"] },
  kesehatan: { j: "K3 KESEHATAN KERJA", s: "K3 Kesehatan Kerja", n: "Kesehatan Kerja", prog: ["Dokter Perusahaan (Hiperkes)", "Petugas P3K di Tempat Kerja", "Trainer Bidang Kesehatan Kerja (ALPK3I)", "Dokter Pemeriksa Kesehatan Tenaga Kerja", "Petugas P2HIV di Tempat Kerja"] },
  ketinggian: { j: "K3 BEKERJA PADA KETINGGIAN", s: "K3 Ketinggian", n: "Bekerja Pada Ketinggian", prog: ["Tenaga Kerja Bangunan Tinggi Tingkat 1", "Tenaga Kerja Bangunan Tinggi Tingkat 2", "Tenaga Kerja Pada Ketinggian Tingkat 1", "Tenaga Kerja Pada Ketinggian Tingkat 2", "Tenaga Kerja Pada Ketinggian Tingkat 3", "Trainer Bidang Bekerja Pada Ketinggian (ALPK3I)"] },
  listrik: { j: "K3 LISTRIK", s: "K3 Listrik", n: "Listrik", prog: ["Teknisi K3 Listrik", "Ahli K3 Bidang Listrik", "Trainer Bidang Listrik (ALPK3I)"] },
  konstruksi: { j: "K3 KONSTRUKSI DAN BANGUNAN", s: "K3 Konstruksi", n: "Konstruksi dan Bangunan", prog: ["Teknisi K3 Perancah", "Supervisor Perancah", "Ahli Muda K3 Konstruksi", "Ahli Madya K3 Konstruksi", "Ahli Utama K3 Konstruksi", "Trainer Bidang Konstruksi dan Bangunan (ALPK3I)"] }
};
const isProgJ = j => Object.prototype.hasOwnProperty.call(PROG_BID, j || "");
const isB3 = a => !!a && isProgJ(a.jenis);
const isPtp = a => !!a && a.jenis === "ptp";
const judulBid = a => (PROG_BID[a && a.jenis] || PROG_BID.b3).j;
const judulProgKelas = (a, k) => `${judulBid(a)} (${String(k).toUpperCase()})`;
const FOTO_SATU = [{ kelas: "teknisi ruang terbatas", awal: "2026-10-29", akhir: "2026-11-02" }, { kelas: "deteksi gas", awal: "2026-10-24", akhir: "2026-10-26" }, { kelas: "petugas k3 kimia", awal: "2026-10-27", akhir: "2026-11-01" }];
const fotoSatu = a => {
  if (!a || a.jenis !== "b3") return false;
  let h = []; try { h = hariList(a).filter(Boolean); } catch (e) { }
  if (!h.length) return false;
  const ks = kelasList(a).map(x => String(x || "").replace(/\s+/g, " ").trim().toLowerCase());
  return FOTO_SATU.some(r => h[0] >= r.awal && h[h.length - 1] <= r.akhir && ks.some(k => k.includes(r.kelas)));
};
const fotoDua = a => !!a && !fotoSatu(a) && (!!a.damkar || isB3(a));
const FOTO_KEYS = ["foto", "foto2", "foto3", "foto4", "foto5", "foto6"], KELAS_FOTO5 = "ahli k3 muda lingkungan kerja", KELAS_FOTO5B = "ahli k3 muda bidang lingkungan kerja", KELAS_FOTO6 = "ahli k3 pesawat tenaga dan produksi";
const fotoN = (a, p) => {
  if (!a) return 1;
  if (fotoSatu(a)) return 1;
  if (isB3(a)) { const ks = kelasList(a), kl = String((p && p.kelas) || "").trim() || (ks.length === 1 ? ks[0] : ""); const kn = kl.replace(/\s+/g, " ").toLowerCase(); if (kn === KELAS_FOTO5 || kn === KELAS_FOTO5B) return 5; if (kn === KELAS_FOTO6) return 6; }
  return fotoDua(a) ? 2 : 1;
};
const fotoKeysP = (a, p) => FOTO_KEYS.slice(0, fotoN(a, p));
const adaFoto = p => FOTO_KEYS.some(k => !!p[k]);
const JAB_AHLI_LAMA = "AHLI PENANGGULANGAN KEBAKARAN";
const JAB_AHLI = { damkar: "AHLI K3 KEBAKARAN", angkat: "AHLI K3 PESAWAT ANGKAT DAN PESAWAT ANGKUT", b3: "AHLI K3 LINGKUNGAN KERJA", ptp: "AHLI K3 PESAWAT TENAGA DAN PRODUKSI", pubt: "AHLI K3 PESAWAT UAP DAN BEJANA TEKANAN", kesehatan: "AHLI K3 KESEHATAN KERJA", ketinggian: "AHLI K3 BEKERJA PADA KETINGGIAN", listrik: "AHLI K3 LISTRIK", konstruksi: "AHLI K3 KONSTRUKSI" };
const jabAhliAuto = a => (a && (JAB_AHLI[a.jenis] || (a.damkar ? JAB_AHLI.damkar : ""))) || JAB_AHLI_LAMA;
const jabAhliManual = j => { const t = String(j || "").trim(); return t && t !== JAB_AHLI_LAMA ? t : ""; };
const jabAhli = ev => jabAhliManual(ev && ev.lap && ev.lap.s2 && ev.lap.s2.jab) || jabAhliAuto(ev && ev.acara);
const ahliNilai = ev => { // penandatangan Ahli K3 Daftar Nilai (2026-12-27): otomatis dari Absensi Narasumber (Ahli K3 / evaluator praktek), cadangan isian manual s2
  const L = (ev && ev.lap) || {}, s2 = L.s2 || {}, a = (ev && ev.acara) || {}, days = hariList(a).filter(Boolean);
  const rows = nrCetak(L, days).map(k => nrEf((L.nr || {})[k])).filter(x => String(x.nama || "").trim());
  const grp = x => (NARA_KAT.find(n => n.id === x.kid) || {}).grp || "", isAhli = x => grp(x) === "ahli" || /ahli\s*k3/i.test(x.inst || "");
  const isEp = x => { const m = x.mid ? MATERI_KAT.find(y => y.id === x.mid) : null; return /evaluasi\s*prakti?e?k/i.test((x.mtxt || "") + " " + (m ? m.judul + " " + (m.isi || []).join(" ") : "")); };
  const bukan = x => /kemnaker|wasnaker|pengawas|dinas/i.test((x.inst || "") + " " + grp(x) + " " + x.nama);
  const pil = rows.filter(x => isAhli(x) && isEp(x)).pop() || rows.filter(isAhli).pop() || rows.filter(x => isEp(x) && !bukan(x)).pop();
  if (!pil) return { ...s2, jab: jabAhli(ev) };
  const nm = String(pil.nama).trim(), sm = rows.filter(x => String(x.nama).trim().toLowerCase() === nm.toLowerCase() && x.ttd).pop();
  const ttd = (sm && sm.ttd) || (String(s2.nama || "").trim().toLowerCase() === nm.toLowerCase() ? s2.ttd || "" : "");
  return { jab: jabAhli(ev), nama: nm, nip: "", ttd, auto: 1 };
};
const jenisOf = a => a.jenis != null && a.jenis !== "" ? a.jenis : ((a.kegiatan || "").trim() || a.damkar || a.papa ? "lain" : "");
const angkatLabel = ks => {
  const u = ks.map(x => String(x).toUpperCase().replace(/\s+/g, " ").trim()).filter(Boolean), tanpa = x => /^(AHLI|TEKNISI|TRAINER|SUPERVISI)\b/.test(x), rig = u.filter(x => /RIGGER/.test(x) && !tanpa(x)), lain = u.filter(x => !/RIGGER/.test(x) && !tanpa(x)), o = u.filter(tanpa);
  if (lain.length) o.unshift("OPERATOR " + lain.join(" / "));
  rig.forEach(x => { x = x.replace(/^OPERATOR\s+/, "").replace(/^JURU\s+IKAT\s+/, ""); o.push("JURU IKAT " + x); });
  return o.join(" / ");
};
const judulAngkatKelas = k => `${J_ANGKAT} (${angkatLabel([k])})`;
function kelasEv(ev, k) {
  const ks = kelasList(ev.acara), a = ev.acara, kg = (a.kegiatan || "").trim(), hk = hariKelas(ev, k);
  const out = {
    ...ev, kelasNama: k,
    peserta: ev.peserta.filter(p => (p.nama || "").trim() && (k ? p.kelas === k : !ks.includes(p.kelas))),
    acara: { ...a, kegiatan: k ? (a.jenis === "angkat" ? judulAngkatKelas(k) : isB3(a) ? judulProgKelas(a, k) : (kg ? kg + " \u2013 " + k : k)) : a.kegiatan, ...(hk ? { hari: hk, tanggal: hk[0], tanggal2: hk[hk.length - 1] } : {}) }, // alat selain Kelas 1: hanya 4 hari pertama
    lap: isB3(a) // B3: narasumber tiap program sendiri-sendiri (lap.nrk[kunciProgram]); alat lain: satu isian untuk semua
      ? { ...ev.lap, nr: ((ev.lap.nrk || {})[kelasKey(k)]) || {}, nrOff: ((ev.lap.nrOffK || {})[kelasKey(k)]) || {}, nrHari: hariKelas(ev, k) }
      : { ...ev.lap, nr: ev.lap.nr || {}, nrHari: hariKelas(ev, k) } // narasumber: satu isian untuk semua alat; hari yang dicetak mengikuti kelas
  };
  if (k && out.lap.hari) { const kk = kelasKey(k); out.lap = { ...out.lap, hari: Object.fromEntries(Object.entries(out.lap.hari).map(([d, h]) => [d, !h ? h : h.mk && h.mk[kk] ? { ...h, materi: h.mk[kk] } : { ...h, materi: materiAlat(h.materi, k, ks) }])) }; } // Dokumentasi Harian: materi khusus alat ini (bila diisi) menggantikan materi umum hari itu
  return out;
}
const alatTampil = k => /rigger/i.test(k) && !/juru\s*ikat|^supervisi/i.test(k) ? "Juru Ikat " + k : k;
function materiAlat(m, k, ks) {
  let t = String(m || ""); if (!t || !k) return t;
  const lc = t.toLowerCase(), lain = (ks || []).filter(x => x && x !== k && lc.includes(String(x).toLowerCase())).sort((a, b) => b.length - a.length);
  if (!lain.length || lc.includes(String(k).toLowerCase())) return t; // materi sudah menyebut alat ini (mis. gabungan beberapa alat): biarkan
  const kt = alatTampil(k), esc = x => String(x).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
  lain.forEach(x => { t = t.replace(new RegExp("(?:operator\\s+|juru\\s*ikat\\s+)?" + esc(x), "ig"), kt); });
  return t;
}
function kelasGroups(ev) { // [{kelas, ev}] ; bukan PAPA = satu kelompok tanpa nama kelas
  if (!ev.acara.papa) return [{ kelas: "", ev }];
  nrMigrasi(ev);
  const out = [];
  [...kelasList(ev.acara), ""].forEach(k => { const e = kelasEv(ev, k); if (e.peserta.length) out.push({ kelas: k, ev: e }); });
  return out.length ? out : [{ kelas: "", ev: kelasEv(ev, "") }];
}
const judulDasar = a => ((a && a.jenis) === "angkat" ? J_ANGKAT : isProgJ(a && a.jenis) ? judulBid(a) : String((a && a.kegiatan) || "").trim());
const meta = x => {
  const named = x.peserta.filter(p => (p.nama || "").trim() && !p.batal);
  return { id: x.id, created: x.created, updated: Date.now(), kegiatan: x.acara.kegiatan, jenis: jenisOf(x.acara), kelas: x.acara.jenis === "damkar" ? (x.acara.kelasDamkar ? "Kelas " + x.acara.kelasDamkar : "") : kelasList(x.acara).join(", "), tanggal: x.acara.tanggal, tanggal2: x.acara.tanggal2, hari: hariList(x.acara).filter(Boolean),
           tempat: x.acara.tempat, ...(x.acara.pjk3 === "jabar" ? { pjk3: "jabar" } : {}), ...(x.acara.mkJid ? { mkJid: x.acara.mkJid } : {}), n: named.length, foto: named.filter(p => fotoOk(p, x.acara)).length, ttd: !!x.acara.ttd,
           cloud: !!(x.sync && x.sync.at && (x.sync.sv || 0) >= (x.sync.v || 0)), ru: (x.sync && x.sync.ru) || 0 }; // ru = waktu 'Diperbarui' di Drive yang terakhir cocok dengan salinan ini
};
const fmtTglPendek = iso => {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00");
  return isNaN(d) ? "" : new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(d);
};
const joinDan = l => l.length > 1 ? l.slice(0, -1).join(", ") + " dan " + l[l.length - 1] : (l[0] || "");
function hariTanggal(a, days) {
  days = (days || hariList(a)).filter(Boolean);
  if (!days.length) return "";
  if (days.length === 1) return fmtTglPendek(days[0]);
  const ds = days.map(toD);
  const bln = d => new Intl.DateTimeFormat("id-ID", { month: "long" }).format(d);
  const runs = [];
  ds.forEach((d, i) => { if (i && Math.round((d - ds[i - 1]) / 864e5) === 1) runs[runs.length - 1].push(d); else runs.push([d]); });
  const tgl = joinDan(runs.map((r, i) => {
    const s = r[0], e = r[r.length - 1], nx = runs[i + 1] && runs[i + 1][0];
    const cross = s.getMonth() !== e.getMonth() || s.getFullYear() !== e.getFullYear();
    let t = String(s.getDate());
    if (cross) t += ` ${bln(s)}${s.getFullYear() !== e.getFullYear() ? " " + s.getFullYear() : ""}`;
    if (r.length > 1) t += ` – ${e.getDate()}`;
    if (cross || !nx || nx.getMonth() !== e.getMonth() || nx.getFullYear() !== e.getFullYear()) t += ` ${bln(e)}`;
    if (!nx || nx.getFullYear() !== e.getFullYear()) t += ` ${e.getFullYear()}`;
    return t;
  }));
  return tgl;
}
const jam = t => (t || "").replace(":", ".");
function waktu(a) {
  if (!a.jamMulai && !a.jamSelesai) return "";
  const s = a.jamSelesai ? `${jam(a.jamMulai)} – ${jam(a.jamSelesai)}` : `${jam(a.jamMulai)} – selesai`;
  return `${s} ${a.zona || ""}`.trim();
}
const dots = "................................";
const CAM = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
let PAGE_X = "";
const page = (inner, cls) => `<section class="page ${cls}${/pg-lap/.test(cls) && PAGE_X ? " " + PAGE_X : ""}"><img class="kop-head" src="${KOP_HEAD}" alt=""><div class="content">${inner}</div><img class="kop-foot" src="${KOP_FOOT}" alt=""></section>`;
const v = x => esc(x) || "&nbsp;";
const DK_PER = 4, MAX_DAYS = 35;
const toD = iso => { const d = new Date((iso || "") + "T00:00:00"); return isNaN(d) ? null : d; };
const isoOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function hariList(a) {
  if (Array.isArray(a.hari) && a.hari.length) {
    const u = [...new Set(a.hari.filter(Boolean))].sort();
    return u.length ? u.slice(0, MAX_DAYS) : [""];
  }
  const s = toD(a.tanggal); if (!s) return [""];
  let e = toD(a.tanggal2); if (!e || e < s) e = s;
  const out = [];
  for (const d = new Date(s); d <= e && out.length < MAX_DAYS; d.setDate(d.getDate() + 1)) out.push(isoOf(d));
  return out;
}
const HARI_TABEL = 7, HARI_SATU = 7;
function hariGrup(days) {
  if (days.length <= HARI_SATU) return [days];
  const n = Math.ceil(days.length / HARI_TABEL), base = Math.floor(days.length / n), extra = days.length % n, out = [];
  for (let g = 0, i = 0; g < n; g++) { const sz = base + (g < extra ? 1 : 0); out.push(days.slice(i, i + sz)); i += sz; } // dibagi rata: lembar awal dapat 1 hari lebih bila tidak habis dibagi
  return out;
}
const hariPendek = iso => { const d = toD(iso); return d ? d.getDate() + "/" + (d.getMonth() + 1) + "/" + String(d.getFullYear()).slice(2) : ""; };
const BLN_UP = i => BULAN[i].toUpperCase();
function rentangUp(days) { // "20 – 22 AGUSTUS 2026"
  const ds = days.map(toD).filter(Boolean); if (!ds.length) return "";
  const s = ds[0], e = ds[ds.length - 1];
  if (+s === +e) return `${s.getDate()} ${BLN_UP(s.getMonth())} ${s.getFullYear()}`;
  if (s.getFullYear() !== e.getFullYear()) return `${s.getDate()} ${BLN_UP(s.getMonth())} ${s.getFullYear()} – ${e.getDate()} ${BLN_UP(e.getMonth())} ${e.getFullYear()}`;
  if (s.getMonth() !== e.getMonth()) return `${s.getDate()} ${BLN_UP(s.getMonth())} – ${e.getDate()} ${BLN_UP(e.getMonth())} ${e.getFullYear()}`;
  return `${s.getDate()} – ${e.getDate()} ${BLN_UP(e.getMonth())} ${e.getFullYear()}`;
}
function lapTexts(ev) {
  const a = ev.acara, L = ev.lap || lapDefault(), days = hariList(a).filter(Boolean);
  const kota = (L.nKota || a.kota || "").trim(), iso = L.nTgl || days[days.length - 1] || "", d = toD(iso);
  const tglTtd = d ? `${new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(d).toLowerCase()} ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}` : "";
  const batch = (L.batch || "").trim().toUpperCase();
  return {
    keg: (a.kegiatan || "").trim().toUpperCase(),
    tgl1: (days.length ? hariTanggal(a, days).toUpperCase().replace(/ – /g, "-") + ` (${days.length} HARI)` : "") + (batch ? ` (${batch})` : ""),
    rentang: rentangUp(days), batch,
    ttd: `${kota}${kota && tglTtd ? ", " : ""}${tglTtd}`,
    days: days.map((iso, i) => { const x = toD(iso); return { iso, title: `DAY ${i + 1} (${x.getDate()} ${BLN_UP(x.getMonth())} ${x.getFullYear()})` }; })
  };
}
const FMT2 = ev => +((ev && ev.acara && ev.acara.fmt) || 0) >= 2;
const SKP_BID = [
  { k: "b3", n: "Lingkungan Kerja dan Bahan Berbahaya", bp: "Lingkungan Kerja Bahan Berbahaya Dan Beracun", no: "5/001228/AS.01.02.3370.6.14/VIII/2026", s: "29 Agustus 2028" },
  { k: "damkar", n: "Penanggulangan Kebakaran", bp: "Penanggulangan Kebakaran", no: "5/000291/AS.01.02.642.6.9/III/2025", s: "5 Maret 2027" },
  { k: "angkat", n: "Pesawat Angkat dan Pesawat Angkut", bp: "Pesawat Angkat Dan Pesawat Angkut", no: "5/000973/AS.01.02.1314.6.1/VIII/2025", s: "8 Agustus 2027" },
  { k: "ptp", n: "Pesawat Tenaga dan Produksi", bp: "Pesawat Tenaga Dan Produksi", no: "", s: "" },
  { k: "umum", n: "Keahlian K3 Umum", bp: "Keahlian K3 Umum", no: "5/000668/AS.01.02.343.6.15/V/2026", s: "20 Mei 2028" },
  { k: "konstruksi", n: "Konstruksi dan Bangunan", bp: "Konstruksi Dan Bangunan", no: "5/001106/AS.01.02.499.6.10/VII/2026", s: "31 Juli 2028" },
  { k: "listrik", n: "Listrik", bp: "Listrik", no: "5/000504/AS.01.02.565.6.6/IV/2026", s: "29 April 2028" },
  { k: "ketinggian", n: "Bekerja Pada Ketinggian", bp: "Bekerja Pada Ketinggian", no: "5/000748/AS.01.02.1120.6.13/VI/2025", s: "18 Juni 2027" },
  { k: "pubt", n: "Pesawat Uap, Bejana Tekanan dan Tangki Timbun", bp: "Pesawat Uap, Bejana Tekanan Dan Tangki Timbun", no: "5/000972/AS.01.02.1463.6.3/VIII/2025", s: "7 Agustus 2027" },
  { k: "kesehatan", n: "Kesehatan Kerja", bp: "Kesehatan Kerja", no: "5/000918/AS.01.01.1513.6.11/VI/2026", s: "28 Juni 2028" }
];
const skpTebak = t => { t = String(t || "").toLowerCase(); return /kebakaran|damkar/.test(t) ? "damkar" : /pesawat\s*angkat|angkut|crane|rigger|forklift/.test(t) ? "angkat" : /pesawat\s*tenaga|produksi/.test(t) ? "ptp" : /b3|bahan\s*berbahaya|lingkungan\s*kerja|deteksi\s*gas|ruang\s*terbatas|kimia/.test(t) ? "b3" : /listrik/.test(t) ? "listrik" : /ketinggian|tkpk|tkbt|rope\s*access/.test(t) ? "ketinggian" : /konstruksi|bangunan|perancah|scaffold/.test(t) ? "konstruksi" : /uap|bejana|boiler|tangki/.test(t) ? "pubt" : /kesehatan|p3k|first\s*aid|paramedis|dokter/.test(t) ? "kesehatan" : /umum/.test(t) ? "umum" : ""; };
const skpKey = a => { const j = a && a.jenis; if (j === "damkar" || j === "angkat" || isProgJ(j)) return j; if (a && a.damkar) return "damkar"; return (a && a.bidangSkp) || skpTebak(a && a.kegiatan) || "umum"; };
const skpBid = (a, meta) => { const k = skpKey(a), d = SKP_BID.find(x => x.k === k) || SKP_BID[4], m = ((meta || {})["skp-" + k] || {}).info || {}; return { ...d, no: m.no || d.no, s: m.s || d.s }; };
const ANGKA = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];
const terbilang = n => { n = Math.max(0, Math.floor(+n || 0)); if (n < 12) return ANGKA[n]; if (n < 20) return terbilang(n - 10) + " belas"; if (n < 100) return terbilang(Math.floor(n / 10)) + " puluh" + (n % 10 ? " " + terbilang(n % 10) : ""); if (n < 200) return "seratus" + (n % 100 ? " " + terbilang(n % 100) : ""); if (n < 1000) return terbilang(Math.floor(n / 100)) + " ratus" + (n % 100 ? " " + terbilang(n % 100) : ""); return String(n); };
const kapital = t => String(t || "").replace(/(^|\s)\S/g, x => x.toUpperCase());
const lpnUrut = ev => { // urutan & dokumen aktif format baru (kind, label, aktif)
  const L = ev.lap || {};
  return [["lp", "Laporan Penyelenggaraan", true], ["ln", "Daftar Nama Peserta", L.hasil], ["skp", "Lampiran SKP", true], ["ba", "Berita Acara", true], ["rd", "Rundown", rdOn(ev)], ["dh", "Daftar Hadir", true], ["sf", "Absen Selfie", L.selfie], ["nl", "Daftar Nilai", L.nilai], ["nr", "Absensi Narasumber", L.nara], ["dy", "Dok. Harian", L.harian], ["dk", "Dokumentasi Peserta", true]].filter(x => x[2]);
};
function lapPenye(ev, meta) { // data lembar Laporan Penyelenggaraan & Berita Acara (ev = kegiatan / kegiatan turunan satu kelas)
  const a = ev.acara, L = ev.lap || {}, days = hariList(a).filter(Boolean), j = a.jenis, kl = String(ev.kelasNama || "").trim(), sk = skpBid(a, meta);
  const ps = ev.peserta.filter(p => (p.nama || "").trim()), nC = ps.filter(p => p.batal).length, nT = ps.filter(p => !p.batal && p.hasil === "tidak").length, nL = ps.filter(p => !p.batal && p.hasil === "lulus").length;
  let alat = "-", kelas = "Non Kelas";
  if (j === "damkar" || a.damkar) kelas = a.kelasDamkar ? "Kelas " + a.kelasDamkar : "Non Kelas";
  else if (j === "angkat") { const m = /^(.*?)\s+(Kelas\s+\S+)$/i.exec(kl); alat = alatTampil(m ? m[1] : kl) || "-"; kelas = m ? m[2] : "Non Kelas"; }
  else if (isB3(a)) alat = kl || "-";
  const rows = nrCetak(L, days.filter(i => !L.nrHari || L.nrHari.includes(i))).map(k => nrEf((L.nr || {})[k])).filter(x => String(x.nama || "").trim());
  const evRx = /evaluasi\s*teori/i, kem = /kemnaker/i;
  const seen = new Set(), instr = [];
  rows.forEach(x => { const n = String(x.nama).trim(); if (evRx.test(x.mtxt || "") || kem.test(x.inst || "") || kem.test(n) || seen.has(n.toLowerCase())) return; seen.add(n.toLowerCase()); instr.push({ n, i: String(x.inst || "").trim() }); });
  const instOf = (n, d) => { const t = String(n || "").trim().toLowerCase(), x = rows.find(y => String(y.nama).trim().toLowerCase() === t); return x && String(x.inst || "").trim() ? String(x.inst).trim() : d; };
  const evRow = rows.find(x => evRx.test(x.mtxt || "") && !kem.test(x.nama || ""));
  const s1 = L.s1 || {}, s2 = L.s2 || {};
  const epRx = /evaluasi\s*prakti?e?k/i, epSeen = new Set(), evPr = [];
  rows.forEach(x => { const m = x.mid ? MATERI_KAT.find(y => y.id === x.mid) : null, t = (x.mtxt || "") + " " + (m ? m.judul + " " + (m.isi || []).join(" ") : ""); const n = String(x.nama).trim();
    if (!epRx.test(t) || epSeen.has(n.toLowerCase())) return; epSeen.add(n.toLowerCase()); evPr.push({ n, i: String(x.inst || "").trim() || "Praktisi" }); });
  const waktuP = days.length ? hariTanggal(a, days) : "";
  const d0 = toD(days[0]), d1 = toD(days[days.length - 1]);
  const tglBA = !d0 ? "" : days.length === 1 ? `${d0.getDate()} ${BULAN[d0.getMonth()]} ${d0.getFullYear()}` : d0.getMonth() === d1.getMonth() && d0.getFullYear() === d1.getFullYear() ? `${d0.getDate()} s.d. ${d1.getDate()} ${BULAN[d1.getMonth()]} ${d1.getFullYear()}` : `${d0.getDate()} ${BULAN[d0.getMonth()]}${d0.getFullYear() !== d1.getFullYear() ? " " + d0.getFullYear() : ""} s.d. ${d1.getDate()} ${BULAN[d1.getMonth()]} ${d1.getFullYear()}`;
  const met = String(a.metode || "").trim();
  return {
    pj: String(a.penyelenggara || "").trim() && !/^pjk3\s*lpmi$/i.test(String(a.penyelenggara).trim()) ? String(a.penyelenggara).trim().toUpperCase() : "PT LINTAS PENGEMBANGAN MANAJEMEN INDONESIA",
    skpNo: sk.no, skpS: sk.s, skpKey: sk.k, bidang: sk.bp,
    perm: String(a.noPermohonan || "").trim(), tKelas: String(a.tempatKelas || "").trim(), tPrak: String(a.tempatPraktek || "").trim(), metode: met,
    waktu: waktuP, alat, kelas, instr,
    evT: { n: String(a.evTeori || "").trim() || (evRow ? String(evRow.nama).trim() : ""), i: String(a.evTeoriInst || "").trim() || "Kemnaker" },
    evP: evPr.length ? evPr : [s1.nama ? { n: String(s1.nama).trim(), i: instOf(s1.nama, "Wasnaker") } : null, s2.nama ? { n: String(s2.nama).trim(), i: instOf(s2.nama, "Praktisi") } : null].filter(Boolean), // evaluator praktek = narasumber Absensi Narasumber yang materinya Evaluasi Praktek (2026-12-27); cadangan penandatangan Daftar Nilai
    nPes: ps.length, nC, nT, nL, nHadir: ps.length - nC,
    tglBA, metBA: met ? met + " Training" : "Offline Training", kota: String(a.kota || "").trim(), prov: String(a.provinsi || "").trim(),
    pic: String(a.namaTtd || "").trim(), picTtd: a.ttd || "", s1n: String(s1.nama || "").trim(), s1nip: String(s1.nip || "").trim(), s1ttd: s1.ttd || ""
  };
}
const rdOn = ev => { const r = (ev.lap || {}).rundown; return r == null ? (jenisOf(ev.acara) === "angkat" || isB3(ev.acara)) : !!r; };
const RD_A = [["07.45 – 08.00", "open"], ["08.00 – 10.00", "s"], ["10.00 – 10.15", "br"], ["10.15 – 12.00", "s"], ["12.00 – 13.00", "iso"], ["13.00 – 15.00", "s"], ["15.00 – 15.15", "br"], ["15.15 – 17.00", "s"]];
const RD_P = [["07.30 – 08.00", "open"], ...RD_A.slice(1)];
const RD_B = [["08.00 – 08.15", "open"], ["08.15 – 10.00", "s"], ["10.00 – 10.15", "br"], ["10.15 – 12.00", "s"], ["12.00 – 13.00", "iso"], ["13.00 – 17.00", "s"]];
const RD_TXT = { open: ["Pembukaan, Registrasi, (Absen Pagi)"], openB: ["Pembukaan, (Absen Pagi)"], b3a: ["Pembukaan, Absensi"], b3: ["Absensi Peserta"], br: ["Coffee Break"], iso: ["ISOMA"] };
const rdRole = (inst, nama) => { const t = /wasnaker/i.test(inst || "") ? "Wasnaker" : String(inst || "").trim(); return t && t !== String(nama || "").trim() ? t : ""; };
function rdSesiRow(r) { // sesi belajar yang dipakai satu baris narasumber: dari katalog (sesi) atau dibagi rata dari poin materi
  const m = r.mid && r.mid !== "manual" ? MATERI_KAT.find(x => x.id === r.mid) : null;
  if (m && m.sesi) return m.sesi.map(l => ({ lines: l.slice(), app: m.app || "" }));
  const lines = String(r.mtxt || "").split("\n").map(x => x.trim()).filter(Boolean);
  if (!lines.length) return [{ lines: [], app: "" }];
  const n = Math.min(lines.length, 4), out = Array.from({ length: n }, () => ({ lines: [], app: "" }));
  lines.forEach((x, i) => out[Math.min(n - 1, Math.floor(i * n / lines.length))].lines.push(x));
  return out;
}
function rdBuild(ev) { // [{ iso, i, rows:[{w, k, t:[], app, pj, ns}] }]
  const L = ev.lap || {}, days = hariList(ev.acara).filter(Boolean);
  return days.map((iso, i) => {
    const blocks = nrKeys(L, iso).filter(k => (L.nr || {})[k] && L.nr[k].kid).map(k => { const r = nrEf(L.nr[k]); return { r, ses: rdSesiRow(r) }; });
    let total = blocks.reduce((n, b) => n + b.ses.length, 0);
    for (let j = blocks.length - 1; j >= 0 && total > 4; j--) { // maksimal 4 sesi sehari: kelebihan digabung ke sesi terakhir narasumber itu
      const b = blocks[j], cut = Math.min(total - 4, b.ses.length - 1);
      if (cut > 0) { const t = b.ses.splice(b.ses.length - cut, cut); b.ses[b.ses.length - 1].lines.push(...t.flatMap(x => x.lines)); total -= cut; }
    }
    const B = total > 0 && total <= 3, grid = B ? RD_B : (isPtp(ev.acara) && (!ev.kelasNama || /^ahli/i.test(ev.kelasNama)) ? RD_P : RD_A), flat = [];
    blocks.forEach((b, bi) => b.ses.forEach(se => flat.push({ ...se, bi })));
    let si = 0; const rows = grid.map(([w, k]) => {
      if (k === "s") { const se = flat[si++]; return { w, k, t: se ? se.lines : [], app: se ? se.app : "", bi: se ? se.bi : -1 }; }
      const b3 = isB3(ev.acara); // B3: pembukaan hanya di hari pertama program, hari lain "Absensi Peserta"; tanpa PJK3
      return { w, k, t: k === "open" ? (b3 ? (i === 0 ? RD_TXT.b3a : RD_TXT.b3) : (B ? RD_TXT.openB : RD_TXT.open)) : RD_TXT[k], app: "", bi: -1, pj: k === "open" && !b3 };
    });
    blocks.forEach((b, bi) => { // sel Narasumber digabung dari sesi pertama sampai sesi terakhir narasumber itu
      const idx = rows.map((r, j) => r.bi === bi ? j : -1).filter(j => j >= 0); if (!idx.length) return;
      rows[idx[0]].ns = { start: 1, span: idx[idx.length - 1] - idx[0] + 1, r: b.r };
      for (let j = idx[0] + 1; j <= idx[idx.length - 1]; j++) rows[j].ns = { skip: 1 };
    });
    return { iso, i, rows };
  });
}
function rdTitle(ev) { // [baris 1, baris 2]
  const keg = (ev.acara.kegiatan || "").trim().toUpperCase(), rg = rentangUp(hariList(ev.acara).filter(Boolean)), m = /^(.*?)\s*(\(.*\))\s*$/.exec(keg);
  return m ? [`JADWAL PEMBINAAN ${m[1]}`.trim(), `${m[2]} ${rg}`.trim()] : [`JADWAL PEMBINAAN ${keg}`.trim(), rg];
}
const rdTgl = iso => { const d = toD(iso); return d ? `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}` : ""; };
const rdLines = r => r.t.length > 1 && r.k === "s" ? r.t.map(x => "- " + x) : r.t;
function renderSet(S) { // S = kegiatan (atau kegiatan turunan satu kelas); menutupi S global
  const a = S.acara;
  const days = hariList(a), multi = days.length > 1, dense = multi && days.length > 7;
  const list = S.peserta.filter(p => (p.nama || "").trim() || p.instansi || p.foto);
  const rows = list.concat(Array.from({ length: Math.max(0, +a.barisKosong || 0) }, () => ({ nama: "", instansi: "" })));

  const info = `<table class="info">
    <tr><td class="k">Kegiatan</td><td class="c">:</td><td>${v(a.kegiatan)}</td></tr>
    <tr><td class="k">Tanggal</td><td class="c">:</td><td>${v(hariTanggal(a, days))}</td></tr>
    <tr><td class="k">Waktu</td><td class="c">:</td><td>${v(waktu(a))}</td></tr>
    <tr><td class="k">Tempat</td><td class="c">:</td><td>${v(a.tempat)}</td></tr></table>`;
  const infoMini = `<table class="info"><tr><td class="k">Kegiatan</td><td class="c">:</td><td>${v(a.kegiatan)}</td></tr></table>`;
  const sign = `<div class="sign-block" title="Klik untuk menggoreskan tanda tangan penyelenggara"><div>${esc(a.kota || "")}${a.kota ? ", " : ""}${esc(fmtTglPendek(a.tglTtd))}<br>${esc(a.jabatanTtd || "")}${a.jabatanTtd ? "," : ""}</div><div class="space">${a.ttd ? `<img class="ttd-img" src="${a.ttd}" alt="">` : (orgLocked() ? `<span class="sign-hint">🔒 TTD mulai ${esc(fmtTglPendek(lastDay(a)))}</span>` : `<span class="sign-hint">✍️ Klik untuk tanda tangan</span>`)}</div><div>( ${a.namaTtd ? "<b><u>" + esc(a.namaTtd) + "</u></b>" : dots} )</div></div>`;
  const meas = measurer();
  const fits = (body, cls) => {
    meas.innerHTML = `<section class="page ${cls || ""}"><div class="content">${body}</div></section>`;
    const c = meas.querySelector(".content"), last = c.lastElementChild;
    return !last || last.getBoundingClientRect().bottom <= c.getBoundingClientRect().bottom + 0.5;
  };
  let html = "", nDh = 0; const sec = {}; // urutan cetak: Daftar Hadir, Nilai, Absensi Narasumber, Dok. Harian, Dok. Peserta, Lulus/Tidak Lulus
  const daysAll = days, grupHari = hariGrup(daysAll);
  grupHari.forEach((days, gi) => { // satu tabel daftar hadir per kelompok hari (kegiatan <= 7 hari = satu kelompok)
  const multi = days.length > 1, dense = multi && days.length > 7, gOff = grupHari.slice(0, gi).reduce((n, g) => n + g.length, 0), gLast = gi === grupHari.length - 1;
  const grpLbl = grupHari.length > 1 ? ` <small>(Hari ke-${gOff + 1} s.d. ${gOff + days.length})</small>` : "";
  const cols = multi
    ? `<colgroup><col style="width:${dense ? 8 : 9}mm"><col style="width:${dense ? 31 : days.length > 4 ? 36 : 46}mm"><col style="width:${dense ? 26 : days.length > 4 ? 28 : 34}mm">${days.map(() => "<col>").join("")}<col style="width:${dense ? 17 : days.length > 4 ? 20 : 24}mm"></colgroup>`
    : `<colgroup><col style="width:9mm"><col><col style="width:46mm"><col style="width:42mm"><col style="width:26mm"></colgroup>`;
  const thead = multi
    ? `<thead><tr><th rowspan="2">No</th><th rowspan="2">Nama Peserta</th><th rowspan="2">Instansi / Perusahaan</th><th colspan="${days.length}">${days.length > 4 ? "Tanda Tangan (Hari ke-)" : "Tanda Tangan"}</th><th rowspan="2"${days.length > 4 ? ' style="font-size:8pt;padding-left:.5mm;padding-right:.5mm"' : ""}>Keterangan</th></tr>
       <tr class="days">${days.map((d, k) => `<th>${days.length > 4 ? gOff + k + 1 : "Hari " + (gOff + k + 1)}<br><span>${esc(days.length > 4 ? hariPendek(d).split("/").slice(0, 2).join("/") : hariPendek(d))}</span></th>`).join("")}</tr></thead>`
    : `<thead><tr><th>No</th><th>Nama Peserta</th><th>Instansi / Perusahaan</th><th>Tanda Tangan</th><th>Keterangan</th></tr></thead>`;
  const nCol = 4 + days.length;

  // --- daftar hadir: pagination by measuring real height (handles long names that wrap)
  const tbl = body => `<table class="grid${multi ? " multi" : ""}${dense ? " dense" : ""}">${cols}${thead}<tbody>${body}</tbody></table>`;
  const sigImg = (p, k, cls) => !p.batal && p.ttd && days[k] && p.ttd[days[k]] ? `<span class="sig-cell ${cls}"><img src="${p.ttd[days[k]]}" alt=""></span>` : "";
  const rowHtml = (p, no) => {
    const rem = !!p.remedial && !p.batal, lastK = daysAll.length - 1;
    const ttd = multi
      ? days.map((d, k) => rem && gOff + k < lastK ? `<td class="sign"></td>` : `<td class="sign${rem ? " lastd" : ""}"><span class="ttd l">${no}.</span>${sigImg(p, k, "c")}</td>`).join("")
      : `<td class="sign${rem ? " lastd" : ""}"><span class="ttd ${no % 2 ? "l" : "r"}">${no}.</span>${sigImg(p, 0, no % 2 ? "l" : "r")}</td>`;
    const cls = p.batal ? "batal" : rem ? "remedial" : "";
    return `<tr${cls ? ` class="${cls}" title="${p.batal ? "Cancel" : "Remedial (hanya hari terakhir)"}"` : ""}><td class="no">${no}</td><td>${v(p.nama)}</td><td>${v(p.instansi)}</td>${ttd}<td class="ket">${p.batal ? "Cancel" : rem ? "Remedial" : ""}</td></tr>`;
  };
  const dhBody = (c, pi, start, withSign) => `<h1>DAFTAR HADIR PESERTA${grpLbl}${pi ? " <small>(lanjutan)</small>" : ""}</h1>${pi ? infoMini : info}
      ${c.length ? tbl(c.map((p, k) => rowHtml(p, start + k + 1)).join("")) : (pi ? "" : tbl(`<tr><td colspan="${nCol}" style="text-align:center;color:#999">Belum ada peserta</td></tr>`))}
      ${withSign ? sign : ""}`;
  const ch = []; let cur = [], start = 0;
  for (const r of rows) {
    cur.push(r);
    if (cur.length > 1 && !fits(dhBody(cur, ch.length, start, false))) {
      cur.pop(); ch.push(cur); start += cur.length; cur = [r];
    }
  }
  ch.push(cur);
  if (gLast) { // pastikan blok tanda tangan muat di halaman terakhir
    const li = ch.length - 1, lastStart = rows.length - ch[li].length, moved = [];
    while (ch[li].length > 1 && !fits(dhBody(ch[li], li, lastStart, true))) moved.unshift(ch[li].pop());
    if (moved.length) ch.push(moved);
  }
  meas.innerHTML = "";
  let no0 = 0;
  ch.forEach((c, pi) => { html += page(dhBody(c, pi, no0, gLast && pi === ch.length - 1), "pg-dh"); no0 += c.length; }); nDh += ch.length;
  });
  sec.dh = html; html = "";


  // --- dokumentasi chunks (baris Cancel merah & Remedial kuning mengikuti daftar hadir; mode Damkar = 2 kolom foto; program 5 foto = 3 peserta per halaman, tiap peserta 2 baris: foto 1-3 lalu foto 4-5 + identitas)
  const enam = list.some(p => fotoN(a, p) === 6); // PTP Ahli: Dokumentasi Peserta dipecah per hari foto (Hari 1/2/3), tiap hari 2 foto
  const dk = list; let nkDk = 0;
  (enam ? [0, 1, 2] : [-1]).forEach(hd => {
  const dkH = hd < 0 ? list : list.map(p => ({ ...p, foto: p[FOTO_KEYS[hd * 2]], foto2: p[FOTO_KEYS[hd * 2 + 1]] })), dkOn = enam || fotoDua(a), lima = !enam && dkH.some(p => fotoN(a, p) === 5), perDk = lima ? 3 : DK_PER;
  const judulDk = "DOKUMENTASI PESERTA" + (hd < 0 ? "" : " HARI " + (hd + 1));
  const dch = [];
  for (let j = 0; j < dkH.length; j += perDk) dch.push(dkH.slice(j, j + perDk));
  if (!dch.length) dch.push([]);
  nkDk += dch.length;
  const fk = dkOn ? ["foto", "foto2"] : ["foto"], nFoto = fk.length;
  dch.forEach((c, pi) => {
    if (lima) {
      const fcell = (p, key) => { const bt = !!p.batal, rem = !bt && !!p.remedial; return `<td class="foto${bt ? " bt" : ""}">${bt ? "" : p[key] ? `<img class="ph-img" src="${p[key]}" alt="">${rem ? `<div class="bsb">DI BATCH SEBELUMNYA</div>` : ""}` : rem ? `<div class="ph bsb">DI BATCH SEBELUMNYA</div>` : `<div class="ph">${CAM}<span>Belum ada foto</span></div>`}</td>`; };
      const tr5 = c.map((p, k) => {
        const n = pi * perDk + k + 1, bt = !!p.batal, rem = !bt && !!p.remedial, cl = bt ? ' class="batal"' : rem ? ' class="remedial"' : "";
        const c1 = bt ? ' class="batal' + (k ? " pst" : "") + '"' : rem ? ' class="remedial' + (k ? " pst" : "") + '"' : k ? ' class="pst"' : "";
        return `<tr${c1}><td class="nama5" rowspan="2"><b>${n}. ${v(p.nama)}</b><div>${v(p.instansi)}</div></td>${fcell(p, "foto")}${fcell(p, "foto2")}${fcell(p, "foto3")}</tr><tr${cl}>${fcell(p, "foto4")}${fcell(p, "foto5")}<td class="foto kosong"></td></tr>`;
      }).join("") || `<tr><td colspan="4" style="text-align:center;color:#999">Belum ada peserta</td></tr>`;
      html += page(`<h1>${judulDk}${pi ? " <small>(lanjutan)</small>" : ""}</h1>
      <table class="info"><tr><td class="k">Nama Kegiatan</td><td class="c">:</td><td>${v(a.kegiatan)}</td></tr></table>
      <table class="grid doku d5"><colgroup><col style="width:44mm"><col style="width:43.3mm"><col style="width:43.3mm"><col style="width:43.4mm"></colgroup><tbody>${tr5}</tbody></table>`, "pg-dk");
      return;
    }
    const tr = c.map((p, k) => {
      const n = pi * perDk + k + 1, bt = !!p.batal, rem = !bt && !!p.remedial;
      const fotos = fk.map(key => `<td class="foto">${bt ? "" : p[key] ? `<img class="ph-img" src="${p[key]}" alt="">${rem ? `<div class="bsb">DI BATCH SEBELUMNYA</div>` : ""}` : rem ? `<div class="ph bsb">DI BATCH SEBELUMNYA</div>` : `<div class="ph">${CAM}<span>Belum ada foto</span></div>`}</td>`).join("");
      return `<tr${bt ? ' class="batal"' : rem ? ' class="remedial"' : ""}><td class="no">${n}</td><td class="nama">${v(p.nama)}</td><td class="inst">${v(p.instansi)}</td>${fotos}</tr>`;
    }).join("") || `<tr><td colspan="${3 + nFoto}" style="text-align:center;color:#999">Belum ada peserta</td></tr>`;
    const wd = dkOn ? [9, 32, 32] : [10, 45, 44];
    html += page(`<h1>${judulDk}${pi ? " <small>(lanjutan)</small>" : ""}</h1>
      <table class="info"><tr><td class="k">Nama Kegiatan</td><td class="c">:</td><td>${v(a.kegiatan)}</td></tr></table>
      <table class="grid doku${dkOn ? " dk" : ""}"><thead><tr><th style="width:${wd[0]}mm">No</th><th style="width:${wd[1]}mm">Nama Peserta</th><th style="width:${wd[2]}mm">Instansi / Perusahaan</th>${dkOn ? "<th>Foto 1</th><th>Foto 2</th>" : "<th>Foto</th>"}</tr></thead><tbody>${tr}</tbody></table>`, "pg-dk");
  });
  });


  // --- lembar laporan: Daftar Nilai, Daftar Nama (keterangan), Dokumentasi Harian
  const L = S.lap, LT = lapTexts(S), lpPeserta = S.peserta.filter(p => (p.nama || "").trim());
  PAGE_X = (LT.keg || "").length > 100 ? "x2" : (LT.keg || "").length > 58 ? "x1" : "";
  const up = s => esc(String(s || "").toUpperCase());
  const lapChunk = (rows, bodyFn) => {
    const chs = []; let cur = [], st = 0;
    for (const r of rows) {
      cur.push(r);
      if (cur.length > 1 && !fits(bodyFn(cur, chs.length, st, false), "pg-lap")) { cur.pop(); chs.push(cur); st += cur.length; cur = [r]; }
    }
    chs.push(cur);
    const li = chs.length - 1, ls = rows.length - chs[li].length, moved = [];
    while (chs[li].length > 1 && !fits(bodyFn(chs[li], li, ls, true), "pg-lap")) moved.unshift(chs[li].pop());
    if (moved.length) chs.push(moved);
    return chs;
  };
  const colg = W => `<colgroup>${W.map(w => `<col style="width:${w}mm">`).join("")}</colgroup>`;
  const empty = n => `<tr><td colspan="${n}" class="c" style="color:#999">Belum ada peserta</td></tr>`;
  let nNl = 0, nLn = 0, nDy = 0, nNr = 0, nRd = 0;
  sec.dk = html; html = "";

  let nSf = 0;
  if (L.selfie) { // Absen Selfie: satu tabel per hari (No, Nama, Perusahaan, Absen Pagi, Absen Siang), diletakkan setelah Daftar Hadir
    const dyN = hariList(a).filter(Boolean), dh = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    dyN.forEach((d, hi) => {
      const sch = []; for (let j = 0; j < Math.max(dk.length, 1); j += DK_PER) sch.push(dk.slice(j, j + DK_PER));
      sch.forEach((c, pi) => {
        const slot = (p, k) => { const u = p.sf && p.sf[d] && p.sf[d][k]; return `<td class="foto">${p.batal ? "" : u ? `<img class="ph-img sf" src="${u}" alt="">` : `<div class="ph sf">${CAM}<span>Belum absen</span></div>`}</td>`; };
        const tr = c.map((p, k) => { const bt = !!p.batal, rem = !bt && !!p.remedial; return `<tr${bt ? ' class="batal"' : rem ? ' class="remedial"' : ""}><td class="no">${pi * DK_PER + k + 1}</td><td class="nama">${v(p.nama)}</td><td class="inst">${v(p.instansi)}</td>${slot(p, "p")}${slot(p, "s")}</tr>`; }).join("") || `<tr><td colspan="5" style="text-align:center;color:#999">Belum ada peserta</td></tr>`;
        html += page(`<h1>ABSEN SELFIE PESERTA${pi ? " <small>(lanjutan)</small>" : ""}</h1>
      <table class="info"><tr><td class="k">Nama Kegiatan</td><td class="c">:</td><td>${v(a.kegiatan)}</td></tr><tr><td class="k">Hari / Tanggal</td><td class="c">:</td><td>Hari ke-${hi + 1} · ${esc(dh.format(toD(d)))}</td></tr></table>
      <table class="grid doku sf"><thead><tr><th style="width:9mm">No</th><th style="width:36mm">Nama Peserta</th><th style="width:34mm">Instansi / Perusahaan</th><th>Absen Pagi</th><th>Absen Siang</th></tr></thead><tbody>${tr}</tbody></table>`, "pg-sf");
        nSf++;
      });
    });
  }
  sec.sf = html; html = "";
  if (L.nilai) {
    const rows = lpPeserta; // peserta Cancel tetap tercantum (baris merah, nilai tertulis CANCEL) sama seperti daftar hadir & daftar peserta
    const eT = semOn(S), tbl = (c, st) => `<table class="lap nl">${colg(eT ? [10, 38, 52, 30, 30, 30] : [10, 46, 64, 35, 35])}<thead><tr><th>NO</th><th>NAMA</th><th>INSTANSI</th><th>NILAI UJIAN TEORI</th><th>NILAI UJIAN PRAKTEK</th>${eT ? "<th>NILAI SEMINAR</th>" : ""}</tr></thead><tbody>${c.map((p, k) => p.batal ? `<tr class="merah"><td class="c">${st + k + 1}</td><td>${up(p.nama)}</td><td>${up(p.instansi)}</td><td class="c" colspan="${eT ? 3 : 2}">CANCEL</td></tr>` : `<tr><td class="c">${st + k + 1}</td><td>${up(p.nama)}</td><td>${up(p.instansi)}</td><td class="c">${esc(p.ut)}</td><td class="c">${esc(p.up)}</td>${eT ? `<td class="c">${esc(p.sm || "")}</td>` : ""}</tr>`).join("") || empty(eT ? 6 : 5)}</tbody></table>`;
    const sg = s => `<div class="lp-sg"><div class="jab">${esc(s.jab || "").replace(/\n/g, "<br>")}</div><div class="sp">${s.ttd ? `<img src="${s.ttd}" alt="">` : ""}</div><div class="nm">${esc(s.nama || "") || "&nbsp;"}</div>${s.nip ? `<div class="nip">NIP. ${esc(s.nip)}</div>` : ""}</div>`;
    const head = pi => pi ? `<div class="lp-h">DAFTAR NILAI PESERTA <small>(lanjutan)</small></div><div class="lp-gap"></div>`
      : `<div class="lp-h">DAFTAR NILAI PESERTA</div><div class="lp-h">${esc(LT.keg) || "&nbsp;"}</div><div class="lp-h s3">TANGGAL : ${esc(LT.tgl1)}</div><div class="lp-gap"></div>`;
    const bodyN = (c, pi, st, tail) => head(pi) + tbl(c, st) + (tail ? `<div class="lp-dt">${esc(LT.ttd) || "&nbsp;"}</div><div class="lp-sgs"><div class="lp-sg"></div>${sg(ahliNilai(S))}</div>` : "");
    const chs = lapChunk(rows, bodyN); let n0 = 0;
    chs.forEach((c, pi) => { html += page(bodyN(c, pi, n0, pi === chs.length - 1), "pg-lap pg-nl"); n0 += c.length; });
    nNl = chs.length;
  }
  sec.nl = html; html = "";
  if (L.hasil) {
    const ket = p => p.batal ? ["CANCEL", 1] : p.hasil === "tidak" ? ["TIDAK LULUS", 1] : p.hasil === "lulus" ? ["LULUS", 0] : ["", 0];
    const tbl = (c, st) => `<table class="lap">${colg([10.5, 64, 89, 26.5])}<thead><tr><th>NO</th><th>NAMA</th><th>INSTANSI</th><th>KETERANGAN</th></tr></thead><tbody>${c.map((p, k) => { const [t, red] = ket(p); return `<tr${red ? ' class="merah"' : ""}><td class="c">${st + k + 1}</td><td>${up(p.nama)}</td><td class="c">${up(p.instansi)}</td><td class="k">${t}</td></tr>`; }).join("") || empty(4)}</tbody></table>`;
    const tail = `<div class="lp-pn"><div class="e"><i>E.</i>PENUTUP</div><div class="t">Demikian Laporan ini kami sampaikan dengan data yang sebenar benarnya</div></div><div class="lp-dir"><div>HORMAT KAMI,</div><div>LINTAS PENGEMBANGAN MANAJEMEN INDONESIA</div><img src="${LAP_QR}" alt=""><div class="n">CHRISTIEN CHANDRA PANCA</div><div>DIREKTUR UTAMA</div></div>`;
    const head = pi => `<div class="lp-h">DAFTAR NAMA PESERTA ${esc(LT.keg)}${pi ? " <small>(lanjutan)</small>" : ""}</div>${pi ? "" : `<div class="lp-h">${esc((LT.batch ? `(BATCH ${LT.batch}) ` : "") + LT.rentang)}</div>`}<div class="lp-gap"></div>`;
    const bodyL = (c, pi, st, t) => head(pi) + tbl(c, st) + (t ? tail : "");
    const chs = lapChunk(lpPeserta, bodyL); let n0 = 0;
    chs.forEach((c, pi) => { html += page(bodyL(c, pi, n0, pi === chs.length - 1), "pg-lap pg-ln"); n0 += c.length; });
    nLn = chs.length;
  }
  sec.ln = html; html = "";
  if (L.harian) {
    LT.days.forEach(({ iso, title }) => {
      const h = L.hari[iso] || { materi: "", fotos: [] }, fs = h.fotos || [], np = Math.max(1, Math.ceil(fs.length / 2));
      for (let pg = 0; pg < np; pg++) {
        const slot = k => { const u = fs[pg * 2 + k]; return `<div class="lp-fo">${u ? `<img src="${u}" alt="">` : (!fs.length ? `<div class="none">${CAM}<span>Belum ada foto</span></div>` : "")}</div>`; };
        html += page(`<div class="lp-h">DOKUMENTASI ${esc(LT.keg)}</div><div class="lp-h">${esc(LT.rentang)}${LT.batch ? ` (BATCH ${esc(LT.batch)})` : ""}</div><div class="lp-gap"></div><div class="lp-h d">${esc(title)}</div><div class="lp-h d">MATERI${h.materi ? "&nbsp; " + up(h.materi) : ""}</div><div class="lp-gap"></div>${slot(0)}${slot(1)}`, "pg-lap pg-dy");
        nDy++;
      }
    });
  }
  sec.dy = html; html = "";
  if (L.nara) { // Absensi Narasumber: satu baris per hari kegiatan
    const WN = [27, 50, 31, 52, 30], hrNama = d => new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(d);
    const bul = t => String(t || "").split("\n").map(x => x.trim()).filter(Boolean).map(x => `<div class="bl"><i>↓</i><span>${esc(x)}</span></div>`).join("");
    const rowN = key => {
      const iso = nrIso(key), first = key === iso, r = nrEf((L.nr || {})[key]), d = toD(iso), nip = (r.kid && r.kid !== "_m") || r.nip ? `<div class="nip">NIP : ${esc(r.nip)}</div>` : "";
      return `<tr><td class="c">${first ? `${esc(hrNama(d))}<br>${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}` : ""}</td><td><div>${esc(r.nama)}</div>${nip}</td><td class="c">${esc(r.inst)}</td><td class="mt">${bul(r.mtxt)}</td><td class="c sg">${nrOnline(r) ? "<b>Online</b>" : r.ttd ? `<img src="${r.ttd}" alt="">` : ""}</td></tr>`;
    };
    const tblN = c => `<table class="lap nr">${colg(WN)}<thead><tr><th>Hari / Tanggal</th><th>Narasumber</th><th>Instansi</th><th>Materi</th><th>Tanda Tangan</th></tr></thead><tbody>${c.map(rowN).join("") || empty(5)}</tbody></table>`;
    const headN = pi => `<div class="lp-h">ABSENSI NARASUMBER${pi ? " <small>(lanjutan)</small>" : ""}</div>${pi ? "" : `<div class="lp-h">${esc(LT.keg) || "&nbsp;"}</div><div class="lp-h s3">TANGGAL : ${esc(LT.rentang)}${LT.batch ? ` (BATCH ${esc(LT.batch)})` : ""}</div>`}<div class="lp-gap"></div>`;
    const bodyR = (c, pi, st, tail) => headN(pi) + tblN(c) + (tail ? sign : "");
    const chs = lapChunk(nrCetak(L, LT.days.map(x => x.iso).filter(i => !L.nrHari || L.nrHari.includes(i))), bodyR);
    chs.forEach((c, pi) => { html += page(bodyR(c, pi, 0, pi === chs.length - 1), "pg-lap pg-nr"); });
    nNr = chs.length;
  }
  sec.nr = html; html = "";
  if (rdOn(S)) { // Rundown: halaman pertama
    const WR = [17, 24, 64, 8, 22, 55], [t1, t2] = rdTitle(S), RD = rdBuild(S);
    const nsHtml = r => r.pj ? `<td class="c">PJK3</td>` : r.ns && r.ns.start ? `<td class="c" rowspan="${r.ns.span}"><b><u>${esc(r.ns.r.nama)}</u></b>${rdRole(r.ns.r.inst, r.ns.r.nama) ? `<br>${esc(rdRole(r.ns.r.inst, r.ns.r.nama))}` : ""}</td>` : r.ns && r.ns.skip ? "" : `<td></td>`;
    const dayHtml = d => `<tr><td class="c hr" rowspan="${d.rows.length + 1}"><b>Hari<br>Ke – ${d.i + 1}</b></td><td class="c"><b><i>${rdTgl(d.iso)}</i></b></td><td></td><td></td><td></td><td></td></tr>`
      + d.rows.map(r => { const g = r.k === "br" || r.k === "iso" ? " gy" : ""; return `<tr><td class="c${g}">${r.w}</td><td class="${g.trim()}">${rdLines(r).map(esc).join("<br>")}</td><td></td><td class="c"><b>${esc(r.app)}</b></td>${nsHtml(r)}</tr>`; }).join("");
    const headRd = pi => `<div class="lp-h">${esc(t1)}${pi ? " <small>(lanjutan)</small>" : ""}</div><div class="lp-h s3">${esc(t2)}</div><div class="lp-gap"></div>`;
    const bodyRd = c => headRd(c._pi || 0) + `<table class="lap rd">${colg(WR)}<thead><tr><th>HARI</th><th>WAKTU</th><th>MATERI &amp; PEMBINAAN</th><th></th><th>APLIKASI</th><th>NARASUMBER</th></tr></thead><tbody>${c.map(dayHtml).join(`<tr class="sep"><td colspan="6"></td></tr>`)}</tbody></table>`;
    const chs = lapChunk(RD, (c, pi, st, tail) => { c._pi = pi; return bodyRd(c); });
    chs.forEach((c, pi) => { c._pi = pi; html += page(bodyRd(c), "pg-lap pg-rd"); });
    nRd = chs.length;
  }
  sec.rd = html; html = "";
  if (FMT2(S)) { // format baru: Laporan Penyelenggaraan, Daftar Nama + Penutup, Lampiran SKP, Berita Acara, lalu lembar lain
    const AS = globalThis.__dhAset || { meta: null, url: () => "" }; // rujukan tidak langsung: generator wrd.js / WordServer tidak ikut menyalin modul Aset & Cloud
    const P = lapPenye(S, AS.meta), x = t => esc(t || "") || "&nbsp;";
    const kv = (h, l, val) => `<div class="kv"><span></span><span>${h}</span><span>${l}</span><span>:</span><span>${val}</span></div>`, kh = (h, l) => `<div class="kv"><span></span><span>${h}</span><span style="grid-column:3/-1">${l}</span></div>`;
    const org = (list, lab) => list.map((o, i) => `<div class="kv2"><span></span><span>${list.length > 1 ? (i + 1) + "." : ""}</span><span>${lab}</span><span>:</span><span>${x(o.n)}</span></div><div class="kv3"><span></span><span>Instansi</span><span>:</span><span>${x(o.i)}</span></div>`).join("") || `<div class="kv2"><span></span><span></span><span>${lab}</span><span>:</span><span>&nbsp;</span></div>`;
    const jml = n => `${n} (${kapital(terbilang(n))}) Peserta`;
    sec.lp = page(`<div class="lpn"><div class="lpn-h">LAPORAN PENYELENGGARAAN PEMBINAAN</div>
      <div class="sx"><span>A.</span><span>PENYELENGGARA</span></div>${kv("a)", "Nama Penyelenggara", x(P.pj))}${kv("b)", "Nomor SKP", x(P.skpNo))}${kv("c)", "Masa Berlaku", x(P.skpS))}
      <div class="sx"><span>B.</span><span>PELAKSANAAN KEGIATAN</span></div>${kv("a)", "Nomor Permohonan teman K3", x(P.perm))}${kv("b)", "Tempat Pelaksanaan", `Kelas &nbsp;&nbsp;&nbsp;: ${x(P.tKelas)}<br>Praktek : ${x(P.tPrak)}`)}${kv("c)", "Metode", x(P.metode))}${kv("d)", "Waktu Pelaksanaan", x(P.waktu))}${kv("e)", "Bidang Pembinaan", x(P.bidang))}${kv("f)", "Jenis Alat", x(P.alat))}${kv("g)", "Kelas", x(P.kelas))}
      <div class="sx"><span>C.</span><span>NARASUMBER</span></div>${kh("a)", "Instruktur")}${org(P.instr, "Nama/NIP")}${kh("b)", "Evaluator Teori")}${org(P.evT.n ? [P.evT] : [], "Nama / NIP")}${kh("c)", "Evaluator Praktek")}${org(P.evP, "Nama / NIP")}
      <div class="sx"><span>D.</span><span>KEPESERTAAN</span></div>${kv("a)", "Jumlah Pendaftar", jml(P.nPes))}${kv("b)", "Jumlah Peserta Cancel", jml(P.nC))}${kv("c)", "Jumlah Peserta Tidak Lulus", jml(P.nT))}${kv("d)", "Jumlah Peserta Lulus", jml(P.nL))}</div>`, "pg-lap pg-lpn");
    const skpImg = AS.url("skp-" + P.skpKey);
    sec.skp = page(skpImg ? `<img src="${skpImg}" alt="Lampiran SKP">` : `<div class="none">LAMPIRAN SKP<br><b>${esc(SKP_BID.find(y => y.k === P.skpKey).n)}</b><br><br>${esc(AS.ket ? AS.ket("skp-" + P.skpKey) : "Belum termuat. Unggah lewat Tindakan → Aset laporan (perlu Google Drive terhubung).")}</div>`, "pg-lap pg-skp");
    const ttdDir = AS.url("ttd-direktur"), img = (u, alt) => u ? `<img src="${u}" alt="${alt}">` : "";
    sec.ba = page(`<div class="ba-h">BERITA ACARA PELAKSANAAN<br>PEMBINAAN SERTIFIKASI ${esc(LT.keg)} ${esc(LT.rentang)}</div>
      <p>Pada tanggal <b>${x(P.tglBA)}</b> telah dilaksanakan <b>Kompetensi Bimbingan Sertifikasi</b> secara <b>${x(P.metBA)}</b> yang bertempat di <b>${x(P.kota)}${P.prov ? ", Provinsi " + esc(P.prov) : ""}</b>.</p>
      <p>Pelaksanaan Kompetensi Bimbingan Sertifikasi tersebut diselenggarakan oleh <b>Perusahaan Jasa Keselamatan dan Kesehatan Kerja (PJK3) PT. Lintas Pengembangan Manajemen Indonesia</b>.</p>
      <p>Jumlah peserta yang terdaftar dalam kegiatan pembinaan sebanyak <b>${P.nPes} (${terbilang(P.nPes)}) orang</b>, dan seluruh peserta hadir sebanyak <b>${P.nHadir} (${terbilang(P.nHadir)}) orang</b> sesuai dengan daftar hadir yang telah ditetapkan.</p>
      <p>Demikian Berita Acara Pelaksanaan Kegiatan ini dibuat sebagai bukti telah dilaksanakannya Kompetensi Bimbingan Sertifikasi serta untuk memenuhi persyaratan administrasi yang berlaku. Berita acara ini ditandatangani secara bersama-sama oleh para pihak yang terkait, yaitu <b>PJK3 PT. Lintas Pengembangan Manajemen Indonesia</b> dan <b>Dinas Tenaga Kerja dan Transmigrasi</b> sesuai dengan kewenangan masing-masing.</p>
      <table class="ba">${colg([10, 42, 82, 48])}<tr><td>No.</td><td>Unsur Pelaksana :</td><td>Nama</td><td>Tanda tangan/Stamp</td></tr>
      <tr class="b"><td>1.</td><td>Evaluator :</td><td class="n">${x(up(P.evT.n))}<br>${x(up(P.evT.i))}${/kemnaker/i.test(P.evT.i) && !/ri$/i.test(P.evT.i) ? " RI" : ""}</td><td class="sg"><b>Online</b></td></tr>
      <tr class="b"><td>2.</td><td>Penyelenggara :</td><td class="n">CHRISTIEN CHANDRA<br>Direktur</td><td class="sg">${img(ttdDir, "TTD Direktur")}</td></tr>
      <tr class="b"><td>3</td><td>PIC Kegiatan yang Bertugas</td><td class="n">${x(up(P.pic))}<br>PJK3 PT.LPMI</td><td class="sg">${img(P.picTtd, "TTD PIC")}</td></tr>
      <tr class="b"><td>4.</td><td>Mengetahui :<br>Dinas Tenaga Kerja dan Transmigrasi${P.prov ? " Provinsi " + esc(P.prov) : ""}</td><td class="n">${x(up(P.s1n))}${P.s1nip ? "<br>NIP. " + esc(P.s1nip) : ""}<br>Pengawasan Ketenagakerjaan</td><td class="sg">${img(P.s1ttd, "TTD Pengawas")}</td></tr>
      <tr><td colspan="4" style="padding:2.5mm 1.6mm">Catatan : Pelaksanaan ini diselenggarakan sesuai dengan jadwal dan waktu yang telah ditentukan.</td></tr></table>`, "pg-lap pg-ba");
    html = sec.lp + (sec.ln || "") + sec.skp + sec.ba + (sec.rd || "") + (sec.dh || "") + (sec.sf || "") + (sec.nl || "") + (sec.nr || "") + (sec.dy || "") + (sec.dk || "");
  } else
  html = (sec.rd || "") + (sec.dh || "") + (sec.sf || "") + (sec.nl || "") + (sec.nr || "") + (sec.dy || "") + (sec.dk || "") + (sec.ln || ""); // urutan laporan: Daftar Hadir, Daftar Nilai, Absensi Narasumber, Dok. Harian, Dok. Peserta, Lulus/Tidak Lulus
  meas.innerHTML = "";
  return { html, nd: nDh, nk: nkDk, noFoto: dk.filter(p => !p.batal && !fotoOk(p, a)).length, nPes: dk.length, nNl, nLn, nDy, nNr, nRd, nSf };
}
const fotoOk = (p, a) => (!!p.remedial && !p.batal) || fotoKeysP(a, p).every(k => !!p[k]);
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
function lastDay(a) { const d = hariList(a); return d[d.length - 1] || ""; }
function fnv(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36) + ":" + str.length; }
const safeName = s => (s || "").replace(/[\\/:*?"<>|#%]+/g, "-").replace(/\s+/g, " ").trim() || "Tanpa nama";
const LAP_QR = "data:image/png;base64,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";
const Word = (() => {
  const enc = new TextEncoder();
  const MM = 36000, TW = 56.6929;               // EMU per mm, twips per mm
  const tw = mm => Math.round(mm * TW);
  const PAGE_W = 210, PAGE_H = 297, M_L = 18, M_T = 40, M_B = 22;
  const CONT_W = PAGE_W - 2 * M_L;              // 174 mm lebar isi
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  const X = s => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* --- zip (tanpa kompresi) --- */
  const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) {
    const parts = [], central = []; let off = 0;
    const u16 = n => [n & 255, (n >> 8) & 255], u32 = n => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
    for (const f of files) {
      const nm = enc.encode(f.name), d = f.data, crc = crc32(d);
      const common = [...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(d.length), ...u32(d.length), ...u16(nm.length), ...u16(0)];
      parts.push(new Uint8Array([0x50, 0x4b, 3, 4, ...common]), nm, d);
      central.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...common, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nm);
      off += 30 + nm.length + d.length;
    }
    let cs = 0; central.forEach(c => cs += c.length);
    const end = new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(cs), ...u32(off), 0, 0]);
    const all = [...parts, ...central, end]; let tot = 0; all.forEach(c => tot += c.length);
    const out = new Uint8Array(tot); let o = 0; all.forEach(c => { out.set(c, o); o += c.length; });
    return out;
  }

  /* --- gambar --- */
  const toBytes = url => { const bin = atob(url.slice(url.indexOf(",") + 1)); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  function imgInfo(url) {
    const m = /^data:image\/(png|jpe?g);base64,/i.exec(url || ""); if (!m) return null;
    const bytes = toBytes(url); let w = 0, h = 0;
    if (/png/i.test(m[1])) { if (bytes.length < 24) return null; w = (bytes[16] << 24 | bytes[17] << 16 | bytes[18] << 8 | bytes[19]) >>> 0; h = (bytes[20] << 24 | bytes[21] << 16 | bytes[22] << 8 | bytes[23]) >>> 0; }
    else {
      let i = 2;
      while (i + 9 < bytes.length) {
        if (bytes[i] !== 0xFF) { i++; continue; }
        const mk = bytes[i + 1];
        if (mk >= 0xC0 && mk <= 0xCF && mk !== 0xC4 && mk !== 0xC8 && mk !== 0xCC) { h = bytes[i + 5] << 8 | bytes[i + 6]; w = bytes[i + 7] << 8 | bytes[i + 8]; break; }
        i += 2 + (bytes[i + 2] << 8 | bytes[i + 3]);
      }
    }
    if (!w || !h) return null;
    return { bytes, w, h, ext: /png/i.test(m[1]) ? "png" : "jpeg" };
  }

  /* --- penyusun dokumen --- */
  function Doc() {
    const media = [], relBody = [], relHead = [], relFoot = []; let nImg = 0, nDoc = 0;
    const cache = new Map();
    const reg = url => {
      if (cache.has(url)) return cache.get(url);
      const inf = imgInfo(url); if (!inf) { cache.set(url, null); return null; }
      const name = `img${media.length + 1}.${inf.ext}`; media.push({ name: "word/media/" + name, data: inf.bytes });
      const o = { name, w: inf.w, h: inf.h }; cache.set(url, o); return o;
    };
    const rel = (arr, name) => { let i = arr.findIndex(r => r.name === name); if (i < 0) { arr.push({ name, id: "rId" + (arr.length + 10) }); i = arr.length - 1; } return arr[i].id; };
    const gfx = (rid, cx, cy, id) => `<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="Gambar ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>`;
    // gambar sebaris, dimuat ke kotak maxW x maxH (mm) tanpa mengubah rasio
    const inline = (url, maxW, maxH, rels) => {
      const im = reg(url); if (!im) return "";
      const s = Math.min(maxW / (im.w), maxH / (im.h)); const cx = Math.round(im.w * s * MM), cy = Math.round(im.h * s * MM);
      const id = ++nImg;
      return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Gambar ${id}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>${gfx(rel(rels || relBody, im.name), cx, cy, id)}</wp:inline></w:drawing></w:r>`;
    };
    // gambar kop: seluruh lebar halaman, menempel di tepi atas / bawah halaman
    const kop = (url, bottom, rels) => {
      const im = reg(url); if (!im) return "";
      const cx = PAGE_W * MM, cy = Math.round(PAGE_W * im.h / im.w * MM), id = ++nImg;
      const y = bottom ? PAGE_H * MM - cy : 0;
      return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${id}" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${y}</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${id}" name="Kop ${id}"/><wp:cNvGraphicFramePr/>${gfx(rel(rels, im.name), cx, cy, id)}</wp:anchor></w:drawing></w:r>`;
    };
    const run = (t, o = {}) => `<w:r><w:rPr>${o.font ? `<w:rFonts w:ascii="${o.font}" w:hAnsi="${o.font}" w:cs="${o.font}"/>` : ""}${o.b ? "<w:b/>" : ""}${o.i ? "<w:i/>" : ""}${o.strike ? "<w:strike/>" : ""}${o.color ? `<w:color w:val="${o.color}"/>` : ""}${o.sz ? `<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>` : ""}${o.u ? '<w:u w:val="single"/>' : ""}</w:rPr><w:t xml:space="preserve">${X(t)}</w:t></w:r>`;
    const par = (inner, o = {}) => `<w:p><w:pPr>${o.keep ? "<w:keepNext/>" : ""}${o.pbb ? "<w:pageBreakBefore/>" : ""}<w:spacing w:before="${o.before || 0}" w:after="${o.after || 0}" w:line="${o.line || 240}" w:lineRule="auto"/>${o.ind || o.indR != null || o.hang ? `<w:ind w:left="${o.ind || 0}"${o.indR != null ? ` w:right="${o.indR}"` : ""}${o.hang ? ` w:hanging="${o.hang}"` : ""}/>` : ""}<w:jc w:val="${o.jc || "left"}"/></w:pPr>${inner}</w:p>`;
    const cell = (w, inner, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.span ? `<w:gridSpan w:val="${o.span}"/>` : ""}${o.vm ? `<w:vMerge${o.vm === "restart" ? ' w:val="restart"' : ""}/>` : ""}${o.top ? '<w:tcBorders><w:top w:val="single" w:sz="18" w:space="0" w:color="222222"/></w:tcBorders>' : ""}${o.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>` : ""}<w:vAlign w:val="center"/></w:tcPr>${inner || par("")}</w:tc>`;
    const row = (cells, o = {}) => `<w:tr><w:trPr><w:cantSplit/>${o.head ? "<w:tblHeader/>" : ""}${o.h ? `<w:trHeight w:val="${o.h}" w:hRule="atLeast"/>` : ""}</w:trPr>${cells}</w:tr>`;
    const table = (widths, rows, o = {}) => `<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((a, b) => a + b, 0)}" w:type="dxa"/>${o.ind ? `<w:tblInd w:w="${o.ind}" w:type="dxa"/>` : ""}${o.border === false ? "" : `<w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="${o.bc || '888888'}"/><w:left w:val="single" w:sz="4" w:space="0" w:color="${o.bc || '888888'}"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="${o.bc || '888888'}"/><w:right w:val="single" w:sz="4" w:space="0" w:color="${o.bc || '888888'}"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="${o.bc || '888888'}"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="${o.bc || '888888'}"/></w:tblBorders>`}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="${o.border === false ? 0 : (o.mar != null ? o.mar : 113)}" w:type="dxa"/><w:right w:w="${o.border === false ? 0 : (o.mar != null ? o.mar : 113)}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map(w => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${rows}</w:tbl>`;

    function build(body, headUrl, footUrl) {
      const hdr = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${NS}><w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr>${kop(headUrl, false, relHead)}</w:p></w:hdr>`;
      const ftr = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${NS}><w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr>${kop(footUrl, true, relFoot)}</w:p></w:ftr>`;
      const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}<w:sectPr><w:headerReference w:type="default" r:id="rIdH"/><w:footerReference w:type="default" r:id="rIdF"/><w:pgSz w:w="${tw(PAGE_W)}" w:h="${tw(PAGE_H)}"/><w:pgMar w:top="${tw(M_T)}" w:right="${tw(M_L)}" w:bottom="${tw(M_B)}" w:left="${tw(M_L)}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>`;
      const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="id-ID"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`;
      const R = (arr, extra) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${extra || ""}${arr.map(r => `<Relationship Id="${r.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${r.name}"/>`).join("")}</Relationships>`;
      const T = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
      const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>`;
      const f = (name, s) => ({ name, data: enc.encode(s) });
      return zip([
        f("[Content_Types].xml", types),
        f("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${T}officeDocument" Target="word/document.xml"/></Relationships>`),
        f("word/document.xml", doc), f("word/styles.xml", styles), f("word/header1.xml", hdr), f("word/footer1.xml", ftr),
        f("word/_rels/document.xml.rels", R(relBody, `<Relationship Id="rIdS" Type="${T}styles" Target="styles.xml"/><Relationship Id="rIdH" Type="${T}header" Target="header1.xml"/><Relationship Id="rIdF" Type="${T}footer" Target="footer1.xml"/>`)),
        f("word/_rels/header1.xml.rels", R(relHead)), f("word/_rels/footer1.xml.rels", R(relFoot)),
        ...media
      ]);
    }
    return { run, par, cell, row, table, inline, build };
  }

  const infoTable = (D, rows) => D.table([tw(32), tw(5), tw(CONT_W - 37)], rows.map(([k, v]) =>
    D.row(D.cell(tw(32), D.par(D.run(k), { before: 30, after: 30 })) + D.cell(tw(5), D.par(D.run(":"), { before: 30, after: 30 })) + D.cell(tw(CONT_W - 37), D.par(D.run(v || ""), { before: 30, after: 30 })))).join(""), { border: false });
  const title = (D, t, small) => D.par(D.run(t, { b: 1, u: 1, sz: 30 }) + (small ? D.run(" (lanjutan)", { sz: 20 }) : ""), { jc: "center", after: tw(5) });
  const gap = D => D.par("", { after: tw(5) });

  /* Daftar hadir + tanda tangan */
  // GARIS tidak dipakai lagi (coretan diganti warna stabilo); dibiarkan agar perubahan kecil.
  const GARIS = (() => { try { const c = document.createElement("canvas"); c.width = 600; c.height = 4; const x = c.getContext("2d"); x.fillStyle = "#222"; x.fillRect(0, 0, 600, 4); return c.toDataURL("image/png"); } catch (e) { return ""; } })();
  function daftarHadir(ev, ctx) {
    const D = docDari(ctx), a = ev.acara, daysAll = ctx.days;
    const list = ev.peserta.filter(p => (p.nama || "").trim() || p.instansi || p.foto);
    const kosong = Array.from({ length: Math.max(0, +a.barisKosong || 0) }, () => ({ nama: "", instansi: "" }));
    const rows = list.concat(kosong);
    const tabel = (days, gOff) => {
    const nd = days.length, multi = nd > 1;
    let widths;
    const dense = multi && nd > 7; // 8 hari ke atas (mis. 12 hari): kolom hari dibuat ramping
    const kw = tw(dense ? 17 : multi ? (nd > 4 ? 20 : 24) : 26); // lebar kolom Keterangan (kolom terakhir)
    if (multi) {
      const c1 = tw(dense ? 8 : 9), c2 = tw(dense ? 31 : nd > 4 ? 36 : 46), c3 = tw(dense ? 26 : nd > 4 ? 28 : 34), rest = tw(CONT_W) - c1 - c2 - c3 - kw, dw = Math.floor(rest / nd);
      widths = [c1, c2, c3, ...days.map((_, i) => i === nd - 1 ? rest - dw * (nd - 1) : dw), kw];
    } else widths = [tw(9), tw(CONT_W - 9 - 46 - 42 - 26), tw(46), tw(42), kw];
    const TH = { fill: "F58220" }, th = (w, t, o = {}) => D.cell(w, D.par(D.run(t, { b: 1, color: "FFFFFF", sz: o.sz || 20 }), { jc: "center", before: 40, after: 40 }), { ...TH, ...o });
    let head;
    if (multi) {
      head = D.row(th(widths[0], "No", { vm: "restart" }) + th(widths[1], "Nama Peserta", { vm: "restart" }) + th(widths[2], "Instansi / Perusahaan", { vm: "restart" }) + th(widths.slice(3, 3 + nd).reduce((s, w) => s + w, 0), nd > 4 ? "Tanda Tangan (Hari ke-)" : "Tanda Tangan", { span: nd }) + th(kw, "Keterangan", { vm: "restart", sz: nd > 4 ? 15 : 18 }), { head: 1 })
        + D.row(th(widths[0], "", { vm: "cont" }) + th(widths[1], "", { vm: "cont" }) + th(widths[2], "", { vm: "cont" }) + days.map((d, k) => D.cell(widths[3 + k], D.par(D.run(nd > 4 ? String(gOff + k + 1) : `Hari ${gOff + k + 1}`, { b: 1, color: "FFFFFF", sz: nd > 4 ? 18 : 17 }), { jc: "center", before: 20 }) + D.par(D.run(nd > 4 ? ctx.pendek(d).split("/").slice(0, 2).join("/") : ctx.pendek(d), { color: "FFFFFF", sz: nd > 4 ? 14 : 16 }), { jc: "center", after: 20 }), TH)).join("") + th(kw, "", { vm: "cont" }), { head: 1 });
    } else head = D.row(th(widths[0], "No") + th(widths[1], "Nama Peserta") + th(widths[2], "Instansi / Perusahaan") + th(widths[3], "Tanda Tangan") + th(kw, "Keterangan", { sz: 18 }), { head: 1 });
    // Warna stabilo: Cancel = merah sampai kolom Keterangan; Remedial = kuning sampai kolom TTD sebelum hari terakhir (TTD hari terakhir & Keterangan tanpa warna)
    const RED = "FF6B6B", YEL = "FFF200";
    const body = rows.map((p, i) => {
      const no = i + 1, bt = !!p.batal, rem = !bt && !!p.remedial, F = bt ? { fill: RED } : rem ? { fill: YEL } : {};
      const sig = (k, w, left) => {
        const url = p.ttd && days[k] && p.ttd[days[k]];
        if (multi) { const im = url ? D.inline(url, w / TW - 2, 9) : ""; // banyak hari: nomor di baris atas, TTD selebar sel di bawahnya (dulu sejajar nomor sehingga sangat kecil)
          return D.cell(w, D.par(D.run(no + ".", { sz: 14, color: "555555" }), { jc: "left" }) + D.par(im, { jc: "center" }), rem ? {} : F); }
        const im = url ? D.inline(url, (w / TW) / 2 - 7, 10.5) : "";
        return D.cell(w, D.par(D.run(no + ".", { sz: 17, color: "555555" }) + (im ? D.run("  ") + im : ""), { jc: left ? "left" : "right" }), rem ? {} : F); // remedial: kolom TTD hari terakhir tidak diwarnai (diisi tanda tangan)
      };
      const tc = bt || rem ? { color: "000000" } : {}; // teks hitam tegas di atas warna stabilo (Word otomatis memutihkan teks di warna gelap)
      const base = D.cell(widths[0], D.par(D.run(no, tc), { jc: "center" }), F) + D.cell(widths[1], D.par(D.run(p.nama || "", tc)), F) + D.cell(widths[2], D.par(D.run(p.instansi || "", tc)), F);
      const ket = D.cell(kw, D.par(D.run(bt ? "Cancel" : rem ? "Remedial" : "", { b: 1, sz: 18, color: "000000" }), { jc: "center" }), bt ? { fill: RED } : {});
      let tt;
      if (bt) tt = (multi ? days.map((_, k) => D.cell(widths[3 + k], D.par(""), F)).join("") : D.cell(widths[3], D.par(""), F)); // cancel: tanpa nomor & tanda tangan
      else if (multi) tt = days.map((_, k) => rem && gOff + k < daysAll.length - 1 ? D.cell(widths[3 + k], D.par(""), F) : sig(k, widths[3 + k], true)).join(""); // remedial: hanya hari terakhir
      else tt = sig(0, widths[3], no % 2 === 1);
      return D.row(base + tt + ket, { h: tw(12.5) });
    }).join("") || D.row(D.cell(widths.reduce((s, w) => s + w, 0), D.par(D.run("Belum ada peserta", { color: "999999" }), { jc: "center" }), { span: widths.length }), { h: tw(12.5) });

    return D.table(widths, head + body, dense ? { mar: 45 } : {});
    };
    const sp = tw(62), indent = tw(CONT_W - 62);
    const sign = D.par(D.run(`${a.kota || ""}${a.kota ? ", " : ""}${ctx.tglTtd || ""}`), { jc: "center", ind: indent, before: tw(5), keep: 1 })
      + D.par(D.run(a.jabatanTtd ? a.jabatanTtd + "," : ""), { jc: "center", ind: indent, keep: 1 })
      + D.par(a.ttd ? D.inline(a.ttd, 58, 18) : "", { jc: "center", ind: indent, before: a.ttd ? 40 : tw(18), after: a.ttd ? 40 : 0, keep: 1 })
      + D.par(a.namaTtd ? D.run("( ", {}) + D.run(a.namaTtd, { b: 1, u: 1 }) + D.run(" )") : D.run("( ................................ )"), { jc: "center", ind: indent });
    const grp = hariGrup(daysAll);
    const bodyXml = grp.map((g, gi) => (gi ? `<w:p><w:r><w:br w:type="page"/></w:r></w:p>` : "") + title(D, "DAFTAR HADIR PESERTA" + (grp.length > 1 ? ` (HARI KE-${grp.slice(0, gi).reduce((n, x) => n + x.length, 0) + 1} S.D. ${grp.slice(0, gi).reduce((n, x) => n + x.length, 0) + g.length})` : ""))
      + infoTable(D, [["Kegiatan", a.kegiatan], ["Tanggal", ctx.hariTanggal], ["Waktu", ctx.waktu], ["Tempat", a.tempat]]) + gap(D)
      + tabel(g, grp.slice(0, gi).reduce((n, x) => n + x.length, 0))).join("") + sign;
    return D.build(bodyXml, ctx.kopHead, ctx.kopFoot);
  }

  /* Dokumentasi: foto tiap peserta (4 per halaman) */
  function selfie(ev, ctx) { // Absen Selfie: satu tabel per hari, kolom Absen Pagi & Absen Siang
    const D = docDari(ctx), a = ev.acara, list = ev.peserta.filter(p => (p.nama || "").trim() || p.instansi), PER = 4;
    const wmm = [9, 36, 34, (CONT_W - 79) / 2, (CONT_W - 79) / 2], widths = wmm.map(tw), RED = "FF6B6B", YEL = "FFF200";
    const dyN = hariList(a).filter(Boolean), dh = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    let xml = "", first = true;
    dyN.forEach((d, hi) => {
      for (let j = 0, pi = 0; j < Math.max(list.length, 1); j += PER, pi++) {
        const c = list.slice(j, j + PER);
        const th = (w, t) => D.cell(w, D.par(D.run(t, { b: 1, color: "FFFFFF", sz: 20 }), { jc: "center", before: 40, after: 40 }), { fill: "F58220" });
        const rows = c.map((p, k) => {
          const bt = !!p.batal, rem = !bt && !!p.remedial, F = bt ? { fill: RED } : rem ? { fill: YEL } : {}, tc = bt || rem ? { color: "000000" } : {};
          const ft = key => { const u = p.sf && p.sf[d] && p.sf[d][key]; return D.cell(widths[key === "p" ? 3 : 4], bt ? D.par("") : u ? D.par(D.inline(u, 30, 40), { jc: "center", before: 40, after: 40 }) : D.par(D.run("Belum absen", { color: "999999", sz: 18 }), { jc: "center" }), bt ? { fill: RED } : {}); };
          return D.row(D.cell(widths[0], D.par(D.run(j + k + 1, tc), { jc: "center" }), F) + D.cell(widths[1], D.par(D.run(p.nama || "", { ...tc, sz: 19 })), F) + D.cell(widths[2], D.par(D.run(p.instansi || "", { ...tc, sz: 19 })), F) + ft("p") + ft("s"), { h: tw(46) });
        }).join("") || D.row(D.cell(widths.reduce((s, w) => s + w, 0), D.par(D.run("Belum ada peserta", { color: "999999" }), { jc: "center" }), { span: widths.length }), { h: tw(12.5) });
        if (!first) xml += `<w:p><w:r><w:br w:type="page"/></w:r></w:p>`; first = false;
        xml += title(D, "ABSEN SELFIE PESERTA", pi) + infoTable(D, [["Nama Kegiatan", a.kegiatan], ["Hari / Tanggal", `Hari ke-${hi + 1} · ${dh.format(toD(d))}`]]) + gap(D)
          + D.table(widths, D.row(th(widths[0], "No") + th(widths[1], "Nama Peserta") + th(widths[2], "Instansi / Perusahaan") + th(widths[3], "Absen Pagi") + th(widths[4], "Absen Siang"), { head: 1 }) + rows);
      }
    });
    return D.build(xml, ctx.kopHead, ctx.kopFoot);
  }
  function dokumentasi(ev, ctx) {
    const D = docDari(ctx), a = ev.acara, list0 = ev.peserta.filter(p => (p.nama || "").trim() || p.instansi || adaFoto(p)), enam = list0.some(p => fotoN(a, p) === 6);
    if (enam) { // PTP Ahli: satu bagian per hari foto (Hari 1/2/3), tiap bagian 2 kolom foto; ganti halaman antar bagian
      let xml6 = "";
      [0, 1, 2].forEach(hd => { xml6 += (hd ? `<w:p><w:r><w:br w:type="page"/></w:r></w:p>` : "") + dokXml(D, a, list0.map(p => ({ ...p, foto: p[FOTO_KEYS[hd * 2]], foto2: p[FOTO_KEYS[hd * 2 + 1]] })), true, false, "DOKUMENTASI PESERTA HARI " + (hd + 1)); });
      return D.build(xml6, ctx.kopHead, ctx.kopFoot);
    }
    return D.build(dokXml(D, a, list0, fotoDua(a), list0.some(p => fotoN(a, p) === 5), "DOKUMENTASI PESERTA"), ctx.kopHead, ctx.kopFoot);
  }
  function dokXml(D, a, list, dkOn, lima, JUDUL) {
    const PER = lima ? 3 : 4;
    const fk = dkOn ? ["foto", "foto2"] : ["foto"];
    const wmm = dkOn ? [9, 32, 32, ...fk.map(() => (CONT_W - 73) / 2)] : [10, 45, 44, CONT_W - 99], widths = wmm.map(tw);
    const RED = "FF6B6B", YEL = "FFF200", pw = dkOn ? 46 : 60, ph = dkOn ? 30.7 : 40; // warna sama dengan daftar hadir
    let xml = "";
    if (lima) { // program 5 foto: tiap peserta 2 baris (foto 1-3, lalu foto 4-5 + identitas); 3 peserta per halaman
      const wId = tw(44), wF = tw((CONT_W - 44) / 3), pw5 = 39, ph5 = 26;
      for (let j = 0, pi = 0; j < Math.max(list.length, 1); j += PER, pi++) {
        const c = list.slice(j, j + PER);
        const fc = (p, key, keep, top) => { const bt = !!p.batal, rem = !bt && !!p.remedial, F = bt ? { fill: RED, top } : { top }; return D.cell(wF, bt ? D.par("") : p[key] ? D.par(D.inline(p[key], pw5, ph5), { jc: "center", before: 30, after: rem ? 0 : 30, keep }) + (rem ? D.par(D.run("DI BATCH SEBELUMNYA", { b: 1, sz: 16, color: "000000" }), { jc: "center", after: 20, keep }) : "") : rem ? D.par(D.run("DI BATCH SEBELUMNYA", { b: 1, sz: 18, color: "000000" }), { jc: "center", before: 120, keep }) : D.par(D.run("Belum ada foto", { color: "999999", sz: 18 }), { jc: "center", keep }), F); };
        const rows5 = c.map((p, k) => {
          const bt = !!p.batal, rem = !bt && !!p.remedial, F = bt ? { fill: RED } : rem ? { fill: YEL } : {}, tc = bt || rem ? { color: "000000" } : {};
          const top = k ? 1 : 0; // garis tebal pemisah antar peserta
          const idc = D.cell(wId, D.par(D.run(`${j + k + 1}. ${p.nama || ""}`, { ...tc, b: 1, sz: 18 }), { before: 20, after: 20 }) + D.par(D.run(p.instansi || "", { ...tc, sz: 17 })), { ...F, top, vm: "restart" });
          const idv = D.cell(wId, "", { ...F, vm: "cont" });
          const kos = D.cell(wF, D.par(""), bt ? { fill: RED } : {});
          return D.row(idc + fc(p, "foto", 1, top) + fc(p, "foto2", 1, top) + fc(p, "foto3", 1, top), { h: tw(31) }) + D.row(idv + fc(p, "foto4") + fc(p, "foto5") + kos, { h: tw(31) });
        }).join("") || D.row(D.cell(wId + 3 * wF, D.par(D.run("Belum ada peserta", { color: "999999" }), { jc: "center" }), { span: 4 }), { h: tw(12.5) });
        if (pi) xml += `<w:p><w:r><w:br w:type="page"/></w:r></w:p>`;
        xml += title(D, JUDUL, pi) + infoTable(D, [["Nama Kegiatan", a.kegiatan]]) + gap(D) + D.table([wId, wF, wF, wF], rows5);
      }
      return xml;
    }
    for (let j = 0, pi = 0; j < Math.max(list.length, 1); j += PER, pi++) {
      const c = list.slice(j, j + PER);
      const th = (w, t) => D.cell(w, D.par(D.run(t, { b: 1, color: "FFFFFF", sz: 20 }), { jc: "center", before: 40, after: 40 }), { fill: "F58220" });
      const rows = c.map((p, k) => {
        const bt = !!p.batal, rem = !bt && !!p.remedial, F = bt ? { fill: RED } : rem ? { fill: YEL } : {}, tc = bt || rem ? { color: "000000" } : {};
        const fotos = fk.map((key, fi) => D.cell(widths[3 + fi], bt ? D.par("") : p[key] ? D.par(D.inline(p[key], pw, ph), { jc: "center", before: 40, after: rem ? 0 : 40 }) + (rem ? D.par(D.run("DI BATCH SEBELUMNYA", { b: 1, sz: 18, color: "000000" }), { jc: "center", before: 20, after: 40 }) : "") : rem ? D.par(D.run("DI BATCH SEBELUMNYA", { b: 1, sz: 20, color: "000000" }), { jc: "center", before: 120 }) : D.par(D.run("Belum ada foto", { color: "999999", sz: 18 }), { jc: "center" }), bt ? { fill: RED } : {})).join("");
        return D.row(D.cell(widths[0], D.par(D.run(j + k + 1, tc), { jc: "center" }), F) + D.cell(widths[1], D.par(D.run(p.nama || "", tc)), F) + D.cell(widths[2], D.par(D.run(p.instansi || "", { ...tc, sz: dkOn ? 18 : 19 })), F) + fotos, { h: tw(46) });
      }).join("")
        || D.row(D.cell(widths.reduce((s, w) => s + w, 0), D.par(D.run("Belum ada peserta", { color: "999999" }), { jc: "center" }), { span: widths.length }), { h: tw(12.5) });
      if (pi) xml += `<w:p><w:r><w:br w:type="page"/></w:r></w:p>`;
      xml += title(D, JUDUL, pi) + infoTable(D, [["Nama Kegiatan", a.kegiatan]]) + gap(D)
        + D.table(widths, D.row(th(widths[0], "No") + th(widths[1], "Nama Peserta") + th(widths[2], "Instansi / Perusahaan") + (dkOn ? th(widths[3], "Foto 1") + th(widths[4], "Foto 2") : th(widths[3], "Foto")), { head: 1 }) + rows);
    }
    return xml;
  }


  /* ---------- Laporan: Daftar Nilai, Daftar Nama (keterangan), Dokumentasi Harian ---------- */
  const CAL = "Calibri", BLACK = "000000";
  const lr = (D, t, o = {}) => D.run(t, { font: CAL, ...o });
  const upc = s => String(s || "").toUpperCase();
  const lapTitle = (D, t, o = {}) => D.par(lr(D, t, { b: 1, sz: o.sz || 28 }), { jc: "center", after: tw(o.after == null ? 1.5 : o.after), keep: 1 });
  const lapTable = (D, Wm, rows) => D.table(Wm.map(tw), rows, { bc: BLACK, ind: -tw(8) });
  const lapHead = (D, Wm, labels, fill) => D.row(labels.map((t, i) => D.cell(tw(Wm[i]), D.par(lr(D, t, { b: 1, sz: 22 }), { jc: "center" }), { fill })).join(""), { head: 1, h: tw(4.8) });
  const lapEmpty = (D, Wm) => D.row(D.cell(tw(Wm.reduce((a, b) => a + b, 0)), D.par(lr(D, "Belum ada peserta", { color: "999999" }), { jc: "center" }), { span: Wm.length }), { h: tw(4.8) });

  function nilai(ev, ctx) {
    const D = docDari(ctx), L = ev.lap || {}, T = ctx.lap, eT = semOn(ev), Wm = eT ? [10, 38, 52, 30, 30, 30] : [10, 46, 64, 35, 35], W = Wm.map(tw);
    const rows = ev.peserta.filter(p => (p.nama || "").trim()); // peserta Cancel tetap tercantum (baris merah, nilai "CANCEL")
    const body = rows.map((p, i) => { const F = p.batal ? { fill: "FF6B6B" } : {}, c = p.batal ? { color: BLACK } : undefined, nv = v => p.batal ? "CANCEL" : (v || "");
      return D.row(
      D.cell(W[0], D.par(lr(D, i + 1, c), { jc: "center" }), F) + D.cell(W[1], D.par(lr(D, upc(p.nama), c)), F) + D.cell(W[2], D.par(lr(D, upc(p.instansi), c)), F)
      + D.cell(W[3], D.par(lr(D, nv(p.ut), c), { jc: "center" }), F) + D.cell(W[4], D.par(lr(D, nv(p.up), c), { jc: "center" }), F) + (eT ? D.cell(W[5], D.par(lr(D, nv(p.sm), c), { jc: "center" }), F) : ""), { h: tw(4.8) }); }).join("") || lapEmpty(D, Wm);
    const blk = s => {
      const lines = String(s.jab || "").split("\n"); while (lines.length < 2) lines.push("");
      return lines.map(l => D.par(l ? lr(D, l) : "", { jc: "center" })).join("")
        + D.par(s.ttd ? D.inline(s.ttd, 56, 17) : "", { jc: "center", before: s.ttd ? 40 : tw(18), after: s.ttd ? 40 : 0 })
        + D.par(s.nama ? lr(D, s.nama, { b: 1, u: 1 }) : "", { jc: "center" })
        + (s.nip ? D.par(lr(D, "NIP. " + s.nip, { sz: 21 }), { jc: "center" }) : "");
    };
    const sign = D.table([tw(87), tw(87)], D.row(D.cell(tw(87), D.par("")) + D.cell(tw(87), blk(ahliNilai(ev)))), { border: false });
    const xml = lapTitle(D, "DAFTAR NILAI PESERTA") + lapTitle(D, T.keg) + lapTitle(D, "TANGGAL : " + T.tgl1, { sz: 26, after: 3 })
      + lapTable(D, Wm, lapHead(D, Wm, ["NO", "NAMA", "INSTANSI", "NILAI UJIAN TEORI", "NILAI UJIAN PRAKTEK", ...(eT ? ["NILAI SEMINAR"] : [])], "FFD84A") + body)
      + D.par(lr(D, T.ttd), { jc: "center", ind: tw(87), before: tw(4), keep: 1 }) + sign;
    return D.build(xml, ctx.kopHead, ctx.kopFoot);
  }


  function hasil(ev, ctx) {
    const D = docDari(ctx), T = ctx.lap, Wm = [10.5, 64, 89, 26.5], W = Wm.map(tw), RED = "FF6B6B";
    const rows = ev.peserta.filter(p => (p.nama || "").trim());
    const body = rows.map((p, i) => {
      const red = p.batal || p.hasil === "tidak", t = p.batal ? "CANCEL" : p.hasil === "tidak" ? "TIDAK LULUS" : p.hasil === "lulus" ? "LULUS" : "", F = red ? { fill: RED } : {}, k = { color: red ? BLACK : "404040" };
      return D.row(D.cell(W[0], D.par(lr(D, i + 1, { color: BLACK }), { jc: "center" }), F) + D.cell(W[1], D.par(lr(D, upc(p.nama), { color: BLACK })), F)
        + D.cell(W[2], D.par(lr(D, upc(p.instansi), { color: BLACK }), { jc: "center" }), F) + D.cell(W[3], D.par(t ? lr(D, t, k) : "", { jc: "center" }), F), { h: tw(4.8) });
    }).join("") || lapEmpty(D, Wm);
    const fo = (inner, o = {}) => D.par(inner, { keep: 1, ...o });
    const IND = tw(93), INDR = -tw(7), r = (t, o) => lr(D, t, o);
    const xml = lapTitle(D, "DAFTAR NAMA PESERTA " + T.keg) + lapTitle(D, (T.batch ? `(BATCH ${T.batch}) ` : "") + T.rentang, { after: 3 })
      + lapTable(D, Wm, lapHead(D, Wm, ["NO", "NAMA", "INSTANSI", "KETERANGAN"], "FFFF54") + body)
      + fo(r("E.") + "<w:r><w:tab/></w:r>" + r("PENUTUP"), { before: tw(5), ind: tw(8.7), hang: tw(6.9) })
      + fo(r("Demikian Laporan ini kami sampaikan dengan data yang sebenar benarnya"), { ind: tw(8.7) })
      + fo(r("HORMAT KAMI,"), { jc: "center", ind: IND, indR: INDR, before: tw(3) })
      + fo(r("LINTAS PENGEMBANGAN MANAJEMEN INDONESIA"), { jc: "center", ind: IND, indR: INDR })
      + fo(ctx.qr ? D.inline(ctx.qr, 22, 22) : "", { jc: "center", ind: IND, indR: INDR, before: 30, after: 30 })
      + fo(r("CHRISTIEN CHANDRA PANCA", { b: 1, u: 1 }), { jc: "center", ind: IND, indR: INDR })
      + D.par(r("DIREKTUR UTAMA"), { jc: "center", ind: IND, indR: INDR });
    return D.build(xml, ctx.kopHead, ctx.kopFoot);
  }

  function harian(ev, ctx) {
    const D = docDari(ctx), L = ev.lap || {}, T = ctx.lap; let xml = "", first = true;
    T.days.forEach(({ iso, title }) => {
      const h = (L.hari || {})[iso] || { materi: "", fotos: [] }, fs = h.fotos || [], np = Math.max(1, Math.ceil(fs.length / 2));
      for (let pg = 0; pg < np; pg++) {
        const t1 = D.par(lr(D, "DOKUMENTASI " + T.keg, { b: 1, sz: 28 }), { jc: "center", keep: 1, pbb: !first });
        first = false;
        xml += t1 + lapTitle(D, T.rentang + (T.batch ? ` (BATCH ${T.batch})` : ""), { after: 3 })
          + lapTitle(D, title, { after: 0 }) + lapTitle(D, "MATERI" + (h.materi ? "  " + upc(h.materi) : ""), { after: 2 });
        for (let k = 0; k < 2; k++) {
          const u = fs[pg * 2 + k];
          if (u) xml += D.par(D.inline(u, 160, 94), { jc: "center", before: 20, keep: k === 0 ? 1 : 0 });
          else if (!fs.length && k === 0) xml += D.par(lr(D, "(Belum ada foto)", { color: "999999" }), { jc: "center", before: tw(40), after: tw(40) });
        }
      }
    });
    return D.build(xml || D.par(""), ctx.kopHead, ctx.kopFoot);
  }
  function narasumber(ev, ctx) {
    const D = docDari(ctx), L = ev.lap || {}, a = ev.acara, T = ctx.lap, Wm = [27, 50, 31, 52, 30], W = Wm.map(tw), GR = "D9D9D9";
    const hr = d => new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(d);
    const rows = nrCetak(L, T.days.map(x => x.iso).filter(i => !L.nrHari || L.nrHari.includes(i))).map(key => {
      const iso = nrIso(key), first = key === iso, r = nrEf((L.nr || {})[key]), d = toD(iso), lines = String(r.mtxt || "").split("\n").map(x => x.trim()).filter(Boolean);
      const nip = (r.kid && r.kid !== "_m") || r.nip ? D.par(lr(D, "NIP : " + (r.nip || ""), { sz: 21 }), { before: 20 }) : "";
      const mat = lines.length ? lines.map(x => D.par(lr(D, "↓") + "<w:r><w:tab/></w:r>" + lr(D, x), { ind: tw(5), hang: tw(5), before: 10 })).join("") : D.par("");
      return D.row(
        D.cell(W[0], first ? D.par(lr(D, hr(d)), { jc: "center" }) + D.par(lr(D, `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`), { jc: "center" }) : D.par(""))
        + D.cell(W[1], D.par(lr(D, r.nama || "")) + nip) + D.cell(W[2], D.par(lr(D, r.inst || ""), { jc: "center" }))
        + D.cell(W[3], mat) + D.cell(W[4], D.par(nrOnline(r) ? lr(D, "Online", { b: 1 }) : r.ttd ? D.inline(r.ttd, 26, 15) : "", { jc: "center", before: 20, after: 20 })), { h: tw(17) });
    }).join("");
    const head = lapHead(D, Wm, ["Hari / Tanggal", "Narasumber", "Instansi", "Materi", "Tanda Tangan"], GR);
    const indent = tw(CONT_W - 62);
    const sign = D.par(lr(D, `${a.kota || ""}${a.kota ? ", " : ""}${ctx.tglTtd || ""}`), { jc: "center", ind: indent, before: tw(6), keep: 1 })
      + D.par(lr(D, a.jabatanTtd ? a.jabatanTtd + "," : ""), { jc: "center", ind: indent, keep: 1 })
      + D.par(a.ttd ? D.inline(a.ttd, 58, 18) : "", { jc: "center", ind: indent, before: a.ttd ? 40 : tw(18), after: a.ttd ? 40 : 0, keep: 1 })
      + D.par(a.namaTtd ? lr(D, a.namaTtd, { b: 1, u: 1 }) : lr(D, "( ................................ )"), { jc: "center", ind: indent });
    const xml = lapTitle(D, "ABSENSI NARASUMBER") + lapTitle(D, T.keg) + lapTitle(D, "TANGGAL : " + T.rentang + (T.batch ? ` (BATCH ${T.batch})` : ""), { sz: 26, after: 3 })
      + lapTable(D, Wm, head + (rows || lapEmpty(D, Wm))) + sign;
    return D.build(xml, ctx.kopHead, ctx.kopFoot);
  }
  function rundown(ev, ctx) { // Rundown / Jadwal Pembinaan (isi dari Absensi Narasumber)
    const D = docDari(ctx), Wm = [17, 24, 64, 8, 22, 55], W = Wm.map(tw), GR = "D9D9D9", GY = "E7E6E6", [t1, t2] = rdTitle(ev), RD = rdBuild(ev), SZ = 19;
    const head = lapHead(D, Wm, ["HARI", "WAKTU", "MATERI & PEMBINAAN", "", "APLIKASI", "NARASUMBER"], "FFFFFF");
    const C = (i, txt, o = {}) => D.cell(W[i], txt, o);
    const P = (t, o = {}) => D.par(lr(D, t, { sz: SZ, ...(o.r || {}) }), { jc: o.jc, before: 10, after: 10 });
    const rows = RD.map((d, di) => {
      let x = D.row(C(0, D.par(lr(D, "Hari", { b: 1, sz: 20 }), { jc: "center" }) + D.par(lr(D, `Ke – ${d.i + 1}`, { b: 1, sz: 20 }), { jc: "center" }), { vm: "restart" })
        + C(1, P(rdTgl(d.iso), { jc: "center", r: { b: 1, i: 1 } })) + C(2, D.par("")) + C(3, D.par("")) + C(4, D.par("")) + C(5, D.par("")), { h: tw(4.7) });
      d.rows.forEach(r => {
        const g = r.k === "br" || r.k === "iso" ? { fill: GY } : {}, lines = rdLines(r);
        const ns = r.pj ? C(5, P("PJK3", { jc: "center" }))
          : r.ns && r.ns.start ? C(5, D.par(lr(D, r.ns.r.nama || "", { b: 1, u: 1, sz: SZ }), { jc: "center" }) + (rdRole(r.ns.r.inst, r.ns.r.nama) ? P(rdRole(r.ns.r.inst, r.ns.r.nama), { jc: "center" }) : ""), { vm: "restart" })
          : r.ns && r.ns.skip ? C(5, D.par(""), { vm: true }) : C(5, D.par(""));
        x += D.row(C(0, D.par(""), { vm: true }) + C(1, P(r.w, { jc: "center" }), g) + C(2, lines.length ? lines.map(t => P(t)).join("") : D.par(""), g) + C(3, D.par("")) + C(4, r.app ? P(r.app, { jc: "center", r: { b: 1 } }) : D.par("")) + ns, { h: tw(4.7) });
      });
      if (di < RD.length - 1) x += D.row(D.cell(Wm.reduce((a, b) => a + tw(b), 0), D.par(""), { span: 6, fill: "595959" }), { h: tw(2.4) });
      return x;
    }).join("");
    const xml = lapTitle(D, t1) + lapTitle(D, t2, { sz: 26, after: 3 }) + lapTable(D, Wm, head + (rows || lapEmpty(D, Wm)));
    return D.build(xml, ctx.kopHead, ctx.kopFoot);
  }
  /* Satu berkas Word berisi beberapa dokumen: semua penyusun memakai satu Doc bersama (ctx.D, gambar & nomor gambar digabung); tiap D.build hanya mengumpulkan isi, lalu digabung dengan pemisah halaman. */
  function docDari(ctx) { return (ctx && ctx.D) || Doc(); }
  async function gabung(kinds, ev, ctx) {
    const asli = Doc(), parts = [], D = { ...asli, build: body => { parts.push(body); return new Uint8Array(0); } };
    for (const k of kinds) await lapFile(k, ev, { ...ctx, D });
    return asli.build(parts.join('<w:p><w:r><w:br w:type="page"/></w:r></w:p>'), ctx.kopHead, ctx.kopFoot);
  }
  /* format baru: Laporan Penyelenggaraan, Lampiran SKP, Berita Acara */
  function penyelenggaraan(ev, ctx) {
    const D = docDari(ctx), P = lapPenye(ev, ctx.meta), r = (t, o) => lr(D, t, o);
    const g = (cells, wm) => D.row(cells.map((c, i) => D.cell(tw(wm[i]), D.par(c ? r(c) : ""))).join(""));
    const T = (wm, rows) => D.table(wm.map(tw), rows.join(""), { border: false });
    const W1 = [8, 7, 52, 3, 104], W2 = [24, 7, 24, 3, 116], W3 = [31, 24, 3, 116];
    const kv = (h, l, v) => g(["", h, l, ":", v], W1), kh = (h, l) => g(["", h, l, "", ""], W1), sx = (h, t) => g([h, t], [8, 166]);
    const jml = n => `${n} (${kapital(terbilang(n))}) Peserta`;
    const sp = D.par("", { after: tw(1.5) });
    const xml = lapTitle(D, "LAPORAN PENYELENGGARAAN PEMBINAAN", { sz: 26, after: 3 })
      + T([8, 166], [sx("A.", "PENYELENGGARA")]) + T(W1, [kv("a)", "Nama Penyelenggara", P.pj), kv("b)", "Nomor SKP", P.skpNo), kv("c)", "Masa Berlaku", P.skpS)]) + sp
      + T([8, 166], [sx("B.", "PELAKSANAAN KEGIATAN")]) + T(W1, [kv("a)", "Nomor Permohonan teman K3", P.perm), D.row(D.cell(tw(8), D.par("")) + D.cell(tw(7), D.par(r("b)"))) + D.cell(tw(52), D.par(r("Tempat Pelaksanaan"))) + D.cell(tw(3), D.par(r(":"))) + D.cell(tw(104), D.par(r("Kelas      : " + P.tKelas)) + D.par(r("Praktek : " + P.tPrak)))),
        kv("c)", "Metode", P.metode), kv("d)", "Waktu Pelaksanaan", P.waktu), kv("e)", "Bidang Pembinaan", P.bidang), kv("f)", "Jenis Alat", P.alat), kv("g)", "Kelas", P.kelas)]) + sp
      + T([8, 166], [sx("C.", "NARASUMBER")]) + T(W1, [kh("a)", "Instruktur")])
      + P.instr.concat(P.instr.length ? [] : [{ n: "", i: "" }]).map((o, i) => T(W2, [g(["", P.instr.length > 1 ? (i + 1) + "." : "", "Nama/NIP", ":", o.n], W2)]) + T(W3, [g(["", "Instansi", ":", o.i], W3)]) + sp).join("")
      + T(W1, [kh("b)", "Evaluator Teori")]) + T(W2, [g(["", "", "Nama / NIP", ":", P.evT.n], W2)]) + T(W3, [g(["", "Instansi", ":", P.evT.n ? P.evT.i : ""], W3)]) + sp
      + T(W1, [kh("c)", "Evaluator Praktek")]) + (P.evP.length ? P.evP : [{ n: "", i: "" }]).map((o, i) => T(W2, [g(["", P.evP.length > 1 ? (i + 1) + "." : "", "Nama / NIP", ":", o.n], W2)]) + T(W3, [g(["", "Instansi", ":", o.i], W3)]) + sp).join("")
      + T([8, 166], [sx("D.", "KEPESERTAAN")]) + T(W1, [kv("a)", "Jumlah Pendaftar", jml(P.nPes)), kv("b)", "Jumlah Peserta Cancel", jml(P.nC)), kv("c)", "Jumlah Peserta Tidak Lulus", jml(P.nT)), kv("d)", "Jumlah Peserta Lulus", jml(P.nL))]);
    return D.build(xml, ctx.kopHead, ctx.kopFoot);
  }
  function lampiranSkp(ev, ctx) {
    const D = docDari(ctx), P = lapPenye(ev, ctx.meta);
    const xml = ctx.skp ? D.par(D.inline(ctx.skp, PAGE_W - 2 * M_L, PAGE_H - M_T - M_B - 6), { jc: "center" }) : lapTitle(D, "LAMPIRAN SKP " + String(P.bidang || "").toUpperCase()) + D.par(lr(D, "Lampiran SKP belum diunggah (Tindakan → Aset laporan).", { color: "999999" }), { jc: "center" });
    return D.build(xml, ctx.kopHead, ctx.kopFoot);
  }
  function beritaAcara(ev, ctx) {
    const D = docDari(ctx), P = lapPenye(ev, ctx.meta), T = ctx.lap, r = (t, o) => lr(D, t, o), b = t => r(t, { b: 1 });
    const pj = (inner) => D.par(inner, { jc: "both", after: tw(3), line: 276 });
    const tt = t => D.par(r(t, { b: 1, u: 1, sz: 26 }), { jc: "center", keep: 1 });
    const W = [10, 42, 82, 48], C = (i, inner, o) => D.cell(tw(W[i]), inner, o);
    const nm = (a, bb) => D.par(b(a), { jc: "center" }) + D.par(b(bb), { jc: "center" });
    const im = u => D.par(u ? D.inline(u, 42, 19) : "", { jc: "center" });
    const row = (no, un, nama, sg) => D.row(C(0, D.par(r(no))) + C(1, un) + C(2, nama, { va: "center" }) + C(3, sg, { va: "center" }), { h: tw(21) });
    const prov = P.prov ? " Provinsi " + P.prov : "";
    const evI = up2(P.evT.i) + (/kemnaker/i.test(P.evT.i) && !/ri$/i.test(P.evT.i) ? " RI" : "");
    const xml = tt("BERITA ACARA PELAKSANAAN") + tt("PEMBINAAN SERTIFIKASI " + T.keg + " " + T.rentang) + D.par("", { after: tw(3) })
      + pj(r("Pada tanggal ") + b(P.tglBA) + r(" telah dilaksanakan ") + b("Kompetensi Bimbingan Sertifikasi") + r(" secara ") + b(P.metBA) + r(" yang bertempat di ") + b(P.kota + (P.prov ? ", Provinsi " + P.prov : "")) + r("."))
      + pj(r("Pelaksanaan Kompetensi Bimbingan Sertifikasi tersebut diselenggarakan oleh ") + b("Perusahaan Jasa Keselamatan dan Kesehatan Kerja (PJK3) PT. Lintas Pengembangan Manajemen Indonesia") + r("."))
      + pj(r("Jumlah peserta yang terdaftar dalam kegiatan pembinaan sebanyak ") + b(`${P.nPes} (${terbilang(P.nPes)}) orang`) + r(", dan seluruh peserta hadir sebanyak ") + b(`${P.nHadir} (${terbilang(P.nHadir)}) orang`) + r(" sesuai dengan daftar hadir yang telah ditetapkan."))
      + pj(r("Demikian Berita Acara Pelaksanaan Kegiatan ini dibuat sebagai bukti telah dilaksanakannya Kompetensi Bimbingan Sertifikasi serta untuk memenuhi persyaratan administrasi yang berlaku. Berita acara ini ditandatangani secara bersama-sama oleh para pihak yang terkait, yaitu ") + b("PJK3 PT. Lintas Pengembangan Manajemen Indonesia") + r(" dan ") + b("Dinas Tenaga Kerja dan Transmigrasi") + r(" sesuai dengan kewenangan masing-masing."))
      + D.table(W.map(tw), D.row(C(0, D.par(r("No."))) + C(1, D.par(r("Unsur Pelaksana :"))) + C(2, D.par(r("Nama"))) + C(3, D.par(r("Tanda tangan/Stamp"))))
        + row("1.", D.par(r("Evaluator :")), nm(up2(P.evT.n), evI), D.par(b("Online"), { jc: "center" }))
        + row("2.", D.par(r("Penyelenggara :")), nm("CHRISTIEN CHANDRA", "Direktur"), im(ctx.ttdDir))
        + row("3", D.par(r("PIC Kegiatan yang Bertugas")), nm(up2(P.pic), "PJK3 PT.LPMI"), im(P.picTtd))
        + row("4.", D.par(r("Mengetahui :")) + D.par(r("Dinas Tenaga Kerja dan Transmigrasi" + prov)), D.par(b(up2(P.s1n)), { jc: "center" }) + (P.s1nip ? D.par(b("NIP. " + P.s1nip), { jc: "center" }) : "") + D.par(b("Pengawasan Ketenagakerjaan"), { jc: "center" }), im(P.s1ttd))
        + D.row(D.cell(tw(W.reduce((x, y) => x + y, 0)), D.par(r("Catatan : Pelaksanaan ini diselenggarakan sesuai dengan jadwal dan waktu yang telah ditentukan."), { before: tw(2), after: tw(2) }), { span: 4 })), { bc: BLACK });
    return D.build(xml, ctx.kopHead, ctx.kopFoot);
  }
  const up2 = t => String(t || "").toUpperCase();
  async function lapFile(kind, ev, ctx) {
    const nm = safeName(ev.acara.kegiatan || "Kegiatan");
    if (kind === "lp") return { name: `Laporan Penyelenggaraan - ${nm}.docx`, bytes: penyelenggaraan(ev, ctx) };
    if (kind === "skp") return { name: `Lampiran SKP - ${nm}.docx`, bytes: lampiranSkp(ev, ctx) };
    if (kind === "ba") return { name: `Berita Acara - ${nm}.docx`, bytes: beritaAcara(ev, ctx) };
    if (kind === "dh") return { name: `Daftar Hadir - ${nm}.docx`, bytes: daftarHadir(ev, ctx) };
    if (kind === "dk") {
      const ev2 = { ...ev, peserta: [] };
      for (const p of ev.peserta) { const q = { ...p }; for (const fk of FOTO_KEYS) q[fk] = p[fk] ? await kecil(p[fk]) : ""; ev2.peserta.push(q); }
      return { name: `Dokumentasi Peserta - ${nm}.docx`, bytes: dokumentasi(ev2, ctx) };
    }
    if (kind === "sf") {
      const ev2 = { ...ev, peserta: [] };
      for (const p of ev.peserta) { const sf = {}; for (const d of Object.keys(p.sf || {})) { sf[d] = {}; for (const k of ["p", "s"]) if (p.sf[d][k]) sf[d][k] = await kecil(p.sf[d][k], 640); } ev2.peserta.push({ ...p, sf }); }
      return { name: `Absen Selfie Peserta - ${nm}.docx`, bytes: selfie(ev2, ctx) };
    }
    if (kind === "nl") return { name: `Daftar Nilai Peserta - ${nm}.docx`, bytes: nilai(ev, ctx) };
    if (kind === "ln") return { name: `Daftar Peserta Lulus-Tidak Lulus - ${nm}.docx`, bytes: hasil(ev, ctx) };
    if (kind === "nr") return { name: `Absensi Narasumber - ${nm}.docx`, bytes: narasumber(ev, ctx) };
    if (kind === "rd") return { name: `Rundown - ${nm}.docx`, bytes: rundown(ev, ctx) };
    const hari = {};
    for (const d of Object.keys((ev.lap || {}).hari || {})) hari[d] = { ...ev.lap.hari[d], fotos: await Promise.all((ev.lap.hari[d].fotos || []).map(u => kecil(u, 960))) };
    return { name: `Dokumentasi Harian - ${nm}.docx`, bytes: harian({ ...ev, lap: { ...ev.lap, hari } }, ctx) };
  }

  /* kecilkan foto agar berkas Word ringan (±70 KB/foto); foto asli tetap utuh di folder "Foto Dokumentasi" */
  async function kecil(url, maxSide = 720) {
    try {
      if (typeof document === "undefined" || !/^data:image\/jpe?g/i.test(url || "")) return url;
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const s = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight)); if (s >= 1) return url;
      const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.72);
    } catch (e) { return url; }
  }
  const toDataUrl = bytes => new Promise((res, rej) => {
    const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }));
  });
  const MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  // hasil: [{ key, path, name, data(dataURL), hash }] – dipakai Cloud.sync()
  async function berkas(ev, ctx) {
    const out = [], nm = safeName(ev.acara.kegiatan || "Kegiatan");
    const hasP = ev.peserta.some(p => (p.nama || "").trim());
    if (!hasP && !(ev.acara.kegiatan || "").trim()) return out;
    const add = async (key, name, bytes) => { const data = await toDataUrl(bytes); out.push({ key, path: [], name, data, hash: fnv(name + "|" + data.length + "|" + data.slice(-64) + "|" + crc32(bytes)) }); };
    const LP = ev.lap || {}; // urutan (nomor di depan nama berkas): 1 Daftar Hadir, 2 Nilai, 3 Absensi Narasumber, 4 Dok. Harian, 5 Dok. Peserta, 6 Lulus/Tidak Lulus
    const NO = LP.selfie ? { rd: 0, dh: 1, sf: 2, nl: 3, nr: 4, dy: 5, dk: 6, ln: 7 } : { rd: 0, dh: 1, nl: 2, nr: 3, dy: 4, dk: 5, ln: 6 }; // Absen Selfie (bila dicentang) tepat setelah Daftar Hadir
    const daftar = FMT2(ev) ? lpnUrut(ev).map(x => [true, x[0]]) : [[rdOn(ev), "rd"], [true, "dh"], [LP.selfie, "sf"], [LP.nilai, "nl"], [LP.nara, "nr"], [LP.harian, "dy"], [true, "dk"], [LP.hasil, "ln"]];
    if (FMT2(ev)) daftar.forEach(([, k], i) => { NO[k] = i + 1; }); // format baru: nomor berkas mengikuti urutan laporan
    for (const [flag, kind] of daftar) {
      if (!flag) continue;
      if (kind === "dk") {
        if (!ev.peserta.some(adaFoto)) continue;
        const ev2 = { ...ev, peserta: [] };
        for (const p of ev.peserta) { const q = { ...p }; for (const fk of FOTO_KEYS) q[fk] = p[fk] ? await kecil(p[fk]) : ""; ev2.peserta.push(q); }
        await add("doc:dk", `${NO.dk}. Dokumentasi Peserta - ${nm}.docx`, dokumentasi(ev2, ctx)); continue;
      }
      if (kind === "dh") { await add("doc:dh", `${NO.dh}. Daftar Hadir - ${nm}.docx`, daftarHadir(ev, ctx)); continue; }
      if (kind === "skp" && !ctx.skp) continue; // lampiran SKP belum diunggah / belum termuat: berkas tidak dibuat dulu
      const r = await lapFile(kind, ev, ctx); await add("doc:" + kind, `${NO[kind]}. ${r.name}`, r.bytes);
    }
    return out;
  }
  return { berkas, daftarHadir, dokumentasi, selfie, nilai, hasil, harian, narasumber, rundown, lapFile, gabung, kecil, zip, crc32 };
})();
// ---- khusus APK: konteks berkas Word (kop surat dibaca dari berkas lokal -> data URL) ----
let KOPD = null;
async function imgData(u) { try { const r = await fetch(u), b = await r.blob(); return await new Promise(res => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = () => res(""); f.readAsDataURL(b); }); } catch (e) { return ""; } }
async function docCtx(ev) { if (!KOPD) KOPD = [await imgData(KOP_HEAD), await imgData(KOP_FOOT)]; const days = hariList(ev.acara); return { days, pendek: hariPendek, tglTtd: fmtTglPendek(ev.acara.tglTtd), hariTanggal: hariTanggal(ev.acara, days), waktu: waktu(ev.acara), kopHead: KOPD[0], kopFoot: KOPD[1], lap: lapTexts(ev), qr: LAP_QR }; }
window.Wrd = { CSS, docCtx, renderSet, kelasGroups, rdOn, kelasKey, hariList, fotoDua, isB3, jenisOf, hariTanggal, waktu, lapTexts, nrKeys, nrOff, nrEf, naraNew, NR_KEY, Word, hariPendek, fmtTglPendek, LAP_QR, safeName, judulDasar, ahliNilai };
})();
