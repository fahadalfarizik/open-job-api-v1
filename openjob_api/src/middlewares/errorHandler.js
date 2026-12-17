
import ClientError from '../exceptions/ClientError.js';

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // Penanganan error dari Client side (4xx)
  if (err instanceof ClientError) {
    return res.status(err.statusCode).json({
      status: 'failed',
      message: err.message,
    });
  }

  // Penanganan error validasi Joi/payload (400)
  if (err.isJoi) {
    return res.status(400).json({
      status: 'failed',
      message: err.details[0].message,
    });
  }

  // Server error (500)
  console.error(err);

  return res.status(500).json({
    status: 'error',
    message: 'Terjadi kesalahan pada server kami',
  });
};

export default errorHandler;
