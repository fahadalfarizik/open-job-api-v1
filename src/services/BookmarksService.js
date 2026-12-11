import { nanoid } from 'nanoid';
import pool from '../config/database.js';
import InvariantError from '../exceptions/InvariantError.js';
import NotFoundError from '../exceptions/NotFoundError.js';

class BookmarksService {
  constructor() {
    this._pool = pool;
  }

  // Memastikan pekerjaan ada sebelum di-bookmark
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

  // Menambah bookmark pekerjaan
  async addBookmark(userId, jobId) {
    await this.verifyJobExists(jobId);

    // Cek apakah sudah di-bookmark
    const checkQuery = {
      text: 'SELECT id FROM bookmarks WHERE user_id = $1 AND job_id = $2',
      values: [userId, jobId],
    };
    const checkResult = await this._pool.query(checkQuery);
    if (checkResult.rows.length > 0) {
      throw new InvariantError('Pekerjaan sudah ada di dalam bookmark Anda');
    }

    const id = `bookmark-${nanoid(16)}`;
    const createdAt = new Date().toISOString();

    const query = {
      text: 'INSERT INTO bookmarks(id, user_id, job_id, created_at) VALUES($1, $2, $3, $4) RETURNING id',
      values: [id, userId, jobId, createdAt],
    };

    const result = await this._pool.query(query);

    if (!result.rows[0].id) {
      throw new InvariantError('Gagal menambahkan bookmark');
    }

    return result.rows[0].id;
  }

  // Mengambil daftar bookmark user
  async getBookmarksByUserId(userId) {
    const query = {
      text: `
        SELECT 
          b.id AS "bookmarkId", 
          j.id AS "jobId", 
          j.title AS "jobTitle", 
          j.location, 
          c.name AS "companyName"
        FROM bookmarks b
        LEFT JOIN jobs j ON j.id = b.job_id
        LEFT JOIN companies c ON c.id = j.company_id
        WHERE b.user_id = $1
        ORDER BY b.created_at DESC
      `,
      values: [userId],
    };

    const result = await this._pool.query(query);
    return result.rows;
  }

  // Menghapus bookmark berdasarkan jobId milik user
  async deleteBookmark(userId, jobId) {
    const query = {
      text: 'DELETE FROM bookmarks WHERE user_id = $1 AND job_id = $2 RETURNING id',
      values: [userId, jobId],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError('Bookmark tidak ditemukan atau sudah dihapus');
    }
  }
}

export default new BookmarksService();