
import { Router } from 'express';
import BookmarksService from '../services/BookmarksService.js';
import authHandler from '../middlewares/authHandler.js';

import {
  getCachedData,
  setCacheHeader,
} from '../utils/cacheHelper.js';

const router = Router();

// GET /bookmarks
router.get('/', authHandler, async (req, res, next) => {
  try {
    const { id: userId } = req.user;

    const { data: bookmarks, source } =
      await getCachedData(
        `bookmarks:${userId}`,
        () => BookmarksService.getBookmarksByUserId(userId),
      );

    setCacheHeader(res, source);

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
