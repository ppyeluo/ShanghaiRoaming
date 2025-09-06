// 改用 ioredis 的版本 (utils/redisUtils.js)
const Redis = require('ioredis');
const { REDIS_CONFIG } = require('../db/redis');

class RedisClient {
  constructor() {
    this.client = new Redis(REDIS_CONFIG); // ioredis 连接方式
    this.client.on('error', (err) => console.error('Redis Client Error', err));
  }

  async set(key, value, ttl) {
    if (ttl) {
      await this.client.setex(key, ttl, value);
    } else {
      await this.client.set(key, value);
    }
  }

  async get(key) {
    return await this.client.get(key);
  }

  async del(key) {
    return await this.client.del(key);
  }

  async disconnect() {
    await this.client.quit();
  }
}

const redisClient = new RedisClient();
module.exports = redisClient;