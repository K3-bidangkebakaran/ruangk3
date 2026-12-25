# Aplikasi Marketing LPMI

- **Aplikasi** (marketing & koordinator, login): `https://ruangk3.com/marketing/` (PWA, bisa dipasang di HP lewat Chrome → Instal aplikasi).
- **Link client** (tanpa login): `https://ruangk3.com/marketing/isi/?k=<kode>`. Dibuat marketing per perusahaan, tertutup otomatis H-1 pukul 00.00 waktu kegiatan.
- **Akun** dibuat di panel admin ruangk3.com → menu **Akun Marketing** (`marketing/admin.html`).
- **Berkas peserta** (KTP, pas foto, ijazah, surat pernyataan, surat aktif bekerja, pakta integritas) disimpan di **Google Drive** lewat Apps Script khusus marketing (`marketing/apps-script/Code.gs`), di **Google Drive yang sama dengan Daftar Hadir & Dokumentasi**: folder **"Data Marketing"** (sejajar folder "Daftar Hadir & Dokumentasi - LPMI", di dalam "Ruangk3.com") / `<tgl> <kegiatan>` / `<PT>` / `<NAMA - NIK>`, format dokumen di `Data Marketing/_Format Dokumen`.

Alur (sesuai prototipe desain Adrian, artifact "Aplikasi marketing pendaftaran peserta"):
1. Koordinator membuat jadwal di Matriks jadwal (nama, tanggal, tempat, zona, persyaratan berkas, format pakta integritas & surat pernyataan).
2. Marketing memilih jadwal, menempel daftar perusahaan, membuat link client, mengirimnya lewat WhatsApp.
3. Client membuka link: isi data peserta (NIK 16 angka, nama, TTL, alamat) lalu unggah berkas. Bisa kembali kapan saja sebelum batas.
4. H-1 link tertutup; marketing menambah peserta / melengkapi berkas sendiri.
5. Koordinator melihat semua peserta (dengan NIK) dan mengunduh Excel; marketing melihat NIK peserta client-nya sendiri saja.

## Berkas: kompres otomatis & gabung ijazah fotokopi + SPTJM (API_VER 4)

- Semua berkas dikompres di perangkat sebelum dikirim sampai **< 2 MB** (`siapkanBerkas`; foto JPEG diperkecil bertahap, PDF > 2 MB dirender ulang per halaman jadi JPEG lewat pdf.js). Berkas asli boleh sampai 30 MB.
- Peserta dengan **ijazah fotokopi**: begitu fotokopi ijazah dan SPTJM sama-sama ada, keduanya disimpan sebagai **satu PDF** "Ijazah + SPTJM - NAMA.pdf" (`unggahBerkas` + `gabungPdf`, ijazah dulu lalu SPTJM). `berkas.ijazah` dan `berkas.surat` menunjuk berkas Drive yang sama, `{gabung:1, hal}` (`hal` = jumlah halaman bagian ijazah, dipakai saat salah satu bagian diganti). Rekap Kegiatan Marketing menampilkan satu baris "Fotokopi ijazah + SPTJM"; data lama yang masih terpisah digabung saat diunduh.
- Pustaka PDF di `marketing/vendor/` (pdf-lib 1.17.1, pdf.js 3.11.174), dimuat hanya saat dibutuhkan.
- Apps Script **API_VER 4**: `upload` menerima `gabung` (membuang berkas ijazah & SPTJM lama, berkas yang masih dipakai jenis lain tidak dibuang), `lihat` boleh dipakai client (tanpa akun, sebelum link tutup) hanya untuk ijazah/SPTJM pesertanya sendiri (`pid`). Apps Script lama tetap berjalan: berkas disimpan terpisah seperti dulu. **Tempel ulang `apps-script/Code.gs` lalu Deploy versi baru.**

## Time of payment & No. HP

