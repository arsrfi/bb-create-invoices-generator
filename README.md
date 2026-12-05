# Generator Kuitansi Bigbird (PDF & Word)

Aplikasi web berbasis **React + Vite + Tailwind CSS** untuk mengedit data **Kuitansi Bigbird** secara *real-time* (Live Preview A4) dan mengunduhnya menjadi **PDF (`.pdf`)** maupun **Microsoft Word (`.docx`)** dengan tampilan 100% sesuai dokumen asli.

## Fitur Utama
- **Sinkronisasi Otomatis**: Mengisi *Total Amount* dan *Receipt Number* satu kali langsung memperbarui bagian ringkasan atas dan kotak isi utama sekaligus.
- **Auto-Format Rupiah & Kalender Indonesia**: Ketik angka nominal langsung diformat titik ribuan (`IDR 9.724.000`), serta pilih tanggal/jam otomatis menghasilkan nama hari Bahasa Indonesia (`Sabtu, 06:00`).
- **Unduh 2 Format Sekaligus**:
  - **PDF (`.pdf`)** — Teks vektor tajam ukuran A4 siap cetak/kirim.
  - **Word (`.docx`)** — Mempertahankan tata letak asli dokumen Word sehingga tetap bisa diedit ulang di Microsoft Word.
- **Riwayat Browser**: Simpan data kuitansi ke *LocalStorage* browser agar mudah dibuka kembali kapan saja.

## Menjalankan di Komputer Lokal
```bash
npm install
npm run dev
```

## Cara Upload / Deploy ke Vercel (Gratis)
Karena seluruh proses pembuatan PDF & Word berjalan 100% di sisi browser (*client-side*), proyek ini langsung siap di-deploy ke **Vercel** tanpa database atau konfigurasi tambahan:

### Cara 1: Lewat GitHub (Paling Mudah)
1. Upload / push folder proyek ini ke repository GitHub Anda.
2. Buka https://vercel.com -> klik **Add New... -> Project**.
3. Pilih repository tersebut lalu klik **Deploy** (pengaturan Vite otomatis terdeteksi melalui `vercel.json`).

### Cara 2: Langsung dari Terminal (Tanpa GitHub)
Jalankan perintah berikut di folder proyek ini:
```bash
npx vercel
```
Ikuti petunjuk login di layar, dan link web Anda langsung aktif!

