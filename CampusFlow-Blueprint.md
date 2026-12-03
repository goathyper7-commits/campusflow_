# CampusFlow — Blueprint Proyek

Web pengingat tugas, aktivitas, dan jadwal kuliah dengan notifikasi otomatis lewat bot Telegram.

---

## 1. Ringkasan

| Item | Isi |
|---|---|
| Nama | CampusFlow |
| Tujuan | Membantu mahasiswa tidak melewatkan tugas, kuliah, dan kegiatan |
| Pengguna awal | Satu mahasiswa (pemilik), bisa dikembangkan ke banyak pengguna |
| Platform | Web responsif (nyaman di HP) |
| Notifikasi | Bot Telegram, dikirim otomatis oleh server |
| Prinsip | Input sesedikit mungkin, pengingat sepenuhnya otomatis |

## 2. Fitur

### MVP (versi 1)
- Daftar dan login
- CRUD mata kuliah (dengan warna sendiri)
- CRUD tugas: judul, mata kuliah, deadline, status
- CRUD aktivitas: judul, tanggal, jam
- Jadwal kuliah mingguan
- Hubungkan akun ke Telegram
- Pengingat otomatis lewat bot

### Versi 2 (kurangi input manual)
- Import jadwal dari Excel/CSV
- Tempel teks pengumuman, AI mengurai jadi tugas (API Claude)
- Tambah tugas lewat chat Telegram
- Tombol "Selesai" langsung di pesan Telegram
- Ringkasan harian pukul 06.30

### Versi 3 (opsional)
- Sinkron Google Calendar / iCal
- Sinkron Google Classroom atau Moodle (hanya lewat API resmi)
- Progres mingguan, streak, tema warna, mode gelap

## 3. Teknologi

| Lapisan | Pilihan |
|---|---|
| Frontend + API | Next.js (TypeScript) |
| Gaya | Tailwind CSS |
| Database + login | Supabase (PostgreSQL) |
| ORM | Prisma |
| Bot | Telegram Bot API (webhook) |
| Penjadwal | Vercel Cron / GitHub Actions / cron-job.org |
| Hosting | Vercel + Supabase |
| AI (opsional) | API Claude untuk parsing teks tugas |

Alternatif sederhana: Laravel + MySQL.

## 4. Rancangan UI

### 4.1 Gaya
- Ceria, tidak kaku: sudut bulat besar (16–20px), bentuk pil untuk label
- Latar berwarna lembut, kartu putih di atasnya
- Ikon dalam kotak berwarna
- Satu warna konsisten per mata kuliah (di tugas, jadwal, dan pesan bot)
- Responsif dengan navigasi bawah ala aplikasi HP
- Mode gelap otomatis (gunakan variabel warna tema, bukan hex tetap)

### 4.2 Palet warna

| Peran | Warna | Contoh hex |
|---|---|---|
| Utama / header | Biru | `#378ADD` |
| Latar halaman | Ungu muda | `#EEEDFE` |
| Urgent (deadline < 24 jam) | Merah | `#E24B4A` |
| Mendekat | Kuning/amber | `#EF9F27` |
| Aman / selesai | Hijau | `#639922` |
| Aktivitas non-kuliah | Oranye | `#D85A30` |

Warna mata kuliah (pilihan pengguna): biru, magenta, hijau, ungu, aqua, oranye, pink.

### 4.3 Wireframe dashboard

```
+--------------------------------------------------------------+
| Semangat pagi, Rina!             [7 hari beruntun] [Bot aktif]|
| Rabu, 2 Desember · 3 kuliah dan 2 deadline menunggu          |
+--------------------------------------------------------------+
| [5 Tugas aktif] [3 Kuliah hari ini] [2 Deadline 24j] [1 Akt.]|
+--------------------------------------------------------------+
| Progres minggu ini  [#######====..]            8 dari 13     |
+------------------------------+-------------------------------+
| Tugas terdekat    [+ Tambah] | Jadwal hari ini               |
| (o) Laporan praktikum  Besok | 08.00  Basis Data  Lab 2      |
| (o) Quiz bab 4         Kamis | 10.00  Statistika  B204       |
| (o) Makalah kelompok  Senin  | 13.00  Pancasila   A101       |
|                              | 16.00  Rapat himpunan         |
+------------------------------+-------------------------------+
| [Beranda]   [Tugas]   [Jadwal]   [Atur]                      |
+--------------------------------------------------------------+
```

### 4.4 Komponen utama
- Kartu ringkasan (ikon berwarna + angka + label)
- Bar progres tiga warna (selesai, berjalan, tertunda)
- Kartu tugas: lingkaran centang, judul, mata kuliah, lencana deadline berwarna
- Blok jadwal berbentuk garis waktu, kuliah yang sedang berjalan dibuat solid
- Lencana streak dan status Telegram
- Navigasi bawah: Beranda, Tugas, Jadwal, Atur

### 4.5 Halaman

| Halaman | Isi |
|---|---|
| Login / Daftar | Form sederhana |
| Beranda | Dashboard seperti wireframe di atas |
| Tugas | Daftar + filter (mata kuliah, status), tambah/ubah/hapus |
| Aktivitas | Daftar kegiatan, tanggal dan jam |
| Jadwal | Grid mingguan Senin–Sabtu, blok berwarna per mata kuliah |
| Pengaturan | Hubungkan Telegram, waktu pengingat, tema warna, import jadwal |

### 4.6 Aturan teks UI
Bahasa Indonesia, kalimat singkat, kata kerja di depan pada tombol ("Tambah tugas", "Hubungkan Telegram"), tanpa tanda seru berlebihan pada pesan sistem.

## 5. Database

