import CacheService from '../services/CacheService.js';

export const invalidateApplicationsCache = async () => {
  await CacheService.deleteByPattern('applications:*');
};

export const invalidateBookmarksCache = async () => {
  await CacheService.deleteByPattern('bookmarks:*');
};

export const invalidateJobRelatedCache = async () => {
  await Promise.all([
    invalidateApplicationsCache(),
    invalidateBookmarksCache(),
  ]);
};