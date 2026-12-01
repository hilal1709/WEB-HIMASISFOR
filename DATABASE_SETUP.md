# Web Sisfor - Next.js dengan PostgreSQL

## Setup Database PostgreSQL

### 1. Konfigurasi Database
Edit file `.env` dan sesuaikan dengan konfigurasi PostgreSQL Anda:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/database_name?schema=public"
```

Contoh:
```env
DATABASE_URL="postgresql://postgres:password123@localhost:5432/sisfor_db?schema=public"
```

### 2. Generate Prisma Client
Setelah mengkonfigurasi `.env`, jalankan:

```bash
npx prisma generate
```

### 3. Migrasi Database
Untuk membuat tabel atau menerapkan migrasi yang tersedia, pastikan `DATABASE_URL` menunjuk ke database yang benar, lalu jalankan:

```bash
npx prisma migrate deploy
```

Migrasi `20260205070940_add_page_model` diperbaiki karena tabel `Page` sudah dibuat oleh migrasi sebelumnya. Migrasi itu mempertahankan data yang ada dan mewajibkan `Page.sections` tidak kosong (`NULL`). Jika migrasi tersebut belum pernah diterapkan dan masih ada nilai `NULL`, periksa dan perbaiki data terlebih dahulu sebelum menjalankan ulang migrasi.

Jika migrasi tersebut sudah tercatat gagal karena nilai `NULL`, setelah data diperbaiki tandai migrasi yang gagal sebagai dibatalkan dengan `npx prisma migrate resolve --rolled-back 20260205070940_add_page_model`, lalu jalankan `npx prisma migrate deploy` lagi.

Database yang sudah mencatat migrasi tersebut tidak menjalankannya ulang saat `migrate deploy`. Karena isi migrasi lama berubah, `migrate dev` dapat mendeteksi checksum berbeda dan meminta reset. Jangan reset database yang berisi data; gunakan database pengembangan terpisah yang kosong jika perlu membangun ulang riwayat migrasi.

Migrasi `20261201110000_add_gallery_table` membuat tabel `Gallery` jika belum ada dan membiarkan tabel yang sudah ada tetap utuh.

### 4. Prisma Studio (GUI Database)
Untuk melihat dan mengelola data dengan GUI:

```bash
npx prisma studio
```

## API Endpoints

Setelah setup selesai, Anda dapat mengakses:

- **Test Koneksi Database**: `GET http://localhost:3000/api/test-db`
- **Alumni API**: 
  - `GET http://localhost:3000/api/alumni` - Get all alumni
  - `POST http://localhost:3000/api/alumni` - Create alumni baru
- **Achievements API**: 
  - `GET http://localhost:3000/api/achievements` - Get all achievements
  - `POST http://localhost:3000/api/achievements` - Create achievement baru

## Database Schema

Schema yang sudah dibuat di `prisma/schema.prisma`:

- **User** - Data pengguna
- **Alumni** - Data alumni (nama, nim, tahun lulus, pekerjaan, foto)
- **Achievement** - Data prestasi (title, description, category, date, image)

## Cara Menggunakan

1. Pastikan PostgreSQL sudah running
2. Update kredensial database di `.env`
3. Generate Prisma client: `npx prisma generate`
4. Migrate database: `npx prisma migrate deploy`
5. Run development server: `npm run dev`
6. Test koneksi: buka `http://localhost:3000/api/test-db`

## Troubleshooting

- Jika error "prisma client not generated", jalankan: `npx prisma generate`
- Jika error koneksi database, cek kredensial di `.env`
- Jika tabel belum ada, periksa `DATABASE_URL` dan status dengan `npx prisma migrate status`, lalu jalankan `npx prisma migrate deploy`.
