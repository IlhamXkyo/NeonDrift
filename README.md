# NeonDrift 🏎️💨

Game balapan jalan raya retro 3D arcade bergaya synthwave / cyberpunk yang dibangun dengan HTML5 Canvas murni, fisika drift counter-steering, audio synthesizer prosedural Web Audio API, dan telemetri HUD lengkap tanpa dependensi eksternal.

Pemain mengendalikan mobil sport di jalan raya tengah malam dengan kurva berliku, menghindari lalu lintas padat, mengumpulkan skor kombo drift, dan memicu nitro untuk kecepatan tertinggi.

---

## Fitur Visual & Mekanika Gameplay

### 1. Mesin Proyeksi Pseudo-3D Jalan Raya
- **Perspektif Garis Horizon**: Proyeksi matematis segmen jalan dengan kurva dinamis (*road curving math*) dan elevasi bukit yang bergerak mulus.
- **Siklus Lalu Lintas AI**: Kendaraan sipil bergerak dengan kecepatan dinamis di jalur multi-lajur yang harus dihindari dengan refleks cepat.
- **Efek Partikel Aspal & Asap Ban**: Partikel ban tergelincir (*tire smoke particles*) dan kilau lampu jalan neon yang dirender secara real-time pada 60 FPS.

### 2. Fisika Drift & Multiplier Kombo
- **Counter-Steering Physics**: Sistem mendeteksi sudut belok berlebih saat rem tangan diaktifkan untuk memulai status drifting.
- **Drift Meter HUD**: Pengukur akumulasi kombo drift dengan pengganda skor bertingkat (x1.5 hingga x5.0).
- **Sistem Nitro Booster**: Pengisian tangki nitro berdasarkan durasi drift sukses. Tekan tombol nitro untuk lonjakan akselerasi dan efek visual *speed blur*.

### 3. Telemetri HUD (Heads-Up Display)
- **Indikator Kecepatan & Gigi (Gear Shift)**: Menampilkan KM/H digital dan posisi gigi transmisi otomatis.
- **Odometer Jarak**: Menghitung jarak tempuh bertahan hidup dalam meter.
- **Papan Skor Akumulasi**: Skor dinamis yang menggabungkan jarak, nyaris celaka (*near miss bonus*), dan kombo drift.
- **Panel Peringatan Bahaya (Alert Box)**: Notifikasi kedipan visual saat lalu lintas padat atau kecepatan mendekati batas kritis.

### 4. Audio Prosedural (Web Audio API)
- **Engine Acceleration Synth**: Osilator gelombang gergaji (*sawtooth*) yang memodulasi frekuensi nada mengikuti RPM mesin mobil.
- **Tire Screech White Noise**: Modulasi filter biquad untuk mensimulasikan decitan ban saat kehilangan traksi.
- **Synthwave Arpeggio**: Musik latar retro berulang yang disintesis langsung di peramban tanpa mengunduh berkas audio MP3 atau WAV.

---

## Kontrol Permainan

### Kontrol Keyboard (Desktop)

| Tombol | Fungsi |
|---|---|
| Arrow Up / W | Akselerasi (Gas) |
| Arrow Down / S | Rem / Mundur |
| Arrow Left / A | Belok Kiri (Counter-Steer) |
| Arrow Right / D | Belok Kanan (Counter-Steer) |
| Spacebar | Rem Tangan (Handbrake / Inisiasi Drift) |
| Shift | Aktivasi Nitro Booster |
| R | Muat Ulang Permainan (*Restart*) |

### Kontrol Sentuh (Smartphone / Tablet)
- Dilengkapi tombol overlay transparan pada layar sentuh untuk kemudi kiri/kanan, pedal akselerator, rem tangan, dan nitro.

---

## Struktur Direktori Proyek

`
NeonDrift/
├── css/
│   └── style.css          # Tata letak canvas, font arcade, dan styling HUD
├── js/
│   ├── car.js             # Fisika kendaraan, batas kecepatan, dan rotasi ban
│   ├── game.js            # Engine loop utama, penanganan input, dan state game
│   ├── soundFX.js         # Sintesis audio prosedural Web Audio API
│   └── world.js           # Mesin proyeksi jalan pseudo-3D dan generator traffic
├── index.html             # Kanvas HTML5 dan struktur elemen DOM HUD
├── LICENSE                # Lisensi MIT
└── README.md              # Dokumentasi teknis proyek
`

---

## Panduan Menjalankan

Proyek ini murni client-side tanpa proses kompilasi (*zero build step*).

### 1. Klon Repositori
`ash
git clone https://github.com/IlhamXkyo/NeonDrift.git
cd NeonDrift
`

### 2. Buka di Peramban
Kamu bisa langsung membuka berkas index.html dengan klik dua kali, atau menggunakan server lokal ringan:

`ash
# Menggunakan Python
python -m http.server 8000

# Menggunakan Node.js
npx serve .
`

Akses http://localhost:8000 di peramban modern (Chrome, Edge, Firefox, Safari).

---

## Lisensi

Didistribusikan di bawah lisensi open source MIT. Lihat berkas LICENSE untuk informasi lebih lengkap.