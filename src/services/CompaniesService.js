import { nanoid } from 'nanoid';
import pool from '../config/database.js';
import InvariantError from '../exceptions/InvariantError.js';
import NotFoundError from '../exceptions/NotFoundError.js';

class CompaniesService {
  constructor() {
    this._pool = pool;
  }

  async addCompany({ name, location, email, description }) {
    const id = `company-${nanoid(16)}`;
    const createdAt = new Date().toISOString();
    const updatedAt = createdAt;

    const query = {
      text: 'INSERT INTO companies(id, name, location, email, description, created_at, updated_at) VALUES($1, $2, $3, $4, $5, $6, $7) RETURNING id',
      values: [id, name, location, email, description, createdAt, updatedAt],
    };

    const result = await this._pool.query(query);

    if (!result.rows[0].id) {
      throw new InvariantError('Perusahaan gagal ditambahkan');
    }

    return result.rows[0].id;
  }

  async getCompanies() {
    const result = await this._pool.query('SELECT id, name, location, email, description FROM companies');
    return result.rows;
  }

  async getCompanyById(id) {
    const query = {
      text: 'SELECT id, name, location, email, description, created_at, updated_at FROM companies WHERE id = $1',
      values: [id],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError('Perusahaan tidak ditemukan');
    }

    return result.rows[0];
  }

  async editCompanyById(id, { name, location, email, description }) {
    const updatedAt = new Date().toISOString();
    const query = {
      text: 'UPDATE companies SET name = $1, location = $2, email = $3, description = $4, updated_at = $5 WHERE id = $6 RETURNING id',
      values: [name, location, email, description, updatedAt, id],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError('Gagal memperbarui perusahaan. Id tidak ditemukan');
    }
  }

  async deleteCompanyById(id) {
    const query = {
      text: 'DELETE FROM companies WHERE id = $1 RETURNING id',
      values: [id],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError('Perusahaan gagal dihapus. Id tidak ditemukan');
    }
  }
}

export default new CompaniesService();