```
users          id, email, name, telegram_chat_id, timezone ('Asia/Jakarta'), created_at
courses        id, user_id, name, color, lecturer
schedules      id, course_id, day_of_week, start_time, end_time, room
tasks          id, user_id, course_id, title, deadline_at, status, created_at
activities     id, user_id, title, start_at, end_at, location
reminder_rules id, user_id, type, offset_minutes
notifications  id, user_id, ref_type, ref_id, rule_id, sent_at   -- cegah kirim dobel
telegram_links id, user_id, code, expires_at, used_at           -- kode /start
```

Simpan semua waktu dalam UTC, tampilkan dalam WIB.

## 6. Bot Telegram

### Setup
1. Chat ke `@BotFather`, kirim `/newbot`, simpan token ke `.env` (`TELEGRAM_BOT_TOKEN`).
2. Pasang webhook: `https://api.telegram.org/bot<TOKEN>/setWebhook?url=<URL>/api/telegram`.

### Menghubungkan akun
1. Web menampilkan kode unik di halaman Pengaturan.
2. Pengguna mengirim `/start KODE` ke bot.
3. Server menyimpan `chat_id` ke akun yang cocok.

### Perintah bot
| Perintah | Fungsi |
|---|---|
| `/start KODE` | Hubungkan akun |
| `/hariini` | Jadwal dan tugas hari ini |
| `/tugas` | Daftar tugas aktif |
| `tugas basis data laporan besok 23.59` | Tambah tugas lewat teks (versi 2) |

### Contoh pesan
```
[MERAH] Pengingat tugas
Laporan praktikum (Basis Data)
Jatuh tempo besok pukul 23.59
[ Selesai ]  [ Ingatkan 1 jam lagi ]
```

## 7. Pengingat otomatis

Cron memanggil endpoint `/api/cron/reminders` tiap 1 menit:

1. Ambil item yang waktu pengingatnya sudah tiba dan belum ada di `notifications`.
2. Kirim lewat `sendMessage` Telegram.
3. Catat di `notifications`.
4. Untuk tugas yang belum selesai, ulangi tiap 2 jam setelah H-1, berhenti saat ditandai selesai.

| Jenis | Waktu pengingat default |
|---|---|
| Tugas | H-1 hari, H-3 jam, H-1 jam |
| Kuliah | 30 menit sebelum mulai |
| Aktivitas | 1 jam dan 15 menit sebelum mulai |
| Ringkasan harian | 06.30 |

Amankan endpoint cron dengan secret di header (`CRON_SECRET`).

## 8. Struktur proyek (Next.js)

```
campusflow/
├─ app/
│  ├─ (auth)/login, register
│  ├─ dashboard/
│  ├─ tasks/
│  ├─ activities/
│  ├─ schedule/
│  ├─ settings/
│  └─ api/
│     ├─ telegram/        # webhook bot
│     ├─ cron/reminders/  # dipanggil penjadwal
│     ├─ tasks/ activities/ courses/ schedules/
│     └─ import/          # CSV / parsing teks
├─ components/            # SummaryCard, TaskCard, ScheduleBlock, ProgressBar
├─ lib/                   # telegram.ts, reminders.ts, time.ts, db.ts
├─ prisma/schema.prisma
├─ .env.local
└─ vercel.json            # jadwal cron
```

## 9. Variabel lingkungan

```
DATABASE_URL=
TELEGRAM_BOT_TOKEN=
TELEGRAM_WEBHOOK_SECRET=
CRON_SECRET=
APP_URL=
ANTHROPIC_API_KEY=      # opsional, untuk parsing teks tugas
TZ=Asia/Jakarta
```

Jangan commit `.env` ke Git.

## 10. Keamanan dan batasan

- Token bot dan API key hanya di server, tidak di kode frontend.
- Verifikasi setiap permintaan webhook Telegram dengan secret token.
- Setiap data dibatasi per `user_id`.
- Bot hanya bisa mengirim pesan setelah pengguna menekan `/start`.
- Penjadwal berjalan per menit, jadi pesan bisa terlambat sampai 1 menit.
- Hosting gratis yang "tidur" bisa melewatkan pengingat; pakai penjadwal eksternal.
- Jangan scraping SIAKAD dengan login otomatis (melanggar aturan, rapuh, berisiko pada password). Gunakan API resmi atau import file.

## 11. Rencana pengerjaan

| Tahap | Pekerjaan | Hasil |
|---|---|---|
| 1 | Buat bot di BotFather, siapkan proyek Next.js + Supabase + Prisma | Kerangka siap |
| 2 | Skema database dan login | Akun bisa masuk |
| 3 | CRUD mata kuliah, tugas, aktivitas, jadwal | Data bisa dikelola |
| 4 | Dashboard sesuai desain CampusFlow | Tampilan utama jadi |
| 5 | Hubungkan Telegram (kode `/start`) | Akun terhubung ke bot |
| 6 | Cron pengingat + catatan `notifications` | Notifikasi otomatis |
| 7 | Uji zona waktu, kirim dobel, bot diblokir | Stabil |
| 8 | Deploy (Vercel + Supabase), pasang webhook produksi | Online |
| 9 | Fitur versi 2: import jadwal, tambah via Telegram, parsing teks AI | Input minim |
| 10 | Polesan: progres, streak, tema warna, mode gelap | Menarik |

## 12. Kriteria selesai (MVP)

- Pengguna bisa login dan mengelola mata kuliah, tugas, aktivitas, jadwal.
- Akun bisa terhubung ke bot Telegram.
- Pengingat tugas dan kuliah terkirim otomatis tanpa membuka web.
- Tidak ada pesan dobel.
- Waktu tampil benar dalam WIB.
- Tampilan nyaman di HP dan desktop.
