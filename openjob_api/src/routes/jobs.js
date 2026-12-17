
import { Router } from 'express';
import JobsService from '../services/JobsService.js';
import validationHandler from '../middlewares/validationHandler.js';
import authHandler from '../middlewares/authHandler.js';
import InvariantError from '../exceptions/InvariantError.js';
import BookmarksService from '../services/BookmarksService.js';

import {
  invalidateJobRelatedCache,
} from '../utils/cacheInvalidation.js';

import {
  jobPayloadSchema,
  jobQuerySchema,
} from '../validator/schemas.js';

const router = Router();

// POST /jobs
router.post(
  '/',
  authHandler,
  validationHandler(jobPayloadSchema),
  async (req, res, next) => {
    try {
      const jobId = await JobsService.addJob(req.body, req.user.id);

      return res.status(201).json({
        status: 'success',
        message: 'Pekerjaan berhasil ditambahkan',
        data: {
          id: jobId,
        },
      });
    } catch (error) {
      return next(error);
    }
  },
);

// GET /jobs
router.get('/', async (req, res, next) => {
  try {
    const { error, value } = jobQuerySchema.validate(
      req.query,
      {
        abortEarly: false,
        allowUnknown: false,
      },
    );

    if (error) {
      throw new InvariantError(error.message);
    }

    const jobs = await JobsService.getJobs({
      title: value.title,
      companyName: value['company-name'],
    });

    return res.status(200).json({
      status: 'success',
      data: {
        jobs,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// GET /jobs/company/:companyId
router.get('/company/:companyId', async (req, res, next) => {
  try {
    const { companyId } = req.params;

    const jobs = await JobsService.getJobsByCompanyId(
      companyId,
    );

    return res.status(200).json({
      status: 'success',
      data: {
        jobs,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// GET /jobs/category/:categoryId
router.get('/category/:categoryId', async (req, res, next) => {
  try {
    const { categoryId } = req.params;

    const jobs = await JobsService.getJobsByCategoryId(
      categoryId,
    );

    return res.status(200).json({
      status: 'success',
      data: {
        jobs,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// GET /jobs/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const job = await JobsService.getJobById(id);

    return res.status(200).json({
      status: 'success',
      data: job,
    });
  } catch (error) {
    return next(error);
  }
});

// PUT /jobs/:id
router.put(
  '/:id',
  authHandler,
  validationHandler(jobPayloadSchema),
  async (req, res, next) => {
    try {
      const { id } = req.params;

      await JobsService.editJobById(id, req.body);

      await invalidateJobRelatedCache();

      return res.status(200).json({
        status: 'success',
        message: 'Pekerjaan berhasil diperbarui',
      });
    } catch (error) {
      return next(error);
    }
  },
);

// DELETE /jobs/:id
router.delete('/:id', authHandler, async (req, res, next) => {
  try {
    const { id } = req.params;

    await JobsService.deleteJobById(id);

    await invalidateJobRelatedCache();

    return res.status(200).json({
      status: 'success',
      message: 'Pekerjaan berhasil dihapus',
    });
  } catch (error) {
    return next(error);
  }
});
// POST /jobs/:jobId/bookmark
router.post('/:jobId/bookmark', authHandler, async (req, res, next) => {
  try {
    const { id: userId } = req.user;
    const { jobId } = req.params;

    const bookmarkId =
      await BookmarksService.addBookmark(userId, jobId);

    return res.status(201).json({
      status: 'success',
      message: 'Bookmark berhasil ditambahkan',
      data: {
        id: bookmarkId,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// GET /jobs/:jobId/bookmark/:bookmarkId
router.get('/:jobId/bookmark/:bookmarkId', authHandler, async (req, res, next) => {
  try {
    const { id: userId } = req.user;
    const { jobId, bookmarkId } = req.params;

    const bookmark =
      await BookmarksService.getBookmarkById(
        bookmarkId,
        userId,
        jobId
      );

    return res.status(200).json({
      status: 'success',
      data: bookmark,
    });
  } catch (error) {
    return next(error);
  }
});

// DELETE /jobs/:jobId/bookmark
router.delete('/:jobId/bookmark', authHandler, async (req, res, next) => {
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
