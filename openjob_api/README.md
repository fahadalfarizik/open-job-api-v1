<!-- V2-SPLIT-REVIEWER-NOTICE -->
> **PENTING â€” Revisi submission:** API berada di `openjob_api/` dan
> **Consumer independen** berada di `../openjob_consumer/` dengan
> `package.json` sendiri. Jalankan API dari folder ini menggunakan
> `npm run start:dev`; jalankan Consumer dari folder Consumer menggunakan
> `npm run start:dev`. `docker compose` dijalankan dari folder root.
> **Instruksi lama `npm run consumer` pada README di bawah ini tidak berlaku.**
> Lihat **`../README.md` sebagai panduan setup terbaru** untuk reviewer.

---

# OpenJob RESTful API V2

RESTful API untuk platform pencarian kerja dan pengelolaan
lamaran pekerjaan, dikembangkan sebagai proyek akhir
kelas Belajar Fundamental Back-End dengan JavaScript
di Dicoding Indonesia.

## Author

- Nama: Fahad Alfarizi
- Project: OpenJob RESTful API Version 2
- Program: ASAH 2026

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js 22 | JavaScript runtime |
| Express.js | RESTful API framework |
| PostgreSQL | Relational database |
| node-pg-migrate | Database migration |
| Redis | Server-side caching |
| RabbitMQ | Message broker |
| Nodemailer | Email notification |
| Multer | PDF document upload |
| JWT | Authentication |
| Bcrypt | Password hashing |
| Joi | Request validation |
| Docker Compose | Supporting infrastructure |
| Mailpit | Local SMTP testing |
| Postman | API testing |

## Features

### Core Features

- User registration and authentication.
- Access token and refresh token management.
- User profile management.
- Company and category management.
- Job vacancy management.
- Job application management.
- Job bookmark management.

### V2 Features

#### Document Storage

- Upload PDF documents using Multer.
- Maximum file size of 5 MiB (5,242,880 bytes).
- PDF MIME type and file signature validation.
- Document metadata stored in PostgreSQL.
- Local filesystem storage.
- PDF preview through the API.
- Authenticated upload and owner-authorized deletion.

#### Redis Caching

- Cache-aside implementation.
- Cache expiration of 3,600 seconds (1 hour).
- Cache invalidation after relevant data mutations.
- X-Data-Source response header for cache hits.
- Candidate-specific bookmark caching.

#### RabbitMQ and Email Notification

- Publish a message after successful job application creation.
- Dedicated asynchronous consumer process.
- Durable queue and persistent messages.
- Publisher confirmation.
- Manual consumer acknowledgment.
- Email notification using Nodemailer.
- Notification recipient obtained from the job owner in PostgreSQL.
- Applicant name, email, and application date obtained from PostgreSQL.

## System Architecture

```mermaid
flowchart TD
    Client[Client / Postman] --> API[Express REST API]
    API --> DB[(PostgreSQL)]
    API --> Redis[(Redis Cache)]
    API --> Storage[PDF File Storage]
    API --> Producer[RabbitMQ Producer]
    Producer --> Queue[RabbitMQ Queue]
    Queue --> Consumer[Notification Consumer]
    Consumer --> DB
    Consumer --> Mailer[Nodemailer]
    Mailer --> SMTP[SMTP Server / Mailpit]
```

The REST API and notification consumer run as separate
Node.js processes.

## Database Design

The application uses eight business tables and
thirteen database migrations.

![OpenJob V2 Entity Relationship Diagram](docs/erd.png)

The editable database schema is available at
[docs/erd.dbml](docs/erd.dbml).

### Database Tables

| Table | Description |
|---|---|
| users | User accounts and credentials |
| authentications | Refresh token storage |
| companies | Company information |
| categories | Job categories |
| jobs | Job vacancies and owner information |
| applications | Job applications |
| bookmarks | Saved job vacancies |
| documents | Uploaded PDF metadata |

### Database Integrity

- Primary keys and foreign keys.
- Unique user email addresses.
- Unique stored document filenames.
- Composite unique constraints for applications and bookmarks.
- PDF MIME type and document size constraints.
- Foreign key indexes for document users and job owners.
- Cascading deletion for dependent records.
- Nullable job owner relationship using ON DELETE SET NULL.

## Prerequisites

Ensure the following software is installed:

- Node.js version 22.
- npm.
- PostgreSQL.
- Docker with Docker Compose.
- Postman for API testing.

