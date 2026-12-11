import { nanoid } from 'nanoid';
import pool from '../config/database.js';
import InvariantError from '../exceptions/InvariantError.js';
import NotFoundError from '../exceptions/NotFoundError.js';

class CompaniesService {
  constructor() {
    this._pool = pool;
  }

  async addCompany({ name, location, description }) {
    const id = `company-${nanoid(16)}`;
    const createdAt = new Date().toISOString();
    const updatedAt = createdAt;

    const query = {
      text: `INSERT INTO companies
        (id, name, location, description, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id`,
      values: [
        id,
        name,
        location,
        description ?? null,
        createdAt,
        updatedAt,
      ],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new InvariantError('Perusahaan gagal ditambahkan');
    }

    return result.rows[0].id;
  }

  async getCompanies() {
    const query = {
      text: `SELECT id, name, location, description,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
        FROM companies`,
    };

    const result = await this._pool.query(query);

    return result.rows;
  }

  async getCompanyById(id) {
    const query = {
      text: `SELECT id, name, location, description,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
        FROM companies
        WHERE id = $1`,
      values: [id],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError('Perusahaan tidak ditemukan');
    }

    return result.rows[0];
  }

  async editCompanyById(id, { name, location, description }) {
    const updatedAt = new Date().toISOString();

    const query = {
      text: `UPDATE companies
        SET name = $1,
            location = $2,
            description = $3,
            updated_at = $4
        WHERE id = $5
        RETURNING id`,
      values: [
        name,
        location,
        description ?? null,
        updatedAt,
        id,
      ],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError('Perusahaan tidak ditemukan');
    }
  }

  async deleteCompanyById(id) {
    const query = {
      text: 'DELETE FROM companies WHERE id = $1 RETURNING id',
      values: [id],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError('Perusahaan tidak ditemukan');
    }
  }
}

export default CompaniesService;