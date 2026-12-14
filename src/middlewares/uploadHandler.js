
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';

import storageConfig from '../config/storage.js';
import InvariantError from '../exceptions/InvariantError.js';

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, storageConfig.documentsDirectory);
  },

  filename: (req, file, callback) => {
    const filename = `${randomUUID()}.pdf`;

    callback(null, filename);
  },
});

const fileFilter = (req, file, callback) => {
  if (file.mimetype !== storageConfig.allowedMimeType) {
    return callback(
      new InvariantError(
        'File is required and must be a PDF document'
      )
    );
  }

  return callback(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: storageConfig.maxFileSize,
    files: 1,
  },
});

const uploadHandler = (req, res, next) => {
  upload.single('document')(req, res, async (error) => {
    if (error) {
      if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
          return next(
            new InvariantError(
              'File size must not exceed 5 MB'
            )
          );
        }

        return next(
          new InvariantError(error.message)
        );
      }

      return next(error);
    }

    if (!req.file) {
      return next(
        new InvariantError('File is required')
      );
    }

    if (req.file.size === 0) {
      try {
        await unlink(req.file.path);
      } catch (cleanupError) {
        console.error(cleanupError);
      }

      return next(
        new InvariantError('PDF file must not be empty')
      );
    }

    return next();
  });
};

export default uploadHandler;
