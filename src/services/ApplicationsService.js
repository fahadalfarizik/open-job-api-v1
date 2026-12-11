import { nanoid } from 'nanoid';
import pool from '../config/database.js';
import InvariantError from '../exceptions/InvariantError.js';
import NotFoundError from '../exceptions/NotFoundError.js';

class ApplicationsService {
  constructor() {
    this._pool = pool;
  }

  // Memastikan lowongan pekerjaan ada sebelum melamar
  async verifyJobExists(jobId) {
    const query = {
      text: 'SELECT id FROM jobs WHERE id = $1',
      values: [jobId],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError('Pekerjaan tidak ditemukan');
    }
  }

  // Memeriksa agar user tidak melamar pada pekerjaan yang sama lebih dari sekali
  async verifyUserApplication(userId, jobId) {
    const query = {
      text: 'SELECT id FROM applications WHERE user_id = $1 AND job_id = $2',
      values: [userId, jobId],
    };
    const result = await this._pool.query(query);
    if (result.rows.length > 0) {
      throw new InvariantError('Anda sudah melamar pekerjaan ini sebelumnya');
    }
  }

  // Menambahkan lamaran kerja baru
  async addApplication(userId, { jobId, resumeUrl, coverLetter = '' }) {
    await this.verifyJobExists(jobId);
    await this.verifyUserApplication(userId, jobId);

    const id = `app-${nanoid(16)}`;
    const createdAt = new Date().toISOString();

    const query = {
      text: `INSERT INTO applications(id, user_id, job_id, resume_url, cover_letter, created_at)
             VALUES($1, $2, $3, $4, $5, $6) RETURNING id`,
      values: [id, userId, jobId, resumeUrl, coverLetter, createdAt],
    };

    const result = await this._pool.query(query);

    if (!result.rows[0].id) {
      throw new InvariantError('Lamaran gagal dikirim');
    }

    return result.rows[0].id;
  }

  // Mengambil daftar lamaran milik user yang sedang login
  async getApplicationsByUserId(userId) {
    const query = {
      text: `
        SELECT 
          a.id, 
          a.job_id AS "jobId", 
          j.title AS "jobTitle", 
          c.name AS "companyName",
          a.resume_url AS "resumeUrl", 
          a.cover_letter AS "coverLetter",
          a.created_at AS "createdAt"
        FROM applications a
        LEFT JOIN jobs j ON j.id = a.job_id
        LEFT JOIN companies c ON c.id = j.company_id
        WHERE a.user_id = $1
        ORDER BY a.created_at DESC
      `,
      values: [userId],
    };

    const result = await this._pool.query(query);
    return result.rows;
  }
}

export default new ApplicationsService();