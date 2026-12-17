import { nanoid } from 'nanoid';
import pool from '../config/database.js';
import InvariantError from '../exceptions/InvariantError.js';
import NotFoundError from '../exceptions/NotFoundError.js';

class ApplicationsService {
  constructor() {
    this._pool = pool;
  }

  // Memastikan pengguna tersedia
  async verifyUserExists(userId) {
    const query = {
      text: 'SELECT id FROM users WHERE id = $1',
      values: [userId],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError('Pengguna tidak ditemukan');
    }
  }

  // Memastikan pekerjaan tersedia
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

  // Mencegah lamaran duplikat
  async verifyUserApplication(userId, jobId) {
    const query = {
      text: `
        SELECT id
        FROM applications
        WHERE user_id = $1 AND job_id = $2
      `,
      values: [userId, jobId],
    };

    const result = await this._pool.query(query);

    if (result.rows.length > 0) {
      throw new InvariantError(
        'Anda sudah melamar pekerjaan ini sebelumnya'
      );
    }
  }

  // Menambahkan lamaran pekerjaan
  async addApplication(userId, {
    job_id,
    status = 'pending',
  }) {
    await this.verifyUserExists(userId);
    await this.verifyJobExists(job_id);
    await this.verifyUserApplication(userId, job_id);

    const id = `app-${nanoid(16)}`;
    const createdAt = new Date().toISOString();
    const updatedAt = createdAt;

    const query = {
      text: `
        INSERT INTO applications (
          id,
          user_id,
          job_id,
          status,
          created_at,
          updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id
      `,
      values: [
        id,
        userId,
        job_id,
        status,
        createdAt,
        updatedAt,
      ],
    };

    try {
      const result = await this._pool.query(query);

      if (!result.rows.length) {
        throw new InvariantError('Lamaran gagal dikirim');
      }

      return result.rows[0].id;
    } catch (error) {
      if (
        error.code === '23505' &&
        error.constraint === 'unique_job_id_and_user_id'
      ) {
        throw new InvariantError(
          'Anda sudah melamar pekerjaan ini sebelumnya'
        );
      }

      throw error;
    }
  }

  // Query dasar untuk mengambil informasi lamaran
  getApplicationSelectQuery() {
    return `
      SELECT
        a.id,
        a.user_id,
        a.job_id,
        a.status,
        a.created_at,
        a.updated_at,
        u.fullname AS user_name,
        j.title AS job_title,
        c.name AS company_name,
        j.job_type,
        j.experience_level,
        j.location_type,
        j.location_city
      FROM applications a
      JOIN users u ON u.id = a.user_id
      JOIN jobs j ON j.id = a.job_id
      JOIN companies c ON c.id = j.company_id
    `;
  }


  // Mengambil seluruh lamaran
  async getApplications() {
    const query = {
      text: `
        ${this.getApplicationSelectQuery()}
        ORDER BY a.created_at DESC
      `,
    };

    const result = await this._pool.query(query);

    return result.rows;
  }

  // Mengambil detail lamaran berdasarkan ID
  async getApplicationById(id) {
    const query = {
      text: `
        ${this.getApplicationSelectQuery()}
        WHERE a.id = $1
      `,
      values: [id],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError('Lamaran tidak ditemukan');
    }

    return result.rows[0];
  }

  // Mengambil lamaran berdasarkan ID pengguna
  async getApplicationsByUserId(userId) {

    const query = {
      text: `
        ${this.getApplicationSelectQuery()}
        WHERE a.user_id = $1
        ORDER BY a.created_at DESC
      `,
      values: [userId],
    };

    const result = await this._pool.query(query);

    return result.rows;
  }

  // Mengambil informasi lamaran khusus profil pengguna
  async getProfileApplicationsByUserId(userId) {
    const query = {
      text: `
        SELECT
          a.id,
          a.user_id,
          a.job_id,
          a.status,
          a.created_at,
          a.updated_at,
          u.fullname AS user_name,
          j.title AS job_title,
          c.name AS company_name,
          j.job_type,
          j.experience_level,
          j.location_type,
          j.location_city,
          j.company_id,
          j.category_id
        FROM applications a
        JOIN users u ON u.id = a.user_id
        JOIN jobs j ON j.id = a.job_id
        JOIN companies c ON c.id = j.company_id
        WHERE a.user_id = $1
        ORDER BY a.created_at DESC
      `,
      values: [userId],
    };

    const result = await this._pool.query(query);

    return result.rows;
  }



  // Mengambil lamaran berdasarkan ID pekerjaan
  async getApplicationsByJobId(jobId) {

    const query = {
      text: `
        ${this.getApplicationSelectQuery()}
        WHERE a.job_id = $1
        ORDER BY a.created_at DESC
      `,
      values: [jobId],
    };

    const result = await this._pool.query(query);

    return result.rows;
  }

  // Memperbarui status lamaran
  async updateApplicationStatus(id, status) {
    const updatedAt = new Date().toISOString();

    const query = {
      text: `
        UPDATE applications
        SET
          status = $1,
          updated_at = $2
        WHERE id = $3
        RETURNING id
      `,
      values: [status, updatedAt, id],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError(
        'Gagal memperbarui lamaran. ID tidak ditemukan'
      );
    }

    return result.rows[0].id;
  }

  // Menghapus lamaran berdasarkan ID
  async deleteApplicationById(id) {
    const query = {
      text: `
        DELETE FROM applications
        WHERE id = $1
        RETURNING id
      `,
      values: [id],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError(
        'Gagal menghapus lamaran. ID tidak ditemukan'
      );
    }

    return result.rows[0].id;
  }
}

export default new ApplicationsService();