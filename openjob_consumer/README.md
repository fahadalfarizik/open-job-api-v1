# OpenJob Consumer â€” RabbitMQ Email Worker

Consumer ini adalah **proyek Node.js independen** dari `openjob_api`.
Memiliki `package.json`, `package-lock.json`, `.env.example`, dan dependensi
sendiri. Tidak menjalankan Express; tugasnya menerima pesan RabbitMQ dan
mengirim notifikasi email ke pemilik lowongan (job owner).

## Arsitektur

1. API menyimpan lamaran lalu mengirim pesan JSON `{ "application_id": "..." }`
   ke durable queue `application_notifications`.
2. Consumer membaca pesan dan mengambil informasi pelamar, lowongan,
   perusahaan, serta `jobs.owner_id` dari PostgreSQL yang sama dengan API.
3. Consumer mengirim email melalui SMTP (Mailpit lokal pada port 1025).
4. Pesan di-ack setelah pemrosesan berhasil.

## Cara menjalankan sebagai aplikasi terpisah

Dari direktori **`openjob_consumer`**:

```powershell
npm ci
Copy-Item .env.example .env
code .env
npm run start:dev
```

Wajib isi `.env`: `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`,
`RABBITMQ_HOST`, `RABBITMQ_PORT`, `RABBITMQ_USER`, `RABBITMQ_PASSWORD`,
`RABBITMQ_QUEUE`, `MAIL_HOST`, `MAIL_PORT`, dan `MAIL_FROM`.

**PGDATABASE dan RABBITMQ_QUEUE harus sama dengan yang digunakan API.**
Jalankan `docker compose up -d` terlebih dahulu dari direktori root submission.
Contoh credentials RabbitMQ untuk `compose.yaml` **lokal**:

```dotenv
RABBITMQ_HOST=127.0.0.1
RABBITMQ_PORT=5672
RABBITMQ_USER=openjob
RABBITMQ_PASSWORD=openjob_local_dev
RABBITMQ_QUEUE=application_notifications
MAIL_HOST=127.0.0.1
MAIL_PORT=1025
MAIL_FROM=no-reply@openjob.local
```

Log saat siap:

```text
SMTP connected successfully
Consumer listening on queue: application_notifications
```

Lihat email lokal di http://localhost:8025 setelah pengguna mengirim lamaran
pada lowongan yang mempunyai job owner. **Mailpit tidak mengirim email ke
internet**. API dan Consumer sebaiknya dijalankan pada dua terminal berbeda.

Panduan lengkap instalasi API, PostgreSQL, Docker, dan bukti pengujian tersedia
di `../README.md`.