PostgreSQL runs separately from the supporting
Docker Compose services.

## Installation

### 1. Obtain the project

Extract the submission ZIP or clone the repository:

```bash
git clone -b feat/submission-2-openjob-v2 https://github.com/fahadalfarizik/open-job-api-v1.git
cd open-job-api-v1
```

If using the submission ZIP, open its extracted directory
instead of cloning the repository.

### 2. Install dependencies

```bash
node --version
npm ci
```

Use Node.js 22.

### 3. Configure environment variables

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

On Linux or macOS:

```bash
cp .env.example .env
```

Edit the .env file using the following local configuration:

```env
HOST=localhost
PORT=3002

PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=YOUR_POSTGRESQL_PASSWORD
PGDATABASE=openjobdb_v2

ACCESS_TOKEN_KEY=YOUR_ACCESS_TOKEN_SECRET
REFRESH_TOKEN_KEY=YOUR_REFRESH_TOKEN_SECRET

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

Replace the PostgreSQL password and JWT secrets
with valid local values.

Generate two different JWT secrets using the following
command twice:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The RabbitMQ credentials shown above are intended
for local development and match compose.yaml.

Never commit real credentials or the .env file.

### 4. Create the PostgreSQL database

Create a new database using pgAdmin or PostgreSQL:

```sql
CREATE DATABASE openjobdb_v2;
```

Ensure the database name matches PGDATABASE in .env.

### 5. Run database migrations

```bash
npm run migrate -- up
```

All thirteen migrations must complete successfully.

### 6. Start supporting infrastructure

Ensure Docker is running, then execute:

```bash
docker compose up -d
docker compose ps
```

The following services will be available:

| Service | Host port |
|---|---|
| Redis | 6379 |
| RabbitMQ AMQP | 5672 |
| RabbitMQ Management | 15672 |
| Mailpit SMTP | 1025 |
| Mailpit Web Interface | 8025 |

RabbitMQ Management:

http://localhost:15672

Mailpit:

http://localhost:8025

### 7. Start the REST API

In the first terminal:

```bash
npm start
```

The API will be available at:

http://localhost:3002

The API connects to Redis and RabbitMQ during startup.

### 8. Start the notification consumer

In a separate terminal, from the same project directory:

```bash
npm run consumer
```

The consumer must remain running to process
application notification messages.

Both processes must use the same PostgreSQL database
and RabbitMQ queue configuration.

## API Resources

| Resource | Base endpoint |
|---|---|
| Users | /users |
| Authentications | /authentications |
| Profile | /profile |
| Companies | /companies |
| Categories | /categories |
| Jobs | /jobs |
| Applications | /applications |
| Bookmarks | /bookmarks |
| Documents | /documents |

Protected endpoints require the following HTTP header:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Use the official OpenJob API V2 Postman collection
for complete request payloads and response expectations.

## Document API

| Method | Endpoint | Description |
|---|---|---|
| POST | /documents | Upload PDF document |
| GET | /documents | Retrieve document list |
| GET | /documents/:id | Display PDF document |
| DELETE | /documents/:id | Delete owned document |

Document upload uses multipart/form-data.

Only valid PDF documents with a maximum size of
5 MiB are accepted.

Document metadata is stored in PostgreSQL,
while the actual files are stored on the local filesystem.

## Redis Cache Implementation

### Cached Endpoints

| Method | Endpoint |
|---|---|
| GET | /companies/:id |
| GET | /users/:id |
| GET | /applications/:id |
| GET | /applications/user/:userId |
| GET | /applications/job/:jobId |
| GET | /bookmarks |

### Cache Strategy

1. Check whether the requested resource exists in Redis.
2. Return cached data when available.
3. Otherwise, retrieve the resource from PostgreSQL.
4. Store the retrieved resource in Redis for 3,600 seconds.
5. Invalidate affected cache entries after data mutations.

A cache hit includes the following response header:

```http
X-Data-Source: cache
```

### Cache Invalidation

| Operation | Affected cache |
|---|---|
| Create, update, delete company | Company detail |
| Update user | User detail and related application data |
| Create application | Application lists by user and job |
| Update application | Application detail and related lists |
| Delete application | Related application caches |
| Create or delete bookmark | Bookmark caches |
| Relevant company, job, or category mutations | Related application and bookmark caches |

Related cache entries may be invalidated together
to maintain data consistency.

## RabbitMQ Notification Flow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant PostgreSQL
    participant RabbitMQ
    participant Consumer
    participant SMTP

    Client->>API: POST /applications
    API->>PostgreSQL: Insert application
    PostgreSQL-->>API: Application ID
    API->>RabbitMQ: Publish application_id
    RabbitMQ-->>API: Publisher confirmation
    API-->>Client: HTTP 201 Created
    RabbitMQ->>Consumer: Deliver message
    Consumer->>PostgreSQL: Query application and job owner
    PostgreSQL-->>Consumer: Notification data
    Consumer->>SMTP: Send email to job owner
    SMTP-->>Consumer: SMTP result
    Consumer->>RabbitMQ: Acknowledge message
```