`mk_link/{kode}/top` = `{termin: cash|7|14|30|45|60|lain, ket, jt (YYYY-MM-DD jatuh tempo), t, by}`: diisi marketing pemilik link atau koordinator (Kelola client / Semua peserta). Jatuh tempo bawaan = tanggal selesai kegiatan + termin (cash = tanggal mulai), bisa diubah. Peserta punya `hp` (No. HP / WhatsApp, wajib untuk peserta baru). Saat Running, `hp`, nama marketing, dan time of payment ikut ke Daftar Hadir dan masuk Database Peserta. Aturan Firebase tidak berubah (ditulis lewat aturan `mk_link/$k` yang sudah ada).

## Submit seluruh peserta (client)

Tombol client **"Submit seluruh peserta"** (dulu "Semua peserta sudah diisi") menulis `mk_link/{kode}/selesai` = waktu submit (boleh diulang; tidak memeriksa kelengkapan berkas). Aplikasi marketing: akun marketing pemilik link mendapat **pop up di beranda** (`popSub`) untuk setiap submit baru, ditandai sudah dilihat lewat `mk_link/{kode}/subLihat` = waktu submit yang dilihat; menu Client saya, Kelola client, dan Semua peserta menampilkan keterangan "✓ Data peserta tersubmit · <waktu>".

## Persyaratan peserta (tetap)

Lima persyaratan **wajib** untuk semua jadwal (tidak bisa dimatikan): KTP, pas foto, ijazah (+ SPTJM bila fotokopi), surat keterangan aktif bekerja, pakta integritas. **Persyaratan tambahan** yang dicentang koordinator per jadwal: surat keterangan sehat dan CV (`syarat.sehat` / `syarat.cv`; jadwal lama tanpa isian = otomatis bila judul mengandung "Ahli"). Format dokumen tetap (Word) di `marketing/format/`: `Pakta-Integritas-LPMI.docx` dan `SPTJM-Ijazah-Fotokopi.docx` (`M.FORMAT_DOK`), tidak lagi diunggah per jadwal.

## Berkas & format

| Berkas | Format | Keterangan |
|---|---|---|
| Pas foto | JPG/PNG | |
| KTP | PDF/JPG/PNG | |
| Ijazah (asli / fotokopi legalisir), SPTJM | PDF | SPTJM wajib bila ijazah fotokopi |
| Surat keterangan aktif bekerja | PDF | |
| Pakta integritas | PDF | format dari koordinator |
| Surat keterangan sehat, Curriculum Vitae (CV) | PDF | **khusus kegiatan Ahli K3 semua bidang** (judul kegiatan / program / alat peserta mengandung "Ahli") |

Berkas PDF boleh dipotret dengan HP: aplikasi mengubah foto menjadi PDF A4 sebelum diunggah. Apps Script menolak format yang salah.

## Rekap Kegiatan Marketing (panel admin)

Sub menu **Akun Marketing → Rekap Kegiatan Marketing** (`marketing/rekap.html`): daftar kegiatan dari koordinator → daftar peserta → detail lengkap (tombol Salin per baris & Salin semua) + unduh berkas. Dibuka dengan **akun Koordinator marketing** (login sekali per perangkat), karena panel admin masuk Firebase sebagai pengguna anonim dan data peserta berisi NIK.

## Rekap Kegiatan Marketing untuk admin web (tanpa login koordinator)

Dibuka dari panel admin (Portal Marketing › Rekap Kegiatan Marketing) oleh admin yang sedang masuk: langsung tampil tanpa login koordinator (login anonim; data dibaca langsung karena aturan Firebase tingkat atas `auth != null`). Dibuka di luar panel admin: tetap login akun Koordinator.
Unduh berkas peserta memakai Apps Script marketing **API_VER 3** (`lihat` dengan `kode` = Kode Akses Daftar Hadir dari perangkat admin, dicocokkan dengan Script Property `KODE_ADMIN`). Pemasangan sekali: tempel `Code.gs` terbaru, di fungsi `aturKodeAdmin` ganti `TEMPEL_KODE_AKSES_DAFTAR_HADIR` dengan Kode Akses Daftar Hadir (Script Property `TOKEN` proyek Daftar Hadir), Run `aturKodeAdmin`, lalu Deploy versi baru.

