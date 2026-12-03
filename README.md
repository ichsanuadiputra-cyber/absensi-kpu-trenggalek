# SIAP KPU Trenggalek — Aplikasi Absensi & HRMS

Aplikasi web **mobile-first** berbasis **Next.js (App Router)**, **Tailwind CSS**, **Lucide React**, dan **@supabase/supabase-js** untuk kebutuhan presensi dan manajemen SDM pegawai **KPU Kabupaten Trenggalek**.

## Fitur Utama
- **Desain Mobile-First untuk Browser Android**: Kontainer proporsional (`max-w-md`), navigasi bawah (*bottom tab bar*) ramah jempol, tombol aksi besar, dan dukungan *safe area*.
- **Tema Warna Resmi KPU**: Merah Marun (`#8B1A1A`), Putih bersih, dan Abu-abu gelap (`#1F2937` / `#111827`).
- **Absensi GPS & Geofencing**: Menghitung jarak koordinat perangkat terhadap titik Kantor KPU Kab. Trenggalek (`Jl. Brigjen Soetran No. 17`), mendukung mode **WFO Kantor** dan **Dinas Luar**, serta fitur simulasi lokasi kantor untuk uji coba.
- **Riwayat Kehadiran**: Filter status presensi (`Hadir`, `Terlambat`, `Dinas Luar`, `Cuti`, `Izin`) beserta ringkasan kedisiplinan.
- **Pengajuan Cuti, Izin & Dinas Luar**: Formulir pengajuan dan pelacakan status persetujuan.
- **Direktori Pegawai**: Pencarian pegawai (Komisioner, PNS, PPPK, PPNPN) lengkap dengan kontak telepon & email kedinasan.
- **Integrasi Supabase + Mode Demo Otomatis**: Siap dihubungkan dengan database & autentikasi Supabase (`supabase/schema.sql`), namun tetap dapat langsung dicoba menggunakan Mode Demo lokal bila `.env.local` belum diisi.

## Cara Menjalankan Proyek

1. Pastikan **Node.js** (disarankan v20 atau v22 LTS) sudah terpasang.
2. Instal dependensi:
   ```bash
   npm install
   ```
3. (Opsional untuk mode Live) Salin `.env.local.example` menjadi `.env.local`, lalu isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan jalankan skrip SQL di `supabase/schema.sql` pada SQL Editor Supabase.
4. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
5. Buka `http://localhost:3000` di browser (atau gunakan IP jaringan lokal yang sama untuk mencoba langsung di Chrome Android).
