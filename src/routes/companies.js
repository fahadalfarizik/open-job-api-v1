
import { Router } from 'express';
import CompaniesService from '../services/CompaniesService.js';
import CacheService from '../services/CacheService.js';
import validationHandler from '../middlewares/validationHandler.js';
import authHandler from '../middlewares/authHandler.js';
import { companyPayloadSchema } from '../validator/schemas.js';

import {
  invalidateJobRelatedCache,
} from '../utils/cacheInvalidation.js';

import {
  getCachedData,
  setCacheHeader,
} from '../utils/cacheHelper.js';

const router = Router();
const companiesService = new CompaniesService();

// POST /companies
router.post(
  '/',
  authHandler,
  validationHandler(companyPayloadSchema),
  async (req, res, next) => {
    try {
      const { name, location, description } = req.body;

      const companyId = await companiesService.addCompany({
        name,
        location,
        description,
      });

      await CacheService.delete(`companies:${companyId}`);

      return res.status(201).json({
        status: 'success',
        message: 'Perusahaan berhasil ditambahkan',
        data: {
          id: companyId,
        },
      });
    } catch (error) {
      return next(error);
    }
  },
);

// GET /companies
router.get('/', async (req, res, next) => {
  try {
    const companies = await companiesService.getCompanies();

    return res.status(200).json({
      status: 'success',
      data: {
        companies,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// GET /companies/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const { data: company, source } = await getCachedData(
      `companies:${id}`,
      () => companiesService.getCompanyById(id),
    );

    setCacheHeader(res, source);

    return res.status(200).json({
      status: 'success',
      data: company,
    });
  } catch (error) {
    return next(error);
  }
});

// PUT /companies/:id
router.put(
  '/:id',
  authHandler,
  validationHandler(companyPayloadSchema),
  async (req, res, next) => {
    try {
      const { id } = req.params;

      await companiesService.editCompanyById(id, req.body);

      await Promise.all([
        CacheService.delete(`companies:${id}`),
        invalidateJobRelatedCache(),
      ]);

      return res.status(200).json({
        status: 'success',
        message: 'Perusahaan berhasil diperbarui',
      });
    } catch (error) {
      return next(error);
    }
  },
);

// DELETE /companies/:id
router.delete('/:id', authHandler, async (req, res, next) => {
  try {
    const { id } = req.params;

    await companiesService.deleteCompanyById(id);

    await Promise.all([
      CacheService.delete(`companies:${id}`),
      invalidateJobRelatedCache(),
    ]);

    return res.status(200).json({
      status: 'success',
      message: 'Perusahaan berhasil dihapus',
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
