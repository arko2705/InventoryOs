const { getRedis } = require('../config/redis');

const CACHE_TTL = 60; // seconds

const cacheGet = async (key) => {
  try {
    const redis = getRedis();
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  } catch {
    return null; // Redis is optional — gracefully degrade
  }
};

const cacheSet = async (key, value, ttl = CACHE_TTL) => {
  try {
    const redis = getRedis();
    await redis.set(key, JSON.stringify(value), 'EX', ttl);
  } catch {
    // silent fail
  }
};

const cacheDel = async (key) => {
  try {
    const redis = getRedis();
    await redis.del(key);
  } catch {
    // silent fail
  }
};

const cacheDelPattern = async (pattern) => {
  try {
    const redis = getRedis();
    const keys = await redis.keys(pattern);
    if (keys.length) await redis.del(...keys);
  } catch {
    // silent fail
  }
};

module.exports = { cacheGet, cacheSet, cacheDel, cacheDelPattern };
