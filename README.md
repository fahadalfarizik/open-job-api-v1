# OpenJob RESTful API V2 â€” Submission Revisi Dicoding

Implementasi RESTful API pencarian lowongan kerja dengan penyimpanan dokumen PDF,
Redis Caching, dan notifikasi email asinkron menggunakan RabbitMQ.

**Revisi berdasarkan masukan reviewer:** API dan Consumer sekarang merupakan **dua
proyek Node.js independen**. Masing-masing memiliki `package.json`,
`package-lock.json`, konfigurasi `.env.example`, source code, dan perintah
`npm run start:dev` sendiri. API hanya bertindak sebagai **producer**,
sedangkan Consumer memproses pesan RabbitMQ dan mengirim email ke **job owner**.

## Struktur submission

```text
Submission/
â”œâ”€â”€ openjob_api/
â”‚   â”œâ”€â”€ package.json
â”‚   â”œâ”€â”€ package-lock.json
â”‚   â”œâ”€â”€ .env.example
â”‚   â”œâ”€â”€ README.md
â”‚   â”œâ”€â”€ migrations/            # 13 migration PostgreSQL
â”‚   â”œâ”€â”€ docs/                  # ERD .dbml dan .png
â”‚   â””â”€â”€ src/
â”‚       â”œâ”€â”€ app.js             # Server Express, RabbitMQ producer
â”‚       â”œâ”€â”€ routes/
â”‚       â”œâ”€â”€ services/
â”‚       â””â”€â”€ ...
â”œâ”€â”€ openjob_consumer/
â”‚   â”œâ”€â”€ package.json
â”‚   â”œâ”€â”€ package-lock.json
â”‚   â”œâ”€â”€ .env.example
â”‚   â”œâ”€â”€ README.md
â”‚   â””â”€â”€ src/
â”‚       â”œâ”€â”€ index.js           # Consumer RabbitMQ, proses sendiri
â”‚       â”œâ”€â”€ config/database.js
â”‚       â””â”€â”€ services/NotificationService.js
â”œâ”€â”€ compose.yaml              # Redis, RabbitMQ, Mailpit (lokal)
â”œâ”€â”€ .gitignore
â””â”€â”€ README.md                 # Panduan ini
```

**Catatan:** `compose.yaml` **tidak** menyediakan PostgreSQL. Gunakan instalasi
PostgreSQL lokal (pengembangan diuji memakai PostgreSQL 17). Tidak perlu menyalin
folder `node_modules`, file `.env`, atau file PDF yang pernah diunggah.

## Persyaratan

- **Node.js 22** dan npm (disarankan untuk konsistensi dengan pengujian proyek).
- PostgreSQL yang sedang berjalan di `localhost:5432`.
- Docker Desktop dan Docker Compose untuk Redis, RabbitMQ, dan Mailpit.
- Dua terminal berbeda untuk API dan Consumer.

Semua perintah PowerShell di bawah ini dimulai dari **folder root submission**.

## 1. Jalankan layanan pendukung

```powershell
docker compose up -d
docker compose ps
```

Layanan lokal yang dipakai:

| Layanan | Alamat | Fungsi |
|---|---|---|
| Redis | `127.0.0.1:6379` | Cache |
| RabbitMQ | `127.0.0.1:5672` | Message queue |
| RabbitMQ Management | http://localhost:15672 | Pemeriksaan queue |
| Mailpit SMTP | `127.0.0.1:1025` | Menangkap email lokal |
| Mailpit Inbox | http://localhost:8025 | Melihat email terkirim |

User/password RabbitMQ **khusus Docker lokal** sesuai `compose.yaml` adalah
`openjob` / `openjob_local_dev`. Jangan gunakan kredensial development ini untuk
server publik.

## 2. Persiapkan PostgreSQL

Buat database kosong, misalnya **`openjobdb_v2`**, melalui pgAdmin atau `psql`.
Pastikan role PostgreSQL yang dipakai punya hak menjalankan migration.

## 3. Instal dan jalankan API (Terminal 1)

```powershell
Set-Location .\openjob_api
npm ci
Copy-Item .env.example .env
code .env
```

Isi `.env` API (contoh; gunakan password PostgreSQL dan JWT secret milik sendiri):

```dotenv
HOST=localhost
PORT=3000
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=ISI_PASSWORD_POSTGRES_LOKAL
PGDATABASE=openjobdb_v2
ACCESS_TOKEN_KEY=GANTI_DENGAN_SECRET_ACAK_PANJANG
REFRESH_TOKEN_KEY=GANTI_DENGAN_SECRET_ACAK_LAIN
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
RABBITMQ_HOST=127.0.0.1
RABBITMQ_PORT=5672
RABBITMQ_USER=openjob
RABBITMQ_PASSWORD=openjob_local_dev
RABBITMQ_QUEUE=application_notifications
MAIL_HOST=127.0.0.1
MAIL_PORT=1025
MAIL_USER=
MAIL_PASSWORD=
MAIL_FROM=no-reply@openjob.local
```

Jalankan 13 migration. `node-pg-migrate` perlu membaca `.env` menggunakan
`NODE_OPTIONS` pada konfigurasi proyek ini:

