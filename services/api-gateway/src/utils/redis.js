const redis = require('redis');
const logger = require('./logger');

// Redis client configuration
const redisConfig = {
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  password: process.env.REDIS_PASSWORD,
  retry_strategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    logger.warn(`Redis connection attempt ${times}, retrying in ${delay}ms`);
    return delay;
  },
  connect_timeout: 60000,
  lazyConnect: true
};

// Create Redis client
const client = redis.createClient(redisConfig);

// Error handling
client.on('error', (err) => {
  logger.error('Redis Client Error:', err);
});

client.on('connect', () => {
  logger.info('Redis Client Connected');
});

client.on('ready', () => {
  logger.info('Redis Client Ready');
});

client.on('end', () => {
  logger.warn('Redis Client Connection Ended');
});

client.on('reconnecting', () => {
  logger.info('Redis Client Reconnecting');
});

// Connect to Redis
(async () => {
  try {
    await client.connect();
    logger.info('Successfully connected to Redis');
  } catch (error) {
    logger.error('Failed to connect to Redis:', error);
  }
})();

// Helper functions with error handling
const redisOperations = {
  async get(key) {
    try {
      return await client.get(key);
    } catch (error) {
      logger.error('Redis GET error:', { key, error: error.message });
      return null;
    }
  },

  async set(key, value, options = {}) {
    try {
      return await client.set(key, value, options);
    } catch (error) {
      logger.error('Redis SET error:', { key, error: error.message });
      return null;
    }
  },

  async setex(key, seconds, value) {
    try {
      return await client.setEx(key, seconds, value);
    } catch (error) {
      logger.error('Redis SETEX error:', { key, error: error.message });
      return null;
    }
  },

  async del(key) {
    try {
      return await client.del(key);
    } catch (error) {
      logger.error('Redis DEL error:', { key, error: error.message });
      return 0;
    }
  },

  async incr(key) {
    try {
      return await client.incr(key);
    } catch (error) {
      logger.error('Redis INCR error:', { key, error: error.message });
      return 0;
    }
  },

  async decr(key) {
    try {
      return await client.decr(key);
    } catch (error) {
      logger.error('Redis DECR error:', { key, error: error.message });
      return 0;
    }
  },

  async expire(key, seconds) {
    try {
      return await client.expire(key, seconds);
    } catch (error) {
      logger.error('Redis EXPIRE error:', { key, error: error.message });
      return false;
    }
  },

  async pexpire(key, milliseconds) {
    try {
      return await client.pExpire(key, milliseconds);
    } catch (error) {
      logger.error('Redis PEXPIRE error:', { key, error: error.message });
      return false;
    }
  },

  async ttl(key) {
    try {
      return await client.ttl(key);
    } catch (error) {
      logger.error('Redis TTL error:', { key, error: error.message });
      return -1;
    }
  },

  async pttl(key) {
    try {
      return await client.pTTL(key);
    } catch (error) {
      logger.error('Redis PTTL error:', { key, error: error.message });
      return -1;
    }
  },

  async exists(key) {
    try {
      return await client.exists(key);
    } catch (error) {
      logger.error('Redis EXISTS error:', { key, error: error.message });
      return 0;
    }
  },

  async ping() {
    try {
      return await client.ping();
    } catch (error) {
      logger.error('Redis PING error:', error.message);
      throw error;
    }
  },

  async hset(key, field, value) {
    try {
      return await client.hSet(key, field, value);
    } catch (error) {
      logger.error('Redis HSET error:', { key, field, error: error.message });
      return 0;
    }
  },

  async hget(key, field) {
    try {
      return await client.hGet(key, field);
    } catch (error) {
      logger.error('Redis HGET error:', { key, field, error: error.message });
      return null;
    }
  },

  async hgetall(key) {
    try {
      return await client.hGetAll(key);
    } catch (error) {
      logger.error('Redis HGETALL error:', { key, error: error.message });
      return {};
    }
  },

  async hdel(key, field) {
    try {
      return await client.hDel(key, field);
    } catch (error) {
      logger.error('Redis HDEL error:', { key, field, error: error.message });
      return 0;
    }
  },

  async sadd(key, member) {
    try {
      return await client.sAdd(key, member);
    } catch (error) {
      logger.error('Redis SADD error:', { key, member, error: error.message });
      return 0;
    }
  },

  async srem(key, member) {
    try {
      return await client.sRem(key, member);
    } catch (error) {
      logger.error('Redis SREM error:', { key, member, error: error.message });
      return 0;
    }
  },

  async sismember(key, member) {
    try {
      return await client.sIsMember(key, member);
    } catch (error) {
      logger.error('Redis SISMEMBER error:', { key, member, error: error.message });
      return false;
    }
  },

  async smembers(key) {
    try {
      return await client.sMembers(key);
    } catch (error) {
      logger.error('Redis SMEMBERS error:', { key, error: error.message });
      return [];
    }
  }
};

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Closing Redis connection...');
  await client.disconnect();
});

process.on('SIGTERM', async () => {
  logger.info('Closing Redis connection...');
  await client.disconnect();
});

module.exports = redisOperations;