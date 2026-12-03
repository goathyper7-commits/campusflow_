# CampusFlow

Aplikasi web pengingat tugas, aktivitas, dan jadwal kuliah mahasiswa dengan notifikasi otomatis melalui bot Telegram.

## Fitur Utama

- **Autentikasi & Akun Demo**: Daftar, login, dan satu klik akun demo (`rina@campusflow.id` / `campusflow123`).
- **Beranda (Dashboard)**: Sapaan waktu WIB, lencana streak harian, status bot Telegram, 4 kartu ringkasan, bar progres 3 warna, daftar tugas terdekat dengan centang cepat, serta timeline jadwal hari ini.
- **Tugas**: CRUD lengkap, filter status dan mata kuliah, serta fitur **Tempel pengumuman** (mengurai teks pengumuman menjadi tugas otomatis menggunakan Claude API jika `ANTHROPIC_API_KEY` diisi atau parser cerdas bahasa Indonesia).
- **Aktivitas**: Manajemen kegiatan non-kuliah lengkap dengan tanggal, jam WIB, dan lokasi.
- **Jadwal & Mata Kuliah**: Grid jadwal mingguan Senin–Sabtu dengan satu warna konsisten per mata kuliah, serta fitur **Import CSV**.
- **Bot Telegram & Pengingat Otomatis**:
  - Hubungkan akun lewat kode `/start KODE` dari halaman **Atur**.
  - Perintah bot: `/hariini`, `/tugas`, serta tambah tugas langsung lewat chat (`tugas basis data laporan besok 23.59`).
  - Tombol inline `[ Selesai ]` dan `[ Ingatkan 1 jam lagi ]` pada notifikasi tugas.
  - Endpoint `/api/cron/reminders` memeriksa pengingat tugas (H-1 hari, H-3 jam, H-1 jam, pengulangan tiap 2 jam), kuliah (30 menit sebelum), aktivitas (1 jam & 15 menit sebelum), dan ringkasan harian pukul 06.30 WIB.
- **Ekspor Kalender**: Unduh agenda ke format `.ics` (Google Calendar / Apple Calendar).

## Menjalankan Secara Lokal

1. Salin `.env.example` menjadi `.env` (sudah tersedia untuk mode lokal SQLite).
2. Pasang dependensi dan siapkan database:
   ```bash
   npm install
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```
3. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
4. Buka `http://localhost:3000`.

## Setup Bot Telegram & Produksi (Vercel + Supabase)

1. Buat bot di `@BotFather` lalu isi `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_BOT_USERNAME` di `.env`.
2. Daftarkan webhook Telegram:
   ```
   https://api.telegram.org/bot<TOKEN>/setWebhook?url=<APP_URL>/api/telegram&secret_token=<TELEGRAM_WEBHOOK_SECRET>
   ```
3. Untuk produksi PostgreSQL (Supabase), ubah `provider = "postgresql"` pada `prisma/schema.prisma` dan arahkan `DATABASE_URL` ke connection string Supabase.
4. `vercel.json` sudah menyiapkan jadwal cron per menit ke `/api/cron/reminders` (amankan dengan `CRON_SECRET`).
