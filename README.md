# NeonDrift

Game balapan arcade 3D di jalan tol tengah malam berbasis Three.js r128 (WebGL) dan Web Audio API tanpa build step.

Live demo: https://ilhamxkyo.github.io/NeonDrift/

```text
$ npm test
TAP version 13
ok 1 - calculateGear maps speed thresholds accurately
ok 2 - calculateDriftMultiplier grows linearly and caps at 5.0
...
```

## Quickstart

```bash
git clone https://github.com/IlhamXkyo/NeonDrift.git
cd NeonDrift
python -m http.server 8000
```

Buka `http://localhost:8000` di browser modern (Chrome, Edge, Firefox, atau Safari). Untuk verifikasi kode dan unit test (membutuhkan Node.js 20+):

```bash
npm run check
npm test
```

## Fitur Aktual

- **Grafik 3D WebGL (Three.js r128)**: Jalan tol lurus 4 lajur dengan lampu jalan, pembatas samping, siluet gedung kota, lampu depan mobil (`SpotLight`), efek partikel asap ban ter-pool, serta resource geometri/material lalu lintas yang digunakan ulang.
- **4 Pilihan Mobil**: AE-86 (Panda White), R-34 (Midnight Blue), FD-7 (Crimson Red), dan S-15 (Gunmetal Grey).
- **Mekanika Drift & Nitro**: Mobil melaju otomatis; pemain mengendalikan kemudi, rem tangan drift (multiplier `x1.0` hingga `x5.0`), dan NOS boost.
- **Traffic Spawner Anti-Tembok**: Pemilihan lajur menjaga minimal satu lajur tetap kosong pada pita Z yang sama agar lalu lintas tidak menumpuk membentuk tembok tak terhindarkan.
- **Audio Prosedural (Web Audio API)**: Synth mesin dua osilator, white-noise decitan ban, efek tabrakan/near-miss, serta radio lo-fi (`FM 88.4`) dengan progresi akor `Am7 - Fmaj7 - Cmaj7 - G7` yang dijadwalkan memakai clock `AudioContext`.
- **HUD & Penyimpanan Lokal**: Skor, jarak (`km`), kecepatan (`KM/H`), gigi otomatis (`1` sampai `5`), bar NOS, kontrol sentuh mobile, dan rekor terbaik di `localStorage` dengan guard `try/catch`.

## Kontrol

| Input | Fungsi |
|---|---|
| `A` / `D` atau `ArrowLeft` / `ArrowRight` | Kemudi kiri / kanan |
| `Space` / `S` / `ArrowDown` | Rem tangan (drift saat kecepatan > 50 km/h) |
| `W` / `ArrowUp` / `Shift` | Nitro Boost (NOS) |
| `M` | Mute / unmute radio dan audio |
| `Enter` / `Space` | Mulai dari menu / restart setelah crash |

Pada layar mobile (`<= 768px`), tombol sentuh arah, `DRIFT`, dan `NOS` tampil otomatis.

## Struktur Proyek

```text
NeonDrift/
├── css/
│   └── style.css        # Styling HUD, layar menu/game over, tabular-nums, reduced-motion
├── js/
│   ├── logic.js         # Fungsi murni (gear, multiplier, skor, seleksi lajur, hitbox)
│   ├── car.js           # Model mobil 3D dan fisika gerak/drift
│   ├── world.js         # Lingkungan tol 3D, pooling asap, dan manajemen lalu lintas
│   ├── soundFX.js       # Sintesis audio Web Audio API dan radio lo-fi
│   └── game.js          # Loop utama, input keyboard/sentuh, kamera, dan state HUD
├── tests/
│   └── logic.test.js    # Unit test Node.js untuk modul js/logic.js
├── index.html           # Struktur DOM, HUD, dan pemuatan Three.js r128
├── package.json         # Skrip check, test, dan start (nol dependensi runtime)
└── LICENSE              # Lisensi MIT
```

## Batasan yang Diketahui

- Memerlukan koneksi internet saat dibuka karena Three.js r128 dan font Google (`Barlow Condensed`, `JetBrains Mono`) dimuat dari CDN.
- Lintasan berupa jalan tol lurus dan datar (belum ada tikungan geometris atau elevasi).
- Tabrakan langsung mengakhiri sesi tanpa simulasi pantulan atau kerusakan parsial.
- Belum ada pengujian end-to-end browser/WebGL otomatis; unit test saat ini mencakup logika murni di `js/logic.js`.

## Lisensi

MIT. Lihat [LICENSE](LICENSE).