Queue name:

```text
application_notifications
```

Message payload:

```json
{
  "application_id": "application-example"
}
```

The queue message contains only the application ID.

The consumer retrieves the following information
from PostgreSQL:

- Application ID.
- Application date.
- Applicant name.
- Applicant email.
- Job title.
- Company name.
- Job owner name.
- Job owner email.

The notification is addressed to the job owner,
not the applicant.

## Testing

The application was tested using the official
OpenJob API V2 Postman collection.

### Regression Test Results

| Metric | Result |
|---|---|
| Passed assertions | 370 |
| Failed assertions | 0 |
| Skipped assertions | 0 |
| Execution errors | 0 |
| Success rate | 100% |

### Additional Manual Testing

| Feature | Result |
|---|---|
| Valid PDF upload | Passed |
| Invalid document rejection | Passed |
| Oversized document rejection | Passed |
| PDF preview | Passed |
| Document deletion | Passed |
| Redis cache hit | Passed |
| Redis cache invalidation | Passed |
| RabbitMQ message publishing | Passed |
| Consumer message processing | Passed |
| Job owner email notification | Passed |
| Duplicate application rejection | Passed |
| Unauthorized application rejection | Passed |
| Non-existent job rejection | Passed |
| RabbitMQ cleanup retest | Passed |

JavaScript syntax validation was also completed
for 51 source and migration files before
documentation-only finalization.

### Postman Testing Instructions

1. Import the official OpenJob API V2 collection
   and environment.
2. Configure the environment to use localhost:3002.
3. Ensure the REST API and consumer are running.
4. Use a fresh migrated database for a complete
   regression run to avoid duplicate test data.
5. Run the standard regression folders.
6. Execute the Documents folder manually,
   including selecting the required local PDF files.
7. Execute RabbitMQ setup, feature tests,
   and cleanup in the correct order.
8. Verify email notifications in Mailpit.

Do not include the Documents folder in an automated
collection runner execution.

## Project Structure

```text
open-job-api-v1/
├── docs/
│   ├── erd.dbml
│   └── erd.png
├── migrations/
├── src/
│   ├── config/
│   ├── consumer/
│   ├── exceptions/
│   ├── middlewares/
│   ├── routes/
│   ├── services/
│   ├── tokenize/
│   ├── utils/
│   ├── validator/
│   └── app.js
├── .env.example
├── .gitignore
├── compose.yaml
├── package.json
├── package-lock.json
└── README.md
```

## Development Commands

| Command | Description |
|---|---|
| npm ci | Install locked dependencies |
| npm start | Start REST API |
| npm run dev | Start API in watch mode |
| npm run consumer | Start RabbitMQ consumer |
| npm run migrate -- up | Apply migrations |
| docker compose up -d | Start supporting services |
| docker compose ps | Check supporting services |
| docker compose stop | Stop supporting services |

## Implementation Notes

- Mailpit is used for local SMTP testing. External
  email delivery requires a valid SMTP configuration.
- Existing jobs without an owner cannot receive
  owner-specific email notifications.
- Document GET endpoints are publicly accessible
  for compatibility with the official API test contract.
  Production deployments containing personal documents
  should implement stricter access controls.
- The refresh token table follows the existing V1 schema.
- Advanced retry, dead-letter queues, transactional
  outbox, and notification deduplication are potential
  future improvements.
- Local development credentials must not be reused
  in production.

## Submission

This project was developed for educational purposes
as part of the Dicoding ASAH 2026 learning program.

The V2 implementation extends the previously accepted
OpenJob RESTful API V1 submission.

Developed by Fahad Alfarizi.
