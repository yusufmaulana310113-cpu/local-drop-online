# LocalDrop Online

Satu website: buka di dua perangkat yang satu Wi-Fi/hotspot, perangkat saling muncul otomatis,
lalu kirim file langsung (WebRTC peer-to-peer). Server hanya mempertemukan perangkat.

## Coba di rumah (tanpa hosting)

```bash
npm install
npm start
```

Buka alamat yang tampil (mis. `http://192.168.1.5:3000`) di laptop DAN di HP.

## Pasang online (satu alamat untuk semua)

1. Unggah folder ini ke repo GitHub.
2. Di Render / Railway / Fly.io buat "Web Service" dari repo itu.
   - Build: `npm install`
   - Start: `npm start`
3. Buka alamat https yang diberikan di kedua perangkat.
   Perangkat dengan IP publik yang sama (Wi-Fi yang sama) otomatis saling melihat.
