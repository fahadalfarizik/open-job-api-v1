
import 'dotenv/config';
import { createClient } from 'redis';

class CacheService {
  constructor() {
    this._client = createClient({
      socket: {
        host: process.env.REDIS_HOST || '127.0.0.1',
        port: Number(process.env.REDIS_PORT || 6379),
        connectTimeout: 5000,
        reconnectStrategy: (retries) => {
          if (retries >= 5) {
            return new Error('Redis connection failed');
          }

          return Math.min(retries * 200, 2000);
        },
      },
      disableOfflineQueue: true,
    });

    this._client.on('error', (error) => {
      console.error('Redis error:', error.message);
    });
  }

  async connect() {
    if (!this._client.isOpen) {
      await this._client.connect();
    }
  }

  async ping() {
    return this._client.ping();
  }

  async get(key) {
    const value = await this._client.get(key);

    if (value === null) {
      return null;
    }

    return JSON.parse(value);
  }

  async set(key, value, expirationInSeconds = 3600) {
    await this._client.set(
      key,
      JSON.stringify(value),
      {
        EX: expirationInSeconds,
      }
    );
  }

  async delete(key) {
    await this._client.del(key);
  }
  async deleteByPattern(pattern) {
    for await (const key of this._client.scanIterator({
      MATCH: pattern,
      COUNT: 100,
    })) {
      await this._client.del(key);
    }
  }

  async disconnect() {
    if (this._client.isOpen) {
      await this._client.quit();
    }
  }
}

export default new CacheService();