```powershell
$env:NODE_OPTIONS = '--require dotenv/config'
npm run migrate -- up
Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue
```

Jalankan API:

```powershell
npm run start:dev
```

Target log: `Redis connected successfully`, `RabbitMQ connected successfully`,
dan `Server running on port 3000`. **Biarkan terminal ini berjalan.**
Untuk pengujian regression yang tidak memerlukan auto-restart, gunakan
`npm start` sebagai pengganti `npm run start:dev`.

## 4. Instal dan jalankan Consumer (Terminal 2, proyek berbeda)

Buka terminal PowerShell **baru** dari root submission:

```powershell
Set-Location .\openjob_consumer
npm ci
Copy-Item .env.example .env
code .env
```

Setidaknya samakan konfigurasi berikut dengan API:

```dotenv
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=ISI_PASSWORD_POSTGRES_LOKAL
PGDATABASE=openjobdb_v2
RABBITMQ_HOST=127.0.0.1
RABBITMQ_PORT=5672
RABBITMQ_USER=openjob
RABBITMQ_PASSWORD=openjob_local_dev
RABBITMQ_QUEUE=application_notifications
MAIL_HOST=127.0.0.1
MAIL_PORT=1025
MAIL_USER=
MAIL_PASSWORD=
MAIL_FROM=no-reply@openjob.local
```

Lalu:

```powershell
npm run start:dev
```

Target log: `SMTP connected successfully` dan
`Consumer listening on queue: application_notifications`.
Consumer **tidak** perlu menjalankan server HTTP dan **tidak** memerlukan
`node_modules` dari proyek API.

## 5. Cara kerja RabbitMQ dan email

```text
Applicant --POST /applications--> OpenJob API
                              | simpan applications di PostgreSQL
                              | kirim {"application_id": "..."}
                              v
                         RabbitMQ (durable queue)
                              |
                              v
                  OpenJob Consumer (proses independen)
                              | baca aplikasi, job, dan owner dari PostgreSQL
                              v
                  SMTP Mailpit --> email job owner
```

Untuk menerima email, sebuah job harus mempunyai `jobs.owner_id` yang menunjuk
pengguna yang valid. Consumer menggunakan **database PostgreSQL dan queue yang
sama** dengan API. Pesan RabbitMQ hanya berisi `application_id`.

Mailpit menangkap email pada mesin lokal; email **tidak** dikirim ke inbox
internet sebenarnya. Untuk verifikasi, kirim lamaran pada job yang memiliki owner,
lalu buka http://localhost:8025.

## 6. Fitur utama

- Autentikasi JWT, pengguna, profil, perusahaan, kategori, lowongan, lamaran,
  dan bookmark.
- **PDF Document Storage:** upload dengan `multipart/form-data` field `document`;
  file harus berupa PDF valid, ukuran maksimal **5 MiB**, dan diperiksa MIME
  type serta signature `%PDF-`. Metadata disimpan di PostgreSQL, file di
  `openjob_api/uploads/documents/`. GET daftar dan GET PDF dapat diakses
  tanpa token sesuai kebutuhan Postman Submission 2; POST memerlukan token,
  DELETE hanya oleh pemilik.
- **Redis:** TTL 3600 detik (1 jam), header `X-Data-Source: cache` saat cache
  hit, invalidasi cache setelah mutasi data. `PUT /users/:id` menghapus
  cache `users:<id>` dan cache applications terkait.
- **RabbitMQ:** publisher pada API dan consumer email pada proyek terpisah.

Dokumen relasi tabel tersedia di `openjob_api/docs/erd.png` dan
`openjob_api/docs/erd.dbml`.

## 7. Pengujian dan batas klaim

Pengujian manual **setelah pemisahan** telah memperlihatkan:
- API dan Consumer berjalan sebagai proses independen;
- RabbitMQ consumer menerima pesan dan email tampil di Mailpit;
- `GET /companies/:id` menunjukkan pergantian database ke Redis cache;
- Upload, pembacaan, dan penghapusan PDF berhasil;
- Sintaks **52 file JavaScript** lulus pemeriksaan.

**Status regression:** runner terakhir menghasilkan **169 assertions passed,
0 failed, namun 1 error script pada setup Applications** sehingga **full runner
belum dinyatakan lulus**. Hasil 370/370 berasal dari pengujian versi sebelum
pemisahan proyek dan bukan bukti hasil runner versi revisi. Jangan menyebut
full runner revisi sudah 370/370 lulus tanpa pengujian ulang.

Tidak perlu menjalankan proyek dari folder root. Reviewer dapat menginstal dan
menjalankan **setiap proyek secara terpisah**, dari folder masing-masing.

## Keamanan dan deployment

- `.env`, `node_modules/`, dan `uploads/` tidak disertakan dalam ZIP submission.
- Gunakan rahasia JWT, kata sandi database, dan kredensial RabbitMQ yang unik
  jika aplikasi dipasang di luar lingkungan lokal.
- Mailpit dan Docker Compose ini untuk **development/testing lokal**, bukan
  konfigurasi produksi.
