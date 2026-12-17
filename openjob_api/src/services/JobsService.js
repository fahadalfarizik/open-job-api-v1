
import { nanoid } from 'nanoid';
import pool from '../config/database.js';
import InvariantError from '../exceptions/InvariantError.js';
import NotFoundError from '../exceptions/NotFoundError.js';

class JobsService {
  constructor() {
    this._pool = pool;
  }

  async verifyRelations(companyId, categoryId) {
    const company = await this._pool.query(
      'SELECT id FROM companies WHERE id = $1',
      [companyId],
    );

    if (!company.rows.length) {
      throw new InvariantError('Perusahaan tidak ditemukan');
    }

    const category = await this._pool.query(
      'SELECT id FROM categories WHERE id = $1',
      [categoryId],
    );

    if (!category.rows.length) {
      throw new InvariantError('Kategori tidak ditemukan');
    }
  }

  async addJob({
    company_id,
    category_id,
    title,
    description,
    job_type,
    experience_level,
    location_type,
    location_city,
    salary_min,
    salary_max,
    is_salary_visible = false,
    status = 'open',
  }, ownerId) {
    await this.verifyRelations(company_id, category_id);

    const id = `job-${nanoid(16)}`;
    const createdAt = new Date().toISOString();
    const updatedAt = createdAt;

    const query = {
      text: `
        INSERT INTO jobs (
          id,
          company_id,
          category_id,
          title,
          description,
          job_type,
          experience_level,
          location_type,
          location_city,
          salary_min,
          salary_max,
          is_salary_visible,
          status,
          created_at,
          updated_at,
          owner_id
        )
        VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8, $9, $10,
          $11, $12, $13, $14, $15, $16
        )
        RETURNING id
      `,
      values: [
        id,
        company_id,
        category_id,
        title,
        description,
        job_type,
        experience_level,
        location_type,
        location_city ?? null,
        salary_min ?? null,
        salary_max ?? null,
        is_salary_visible,
        status,
        createdAt,
        updatedAt,
        ownerId,
      ],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new InvariantError(
        'Pekerjaan gagal ditambahkan',
      );
    }

    return result.rows[0].id;
  }

  async getJobs({
    title,
    companyName,
    companyId,
    categoryId,
  } = {}) {
    let text = `
      SELECT
        jobs.id,
        jobs.title,
        jobs.description,
        jobs.company_id,
        jobs.category_id,
        companies.name AS company_name,
        categories.name AS category_name,
        jobs.job_type,
        jobs.experience_level,
        jobs.location_type,
        jobs.location_city,
        jobs.status,
        jobs.created_at
      FROM jobs
      JOIN companies
        ON jobs.company_id = companies.id
      JOIN categories
        ON jobs.category_id = categories.id
    `;

    const conditions = [];
    const values = [];

    if (title) {
      values.push(`%${title}%`);
      conditions.push(
        `jobs.title ILIKE $${values.length}`,
      );
    }

    if (companyName) {
      values.push(`%${companyName}%`);
      conditions.push(
        `companies.name ILIKE $${values.length}`,
      );
    }

    if (companyId) {
      values.push(companyId);
      conditions.push(
        `jobs.company_id = $${values.length}`,
      );
    }

    if (categoryId) {
      values.push(categoryId);
      conditions.push(
        `jobs.category_id = $${values.length}`,
      );
    }

    if (conditions.length) {
      text += ` WHERE ${conditions.join(' AND ')}`;
    }

    text += ' ORDER BY jobs.created_at DESC, jobs.id ASC';

    const result = await this._pool.query({
      text,
      values,
    });

    return result.rows;
  }

  async getJobById(id) {
    const query = {
      text: `
        SELECT
          jobs.id,
          jobs.company_id,
          jobs.category_id,
          jobs.title,
          jobs.description,
          jobs.job_type,
          jobs.experience_level,
          jobs.location_type,
          jobs.location_city,
          jobs.salary_min,
          jobs.salary_max,
          jobs.is_salary_visible,
          jobs.status,
          jobs.created_at,
          jobs.updated_at,
          companies.name AS company_name,
          categories.name AS category_name
        FROM jobs
        JOIN companies
          ON jobs.company_id = companies.id
        JOIN categories
          ON jobs.category_id = categories.id
        WHERE jobs.id = $1
      `,
      values: [id],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError(
        'Pekerjaan tidak ditemukan',
      );
    }

    return result.rows[0];
  }

  async getJobsByCompanyId(companyId) {
  return this.getJobs({ companyId });
  }

  async getJobsByCategoryId(categoryId) {
  return this.getJobs({ categoryId });
  }
  async editJobById(id, {
    company_id,
    category_id,
    title,
    description,
    job_type,
    experience_level,
    location_type,
    location_city,
    salary_min,
    salary_max,
    is_salary_visible = false,
    status = 'open',
  }) {
    await this.getJobById(id);

    await this.verifyRelations(
      company_id,
      category_id,
    );

    const updatedAt = new Date().toISOString();

    const query = {
      text: `
        UPDATE jobs
        SET
          company_id = $1,
          category_id = $2,
          title = $3,
          description = $4,
          job_type = $5,
          experience_level = $6,
          location_type = $7,
          location_city = $8,
          salary_min = $9,
          salary_max = $10,
          is_salary_visible = $11,
          status = $12,
          updated_at = $13
        WHERE id = $14
        RETURNING id
      `,
      values: [
        company_id,
        category_id,
        title,
        description,
        job_type,
        experience_level,
        location_type,
        location_city ?? null,
        salary_min ?? null,
        salary_max ?? null,
        is_salary_visible,
        status,
        updatedAt,
        id,
      ],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError(
        'Pekerjaan gagal diperbarui. Id tidak ditemukan',
      );
    }
  }

  async deleteJobById(id) {
    const query = {
      text: `
        DELETE FROM jobs
        WHERE id = $1
        RETURNING id
      `,
      values: [id],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError(
        'Pekerjaan gagal dihapus. Id tidak ditemukan',
      );
    }
  }
}

export default new JobsService();
