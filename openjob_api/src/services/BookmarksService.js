import { nanoid } from 'nanoid';
import pool from '../config/database.js';
import InvariantError from '../exceptions/InvariantError.js';
import NotFoundError from '../exceptions/NotFoundError.js';
import CacheService from './CacheService.js';

class BookmarksService {
  constructor() {
    this._pool = pool;
  }

  async verifyJobExists(jobId) {
    const result = await this._pool.query({
      text: 'SELECT id FROM jobs WHERE id = $1',
      values: [jobId],
    });

    if (!result.rows.length) {
      throw new NotFoundError('Pekerjaan tidak ditemukan');
    }
  }

  async addBookmark(userId, jobId) {
    await this.verifyJobExists(jobId);

    const id = `bookmark-${nanoid(16)}`;
    const createdAt = new Date().toISOString();

    const query = {
      text: `
        INSERT INTO bookmarks (
          id,
          user_id,
          job_id,
          created_at
        )
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (job_id, user_id) DO NOTHING
        RETURNING id
      `,
      values: [id, userId, jobId, createdAt],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new InvariantError(
        'Pekerjaan sudah ada di dalam bookmark Anda'
      );
    }
    await CacheService.delete(`bookmarks:${userId}`);

    return result.rows[0].id;
  }

  async getBookmarksByUserId(userId) {
    const query = {
      text: `
        SELECT
          b.id,
          b.user_id,
          b.job_id,
          j.title AS job_title,
          j.description,
          j.company_id,
          c.name AS company_name,
          j.category_id,
          cat.name AS category_name,
          j.job_type,
          j.experience_level,
          j.location_type,
          j.location_city,
          CASE WHEN j.is_salary_visible
            THEN j.salary_min ELSE NULL
          END AS salary_min,
          CASE WHEN j.is_salary_visible
            THEN j.salary_max ELSE NULL
          END AS salary_max,
          j.is_salary_visible,
          j.status,
          b.created_at
        FROM bookmarks b
        JOIN jobs j ON j.id = b.job_id
        JOIN companies c ON c.id = j.company_id
        JOIN categories cat ON cat.id = j.category_id
        WHERE b.user_id = $1
        ORDER BY b.created_at DESC
      `,
      values: [userId],
    };

    const result = await this._pool.query(query);

    return result.rows;
  }

  async deleteBookmark(userId, jobId) {
    const query = {
      text: `
        DELETE FROM bookmarks
        WHERE user_id = $1
          AND job_id = $2
        RETURNING id
      `,
      values: [userId, jobId],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError(
        'Bookmark tidak ditemukan atau sudah dihapus'
      );
    }
    await CacheService.delete(`bookmarks:${userId}`);
  }
  // Mengambil detail bookmark milik pengguna
  async getBookmarkById(bookmarkId, userId, jobId) {
    const query = {
      text: `
        SELECT
          b.id,
          b.user_id,
          b.job_id,
          j.title AS job_title,
          c.name AS company_name,
          b.created_at
        FROM bookmarks b
        JOIN jobs j ON j.id = b.job_id
        JOIN companies c ON c.id = j.company_id
        WHERE b.id = $1
          AND b.user_id = $2
          AND b.job_id = $3
      `,
      values: [bookmarkId, userId, jobId],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError('Bookmark tidak ditemukan');
    }

    return result.rows[0];
  }
}

export default new BookmarksService();