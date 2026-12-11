import { nanoid } from 'nanoid';
import pool from '../config/database.js';
import InvariantError from '../exceptions/InvariantError.js';
import NotFoundError from '../exceptions/NotFoundError.js';

class JobsService {
  constructor() {
    this._pool = pool;
  }

  // Memastikan company_id valid dan terdaftar
  async verifyCompanyExists(companyId) {
    const query = {
      text: 'SELECT id FROM companies WHERE id = $1',
      values: [companyId],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError('Perusahaan tidak ditemukan');
    }
  }

  // Memastikan category_id valid dan terdaftar
  async verifyCategoryExists(categoryId) {
    const query = {
      text: 'SELECT id FROM categories WHERE id = $1',
      values: [categoryId],
    };
    const result = await this._pool.query(query);
    if (!result.rows.length) {
      throw new NotFoundError('Kategori tidak ditemukan');
    }
  }

  // Menambahkan pekerjaan baru
  async addJob({ title, companyId, categoryId, location, description = '', salaryMin = null, salaryMax = null }) {
    await this.verifyCompanyExists(companyId);
    await this.verifyCategoryExists(categoryId);

    const id = `job-${nanoid(16)}`;
    const createdAt = new Date().toISOString();
    const updatedAt = createdAt;

    const query = {
      text: `INSERT INTO jobs(id, title, company_id, category_id, location, description, salary_min, salary_max, created_at, updated_at)
             VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      values: [id, title, companyId, categoryId, location, description, salaryMin, salaryMax, createdAt, updatedAt],
    };

    const result = await this._pool.query(query);

    if (!result.rows[0].id) {
      throw new InvariantError('Pekerjaan gagal ditambahkan');
    }

    return result.rows[0].id;
  }

  // Mengambil daftar pekerjaan dengan filter kueri dinamis
  async getJobs({ title = '', companyId = '', categoryId = '', location = '' } = {}) {
    let baseQuery = `
      SELECT 
        j.id, 
        j.title, 
        j.location, 
        j.salary_min AS "salaryMin", 
        j.salary_max AS "salaryMax",
        c.name AS "companyName", 
        cat.name AS "categoryName"
      FROM jobs j
      LEFT JOIN companies c ON c.id = j.company_id
      LEFT JOIN categories cat ON cat.id = j.category_id
      WHERE 1=1
    `;
    const values = [];

    if (title) {
      values.push(`%${title}%`);
      baseQuery += ` AND j.title ILIKE $${values.length}`;
    }

    if (companyId) {
      values.push(companyId);
      baseQuery += ` AND j.company_id = $${values.length}`;
    }

    if (categoryId) {
      values.push(categoryId);
      baseQuery += ` AND j.category_id = $${values.length}`;
    }

    if (location) {
      values.push(`%${location}%`);
      baseQuery += ` AND j.location ILIKE $${values.length}`;
    }

    baseQuery += ' ORDER BY j.created_at DESC';

    const result = await this._pool.query({
      text: baseQuery,
      values,
    });

    return result.rows;
  }

  // Mengambil detail pekerjaan lengkap berdasarkan ID
  async getJobById(id) {
    const query = {
      text: `
        SELECT 
          j.id, 
          j.title, 
          j.location, 
          j.description,
          j.salary_min AS "salaryMin", 
          j.salary_max AS "salaryMax",
          j.company_id AS "companyId",
          c.name AS "companyName",
          j.category_id AS "categoryId",
          cat.name AS "categoryName",
          j.created_at AS "createdAt", 
          j.updated_at AS "updatedAt"
        FROM jobs j
        LEFT JOIN companies c ON c.id = j.company_id
        LEFT JOIN categories cat ON cat.id = j.category_id
        WHERE j.id = $1
      `,
      values: [id],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError('Pekerjaan tidak ditemukan');
    }

    return result.rows[0];
  }

  // Memperbarui data pekerjaan
  async editJobById(id, { title, companyId, categoryId, location, description = '', salaryMin = null, salaryMax = null }) {
    await this.verifyCompanyExists(companyId);
    await this.verifyCategoryExists(categoryId);

    const updatedAt = new Date().toISOString();
    const query = {
      text: `UPDATE jobs 
             SET title = $1, company_id = $2, category_id = $3, location = $4, description = $5, salary_min = $6, salary_max = $7, updated_at = $8 
             WHERE id = $9 RETURNING id`,
      values: [title, companyId, categoryId, location, description, salaryMin, salaryMax, updatedAt, id],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError('Gagal memperbarui pekerjaan. Id tidak ditemukan');
    }
  }

  // Menghapus data pekerjaan
  async deleteJobById(id) {
    const query = {
      text: 'DELETE FROM jobs WHERE id = $1 RETURNING id',
      values: [id],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError('Pekerjaan gagal dihapus. Id tidak ditemukan');
    }
  }
}

export default new JobsService();