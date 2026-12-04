# DESIGN.md — Senggol Pesta! (Tema: Pesta Kue Tart)

## 1. Visual Direction & Vibe
- **Konsep:** *Tactile Bakery Party* — cerah, empuk, ceria, dan ramah keluarga (terinspirasi dari *Overcooked*, *Fall Guys*, dan *Mario Party*).
- **Aturan Utama:** Hapus seluruh nuansa *dark mode* / *slate* gelap (`#0f172a`). Ganti dengan palet warna kue, krim kocok, dan permen pastel yang kontras agar mudah dilihat dari jarak jauh di layar TV/laptop.
- **Tipografi:** Gunakan Google Font **`Fredoka`** (weight `600` dan `700`) untuk seluruh judul, angka timer, nama pemain, dan tombol agar huruf terlihat membulat, tebal, dan *playful*.

## 2. Color Palette
- **Background Ruangan (Taplak Meja Pesta):** Krem hangat `#FFF5F7` dengan pola polkadot atau garis taplak pastel lembut `#FDE2E4`.
- **Arena Kue Tart (Permukaan Meja):** Vanila lembut `#FFF9EC` dengan tekstur taburan meses (*sprinkles*) acak berwarna `#FF006E`, `#3A86FF`, `#FFBE0B`, dan `#06D6A0`.
- **Pinggiran Kue (Zona Bahaya / Frosting):** Krim stroberi tebal `#FF4D6D` dengan hiasan renda krim putih `#FFFFFF` di sekeliling tepi lingkaran arena.
- **Aksen UI & Tombol:**
  - Primer (Aksi / Gabung / Mulai): Berry Pink `#FF4D6D` ke Oranye Persik `#FF8FA3` dengan *bottom-border* tebal `#C9184A`.
  - Sekunder (Kode Room / Highlight): Biru Permen `#3A86FF` atau Kuning Madu `#FFBE0B`.
  - Teks Utama: Cokelat Tua `#3D2314` (lebih hangat dan kontras di atas latar terang dibanding hitam pekat).

## 3. UI Components (`index.html` & `play.html`)
- **Tactile Chunky Buttons:** Semua tombol wajib bergaya 3D arcade menggunakan border bawah tebal (`border-bottom: 5px solid`) dan efek tertekan (`transform: translateY(3px)`) saat disentuh/diklik.
- **Layar Lobi (`index.html`):**
  - Kartu lobi menggunakan latar putih krim `#FFFFFF` dengan border pastel tebal dan bayangan lembut (`box-shadow: 0 12px 30px rgba(201, 24, 74, 0.12)`).
  - Tambahkan tombol **"Tambah Bot AI"** di lobi agar pemain bisa menambah lawan bot jika jumlah pemain di rumah kurang dari 4 orang.
- **Layar Controller HP (`play.html`):**
  - Ubah latar belakang dari gelap ke tema *Strawberry Cream* (`#FFF0F3`) dengan teks cokelat tua `#3D2314`.
  - Tampilkan warna avatar pemain secara dominan di *header* HP agar pemain tidak tertukar karakter di layar utama.
  - Tombol **SENGGOOOL!** dibuat bulat besar seperti permen tombol merah-oranye dengan efek kilap (*glossy highlight*).

## 4. Canvas 2D Game Juice (`host.js`)
- **2.5D Drop Shadows:** Setiap karakter, bumper, dan kue tart wajib memiliki bayangan jatuh lembut di bawahnya (`rgba(61, 35, 20, 0.18)`) agar objek terlihat bervolume dan melayang di atas kue.
- **Rintangan & Item Bertema Kue:**
  - **Bumper Tengah:** Gambar sebagai **Lilin Ulang Tahun Belang** dengan animasi api kecil yang bergoyang di tengahnya (bukan lingkaran oranye polos).
  - **Item Power-up:** Gambar sebagai **Permen Lollipop Pelangi** untuk mode `GIANT` (Raksasa) dan **Ceri Berkilau / Cabai Manis** untuk mode `SPEED` (Ngebut).
- **Animasi Jatuh & Tabrakan:**
  - **Falling Spin:** Saat pemain melewati pinggiran krim stroberi, jangan langsung menghilang—putar dan kecilkan skala karakter (`scale` 1.0 ke 0.0) selama `0.4 detik` seolah jatuh dari meja kue sebelum berubah menjadi **Hantu Kipas**.
  - **Screen Shake:** Beri getaran kamera halus (`intensity: 8px`, durasi `150ms`) setiap kali terjadi tabrakan keras antar pemain.
  - **Comic Pop-ups:** Munculkan teks melayang singkat di titik tabrakan seperti `"DUAR!"`, `"MINGGIR!"`, `"MANIS!"`, atau `"AWAS JATUH!"`.