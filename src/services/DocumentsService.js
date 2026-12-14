
import path from 'node:path';
import { open, unlink } from 'node:fs/promises';
import { nanoid } from 'nanoid';

import pool from '../config/database.js';
import storageConfig from '../config/storage.js';

import InvariantError from '../exceptions/InvariantError.js';
import NotFoundError from '../exceptions/NotFoundError.js';

class DocumentsService {
  constructor() {
    this._pool = pool;
  }

  async _verifyPdfFile(filePath) {
    const file = await open(filePath, 'r');

    try {
      const buffer = Buffer.alloc(5);

      const { bytesRead } = await file.read(
        buffer,
        0,
        buffer.length,
        0
      );

      if (
        bytesRead !== 5 ||
        buffer.toString('ascii') !== '%PDF-'
      ) {
        throw new InvariantError(
          'File must be a valid PDF document'
        );
      }
    } finally {
      await file.close();
    }
  }

  async _removeFile(filePath) {
    try {
      await unlink(filePath);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
  }

  async addDocument(userId, file) {
    const id = `document-${nanoid(16)}`;

    try {
      await this._verifyPdfFile(file.path);

      const query = {
        text: `
          INSERT INTO documents (
            id,
            user_id,
            filename,
            original_name,
            mime_type,
            size
          )
          VALUES ($1, $2, $3, $4, $5, $6)
          RETURNING
            id,
            filename,
            original_name,
            size
        `,
        values: [
          id,
          userId,
          file.filename,
          file.originalname,
          file.mimetype,
          file.size,
        ],
      };

      const result = await this._pool.query(query);
      const document = result.rows[0];

      return {
        documentId: document.id,
        filename: document.filename,
        originalName: document.original_name,
        size: document.size,
      };
    } catch (error) {
      try {
        await this._removeFile(file.path);
      } catch (cleanupError) {
        console.error(cleanupError);
      }

      throw error;
    }
  }

  async getDocuments() {
    const query = {
      text: `
        SELECT
          id,
          filename,
          original_name AS "originalName",
          mime_type AS "mimeType",
          size,
          created_at AS "createdAt"
        FROM documents
        ORDER BY created_at DESC
      `,
    };

    const result = await this._pool.query(query);

    return result.rows;
  }

  async getDocumentById(id) {
    const query = {
      text: `
        SELECT
          id,
          filename,
          original_name,
          mime_type,
          size,
          created_at
        FROM documents
        WHERE id = $1
      `,
      values: [id],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError(
        'Document not found'
      );
    }

    return result.rows[0];
  }

  getDocumentPath(filename) {
    return path.join(
      storageConfig.documentsDirectory,
      path.basename(filename)
    );
  }

  async deleteDocument(id, userId) {
    const query = {
      text: `
        DELETE FROM documents
        WHERE id = $1 AND user_id = $2
        RETURNING filename
      `,
      values: [id, userId],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError(
        'Document not found'
      );
    }

    const filePath = this.getDocumentPath(
      result.rows[0].filename
    );

    await this._removeFile(filePath);
  }
}

export default new DocumentsService();
