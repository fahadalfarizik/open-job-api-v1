
import 'dotenv/config';
import express from 'express';
import errorHandler from './middlewares/errorHandler.js';

import CacheService from './services/CacheService.js';
import ProducerService from './services/ProducerService.js';

import usersRoutes from './routes/users.js';
import authenticationsRoutes from './routes/authentications.js';
import profileRoutes from './routes/profile.js';
import companiesRoutes from './routes/companies.js';
import categoriesRoutes from './routes/categories.js';
import jobsRoutes from './routes/jobs.js';
import applicationsRoutes from './routes/applications.js';
import bookmarksRoutes from './routes/bookmarks.js';
import documentsRoutes from './routes/documents.js';

const app = express();

app.use(express.json());

// Registrasi Rute API
app.use('/users', usersRoutes);
app.use('/authentications', authenticationsRoutes);
app.use('/profile', profileRoutes);
app.use('/companies', companiesRoutes);
app.use('/categories', categoriesRoutes);
app.use('/jobs', jobsRoutes);
app.use('/applications', applicationsRoutes);
app.use('/bookmarks', bookmarksRoutes);
app.use('/documents', documentsRoutes);

// Global Error Handler Middleware
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await CacheService.connect();

    console.log('Redis connected successfully');

    await ProducerService.connect();

    console.log('RabbitMQ connected successfully');

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();

export default app;
