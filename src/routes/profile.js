
import { Router } from 'express';
import UsersService from '../services/UsersService.js';
import ApplicationsService from '../services/ApplicationsService.js';
import BookmarksService from '../services/BookmarksService.js';
import authHandler from '../middlewares/authHandler.js';

const router = Router();

// GET /profile - Mengambil profil pengguna
router.get('/', authHandler, async (req, res, next) => {
  try {
    const { id: userId } = req.user;

    const user = await UsersService.getUserById(userId);

    return res.status(200).json({
      status: 'success',
      data: user,
    });
  } catch (error) {
    return next(error);
  }
});

// GET /profile/applications - Mengambil lamaran pengguna
router.get('/applications', authHandler, async (req, res, next) => {
  try {
    const { id: userId } = req.user;

    const applications =
      await ApplicationsService.getProfileApplicationsByUserId(userId);

    return res.status(200).json({
      status: 'success',
      data: {
        applications,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// GET /profile/bookmarks - Mengambil bookmark pengguna
router.get('/bookmarks', authHandler, async (req, res, next) => {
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
