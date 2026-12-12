import { Router } from 'express';
import BookmarksService from '../services/BookmarksService.js';
import authHandler from '../middlewares/authHandler.js';

const router = Router();

// GET /bookmarks
router.get('/', authHandler, async (req, res, next) => {
  try {
    const { id: userId } = req.user;

    const bookmarks =
      await BookmarksService.getBookmarksByUserId(userId);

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

export default router;