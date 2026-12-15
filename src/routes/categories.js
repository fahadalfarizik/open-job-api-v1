
import { Router } from 'express';
import CategoriesService from '../services/CategoriesService.js';
import validationHandler from '../middlewares/validationHandler.js';
import authHandler from '../middlewares/authHandler.js';
import { categoryPayloadSchema } from '../validator/schemas.js';
import {
  invalidateBookmarksCache,
  invalidateJobRelatedCache,
} from '../utils/cacheInvalidation.js';

const router = Router();

// POST /categories
router.post(
  '/',
  authHandler,
  validationHandler(categoryPayloadSchema),
  async (req, res, next) => {
    try {
      const { name } = req.body;

      const categoryId = await CategoriesService.addCategory({
        name,
      });

      return res.status(201).json({
        status: 'success',
        message: 'Kategori berhasil ditambahkan',
        data: {
          id: categoryId,
        },
      });
    } catch (error) {
      return next(error);
    }
  }
);

// GET /categories
router.get('/', async (req, res, next) => {
  try {
    const categories = await CategoriesService.getCategories();

    return res.status(200).json({
      status: 'success',
      data: {
        categories,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// GET /categories/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await CategoriesService.getCategoryById(id);

    return res.status(200).json({
      status: 'success',
      data: category,
    });
  } catch (error) {
    return next(error);
  }
});

// PUT /categories/:id
router.put(
  '/:id',
  authHandler,
  validationHandler(categoryPayloadSchema),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { name } = req.body;

      await CategoriesService.editCategoryById(id, { name });

      await invalidateBookmarksCache();

      return res.status(200).json({
        status: 'success',
        message: 'Kategori berhasil diperbarui',
      });
    } catch (error) {
      return next(error);
    }
  }
);

// DELETE /categories/:id
router.delete('/:id', authHandler, async (req, res, next) => {
  try {
    const { id } = req.params;

    await CategoriesService.deleteCategoryById(id);

    await invalidateJobRelatedCache();

    return res.status(200).json({
      status: 'success',
      message: 'Kategori berhasil dihapus',
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