## Tombol Running (Rekap Kegiatan Marketing → Input Kegiatan)

Di panel admin, kegiatan yang **semua pesertanya lengkap** menampilkan tombol **Running** (daftar kegiatan & halaman peserta). Ditekan → panel admin membuka Daftar Hadir › Input Kegiatan dan membuat **kegiatan baru** (`dariMarketing` di `daftar-hadir/index.html`): nama kegiatan & kelas (Damkar kelas, PAPA per alat, program per peserta), tanggal mulai–selesai, tempat, zona, dan semua peserta (nama + perusahaan + kelas/alat/program). NIK & berkas tidak ikut. Admin tinggal melengkapi PIC, narasumber, jam, penandatangan. Penanda `mk_jadwal/{jid}/run = {id kegiatan Daftar Hadir, t, by}` → tombol menjadi "✓ Running · Buka di Input Kegiatan" (kegiatan tidak dibuat dua kali; mengubah jadwal tidak menghapus penanda).

## Data Firebase (ROOT `artifacts/k3-kebakaran-app-v5/public/data`)

| Node | Isi |
|---|---|
| `mk_akun/{uid}` | `{nama, user, hp, peran: "marketing" \| "koordinator", aktif, dibuat}` (uid = Firebase Auth) |
| `mk_jadwal/{jid}` | `{nama, mulai, selesai, tempat, zona, syarat{ktp,foto,ijazah,sk,pakta}, tpl{pakta,surat:{id,name,url}}, t, by, dibuat}` |
| `mk_link/{kode}` | `{jid, pt, alamat, mk (uid), mkNama, mkHp, jadwal (salinan), tutup (ms), rid, dibuat, dikirim, selesai (waktu Submit seluruh peserta), subLihat, peserta/{pid}: {nik, nama, tempat, tgl, pt, alamat, ijazah: asli\|kopi, berkas/{jenis}: {id Drive, name, t}, t0, t, by}}` |
| `mk_ringkas/{jid}/{rid}` | `{pt, mk, mkNama, n, peserta/{pid}: {nama, ok}}` TANPA NIK, untuk layar "Semua peserta" marketing lain |
| `mk_timeline/{jid}` | ringkasan jadwal untuk menu Timeline Kegiatan panel admin `{nama, jenis, mulai, selesai, tempat, zona, client, peserta, lengkap, run, t}` (TANPA NIK/nama peserta; ditulis otomatis aplikasi marketing akun koordinator, dibaca panel admin anonim) |
| `mk_runreq/{jid}` | permintaan Running dari aplikasi marketing (koordinator) `{pjk3: lpmi\|jabar, d (data kegiatan TANPA NIK/berkas), nama, t, by, byNama, klaim, err}`; diproses lalu DIHAPUS panel admin web PJK3 itu (Admin Utama / LPMI01 / LPMI02, login anonim) | kecil, sementara |
| `mk_pengaturan/drive` | `{url}` URL Web App Apps Script marketing (diisi koordinator di Pengaturan) |

Kode link (10 karakter acak) = kunci akses data client. Daftar `mk_link` tidak bisa dibaca client; marketing hanya membaca link miliknya (query `mk`), koordinator semuanya.
`rid` sengaja berbeda dari kode link supaya marketing lain (yang membaca `mk_ringkas`) tidak bisa membuka link berisi NIK.

## Aturan Firebase (WAJIB dipasang Adrian)

Firebase Console → Realtime Database → Rules, di dalam node `artifacts/k3-kebakaran-app-v5/public/data` (sejajar `dh_pic`). Ganti blok `mk_akun` lama dengan seluruh blok ini:

