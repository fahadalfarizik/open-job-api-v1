import { Router } from 'express';
import BookmarksService from '../services/BookmarksService.js';
import validationHandler from '../middlewares/validationHandler.js';
import authHandler from '../middlewares/authHandler.js';
import { bookmarkPayloadSchema } from '../validator/schemas.js';

const router = Router();

// POST /bookmarks - Menambahkan Bookmark Pekerjaan
router.post('/', authHandler, validationHandler(bookmarkPayloadSchema), async (req, res, next) => {
  try {
    const { id: userId } = req.user;
    const { jobId } = req.body;
    const bookmarkId = await BookmarksService.addBookmark(userId, jobId);

    return res.status(201).json({
      status: 'success',
      message: 'Bookmark berhasil ditambahkan',
      data: {
        bookmarkId,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// GET /bookmarks - Mengambil Daftar Bookmark User
router.get('/', authHandler, async (req, res, next) => {
  try {
    const { id: userId } = req.user;
    const bookmarks = await BookmarksService.getBookmarksByUserId(userId);

    return res.status(200).json({
      status: 'success',
      data: {
        bookmarks,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// DELETE /bookmarks/:jobId - Menghapus Bookmark Pekerjaan berdasarkan Job ID
router.delete('/:jobId', authHandler, async (req, res, next) => {
  try {
    const { id: userId } = req.user;
    const { jobId } = req.params;
    await BookmarksService.deleteBookmark(userId, jobId);

    return res.status(200).json({
      status: 'success',
      message: 'Bookmark berhasil dihapus',
    });
  } catch (error) {
    return next(error);
  }
});

export default router;