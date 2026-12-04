# Senggol Pesta! — Raja Meja Makan (Pesta Kue Tart)

Local multiplayer party game bertema **Pesta Kue Tart** dengan arsitektur **Host-Authoritative Relay**: layar utama (laptop/TV) menjalankan simulasi fisika, AI bot, rendering Canvas 2D, dan synthesizer audio, sementara HP pemain berfungsi sebagai *wireless controller* via jaringan lokal (Wi-Fi).

## Fitur Utama
- **Mobile Controller (`play.html` & `controller.js`):** Kontrol analog *floating joystick* di kiri, tombol **SENGGOL / TIUP ANGIN** dan **ITEM** di kanan, plus dukungan *multi-touch*.
- **Kustomisasi Avatar Kue:** 8 karakter manisan/kue (*Donat, Cupcake, Puding, Kue Cubit, Bolu, Biskuit, Stroberi, Es Krim*) yang bisa dipilih saat bergabung atau diganti cepat lewat badge avatar di header HP saat di lobi.
- **Mekanik Arena & Hantu Kipas:** Dorong lawan keluar dari pinggiran krim stroberi, hindari lilin bumper di tengah kue, dan bantu/ganggu arena sebagai **Hantu Kipas** setelah terjatuh.
- **Item Power-Up:**
  - **Lollipop (`GIANT`):** Memperbesar ukuran karakter dan menambah daya senggol.
  - **Ceri (`SPEED`):** Meningkatkan akselerasi gerak.
  - **Bom (`BOMB`):** Disimpan di slot item hingga dipicu tombol **ITEM**, lalu menempel ke musuh aktif terdekat dengan hitung mundur 2 detik sebelum meledak dan mendorong target menjauhi pusat meja.
- **BGM & SFX Web Audio Synth:** Musik latar ceria tanpa file `.mp3` eksternal, lengkap dengan tombol mute, mode *hurry-up* pada 10 detik terakhir, dan *fanfare* kemenangan di podium.

## Tech Stack
- **Backend & Real-Time:** Node.js, Express, Socket.io
- **Frontend Host:** HTML5 Canvas 2D, Vanilla JavaScript, Web Audio API
- **Frontend Controller:** HTML5, Tailwind CSS, Google Fonts (`Fredoka`)

## Cara Menjalankan Lokal
1. Install dependensi:
   ```bash
   npm install