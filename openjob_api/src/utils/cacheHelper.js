
import CacheService from '../services/CacheService.js';

export const getCachedData = async (key, fetchData) => {
  const cachedData = await CacheService.get(key);

  if (cachedData !== null) {
    return {
      data: cachedData,
      source: 'cache',
    };
  }

  const data = await fetchData();

  await CacheService.set(key, data, 3600);

  return {
    data,
    source: 'database',
  };
};

export const setCacheHeader = (res, source) => {
  res.setHeader('X-Data-Source', source);
};
