
import express from 'express';

import authHandler from '../middlewares/authHandler.js';
import uploadHandler from '../middlewares/uploadHandler.js';

import DocumentsService from '../services/DocumentsService.js';
import NotFoundError from '../exceptions/NotFoundError.js';

const router = express.Router();

// POST /documents
router.post(
  '/',
  authHandler,
  uploadHandler,
  async (req, res, next) => {
    try {
      const { id: userId } = req.user;

      const document = await DocumentsService.addDocument(
        userId,
        req.file
      );

      return res.status(201).json({
        status: 'success',
        message: 'Document uploaded successfully',
        data: document,
      });
    } catch (error) {
      return next(error);
    }
  }
);

// GET /documents
router.get(
  '/',
  async (req, res, next) => {
    try {
      const documents = await DocumentsService.getDocuments();

      return res.status(200).json({
        status: 'success',
        data: {
          documents,
        },
      });
    } catch (error) {
      return next(error);
    }
  }
);

// GET /documents/:id
router.get(
  '/:id',
  async (req, res, next) => {
    try {
      const { id } = req.params;

      const document = await DocumentsService.getDocumentById(id);

      const filePath = DocumentsService.getDocumentPath(
        document.filename
      );

      res.setHeader(
        'Content-Type',
        'application/pdf'
      );

      res.setHeader(
        'Content-Disposition',
        'inline; filename="document.pdf"'
      );

      res.setHeader(
        'Cache-Control',
        'private, no-store'
      );

      res.setHeader(
        'X-Content-Type-Options',
        'nosniff'
      );

      return res.sendFile(filePath, (error) => {
        if (!error) {
          return;
        }

        if (res.headersSent) {
          return next(error);
        }

        res.removeHeader('Content-Type');
        res.removeHeader('Content-Disposition');

        if (
          error.code === 'ENOENT' ||
          error.status === 404
        ) {
          return next(
            new NotFoundError('Document file not found')
          );
        }

        return next(error);
      });
    } catch (error) {
      return next(error);
    }
  }
);

// DELETE /documents/:id
router.delete(
  '/:id',
  authHandler,
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { id: userId } = req.user;

      await DocumentsService.deleteDocument(
        id,
        userId
      );

      return res.status(200).json({
        status: 'success',
        message: 'Document deleted successfully',
      });
    } catch (error) {
      return next(error);
    }
  }
);

export default router;