```json
"mk_akun": {
  ".read": "auth != null && auth.token.firebase.sign_in_provider == 'anonymous'",
  ".write": "auth != null && auth.token.firebase.sign_in_provider == 'anonymous'",
  "$uid": { ".read": "auth != null && auth.uid == $uid" }
},
"mk_jadwal": {
  ".read": "auth != null && root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid).exists() && root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid + '/aktif').val() != false",
  ".write": "auth != null && root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid + '/peran').val() == 'koordinator' && root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid + '/aktif').val() != false"
},
"mk_timeline": {
  ".read": "auth != null",
  "$jid": { ".write": "auth != null && root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid + '/peran').val() == 'koordinator' && root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid + '/aktif').val() != false" }
},
"mk_runreq": {
  ".read": "auth != null",
  ".write": "auth != null"
},
"mk_pengaturan": {
  ".read": "auth != null",
  ".write": "auth != null && root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid + '/peran').val() == 'koordinator' && root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid + '/aktif').val() != false"
},
"mk_link": {
  ".read": "auth != null && root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid + '/aktif').val() != false && (root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid + '/peran').val() == 'koordinator' || (root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid).exists() && query.orderByChild == 'mk' && query.equalTo == auth.uid))",
  ".indexOn": ["mk", "jid"],
  "$k": {
    ".read": "auth != null",
    ".write": "auth != null && root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid).exists() && root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid + '/aktif').val() != false && (root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid + '/peran').val() == 'koordinator' || (!data.exists() && newData.child('mk').val() == auth.uid) || (data.child('mk').val() == auth.uid && (!newData.exists() || newData.child('mk').val() == auth.uid)))",
    "peserta": { ".write": "auth != null && now < data.parent().child('tutup').val()" },
    "selesai": { ".write": "auth != null && now < data.parent().child('tutup').val()" }
  }
},
"mk_ringkas": {
  ".read": "auth != null && root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid).exists() && root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid + '/aktif').val() != false",
  "$jid": {
    "$rid": {
      ".write": "auth != null && root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid).exists() && root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid + '/aktif').val() != false && (root.child('artifacts/k3-kebakaran-app-v5/public/data/mk_akun/' + auth.uid + '/peran').val() == 'koordinator' || (newData.exists() && newData.child('mk').val() == auth.uid && (!data.exists() || data.child('mk').val() == auth.uid)) || (!newData.exists() && data.child('mk').val() == auth.uid))"
    }
  }
}
```

Penjelasan singkat:
- Client (login anonim) hanya bisa membaca/menulis `mk_link/<kode>` yang kodenya ia tahu, dan hanya bagian `peserta` & `selesai`, dan hanya sebelum `tutup` (jam server).
- Marketing membuat & mengubah link miliknya sendiri (`mk` = uid-nya); koordinator semua link & jadwal.
- `mk_akun` tetap seperti sebelumnya (dikelola panel admin).
- Login **Email/Password** dan **Anonymous** di Firebase Authentication sudah aktif (dipakai Portal PIC).

## Apps Script berkas (sekali pasang)

1. script.google.com → **Proyek baru** (proyek TERPISAH dari Apps Script Daftar Hadir & Riksa Uji, tetapi dibuat dengan **akun Google yang sama dengan Apps Script Daftar Hadir**, agar berkas masuk Drive yang sama) → tempel isi `marketing/apps-script/Code.gs`.
2. Jalankan fungsi **`setup`** sekali (izinkan akses Drive & layanan luar). Folder **"Data Marketing"** dibuat sejajar folder Daftar Hadir; letaknya tertulis di Log eksekusi.
3. **Deploy → New deployment → Web app**: Execute as **Me**, Who has access **Anyone** → salin URL Web App.
4. Masuk aplikasi marketing dengan akun **Koordinator** → **Pengaturan** → tempel URL → Simpan.

Apps Script tidak memakai kode akses bersama: setiap unggahan diperiksa ke Firebase (kode link + batas H-1 untuk client; akun aktif untuk marketing/koordinator lewat idToken). Melihat berkas hanya untuk marketing pemilik link dan koordinator. Format pakta integritas & surat pernyataan dibagikan "siapa pun dengan link" agar client bisa mengunduh.
