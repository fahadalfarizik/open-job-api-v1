import { Router } from 'express';
import CompaniesService from '../services/CompaniesService.js';
import validationHandler from '../middlewares/validationHandler.js';
import authHandler from '../middlewares/authHandler.js';
import { companyPayloadSchema } from '../validator/schemas.js';

const router = Router();
const companiesService = new CompaniesService();

// POST /companies - Tambah Perusahaan Baru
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

// GET /companies - Ambil Semua Daftar Perusahaan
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

// GET /companies/:id - Ambil Detail Perusahaan
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const company = await companiesService.getCompanyById(id);

    return res.status(200).json({
      status: 'success',
      data: company,
    });
  } catch (error) {
    return next(error);
  }
});

// PUT /companies/:id - Perbarui Perusahaan
router.put(
  '/:id',
  authHandler,
  validationHandler(companyPayloadSchema),
  async (req, res, next) => {
    try {
      const { id } = req.params;

      await companiesService.editCompanyById(id, req.body);

      return res.status(200).json({
        status: 'success',
        message: 'Perusahaan berhasil diperbarui',
      });
    } catch (error) {
      return next(error);
    }
  },
);

// DELETE /companies/:id - Hapus Perusahaan
router.delete('/:id', authHandler, async (req, res, next) => {
  try {
    const { id } = req.params;

    await companiesService.deleteCompanyById(id);

    return res.status(200).json({
      status: 'success',
      message: 'Perusahaan berhasil dihapus',
    });
  } catch (error) {
    return next(error);
  }
});

export default router;