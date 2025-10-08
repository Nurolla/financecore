const rateLimit = require('express-rate-limit');
const redis = require('../utils/redis');
const logger = require('../utils/logger');

// Redis store for rate limiting
class RedisStore {
  constructor() {
    this.client = redis;
  }

  async incr(key) {
    try {
      const current = await this.client.incr(key);
      if (current === 1) {
        // Set expiration on first request
        await this.client.expire(key, 900); // 15 minutes
      }
      return { totalHits: current, resetTime: new Date(Date.now() + 900000) };
    } catch (error) {
      logger.error('Redis rate limit error:', error);
      // Fallback to memory-based counting in case Redis is down
      throw error;
    }
  }

  async decrement(key) {
    try {
      return await this.client.decr(key);
    } catch (error) {
      logger.error('Redis rate limit decrement error:', error);
      return 0;
    }
  }

  async resetKey(key) {
    try {
      return await this.client.del(key);
    } catch (error) {
      logger.error('Redis rate limit reset error:', error);
      return 0;
    }
  }
}

// Different rate limits for different endpoints
const rateLimits = {
  // Authentication endpoints - more restrictive
  auth: rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 attempts per window
    message: {
      error: 'Too many authentication attempts',
      message: 'Please try again later',
      retryAfter: '15 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false,
    store: new RedisStore(),
    keyGenerator: (req) => {
      return `auth_rate_limit:${req.ip}:${req.path}`;
    },
    onLimitReached: (req, res, options) => {
      logger.warn('Auth rate limit exceeded:', {
        ip: req.ip,
        path: req.path,
        userAgent: req.get('User-Agent')
      });
    }
  }),

  // General API endpoints
  api: rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // 100 requests per window
    message: {
      error: 'Too many requests',
      message: 'Rate limit exceeded',
      retryAfter: '15 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false,
    store: new RedisStore(),
    keyGenerator: (req) => {
      // Use user ID if authenticated, otherwise IP
      const identifier = req.user?.id || req.ip;
      return `api_rate_limit:${identifier}`;
    },
    skip: (req) => {
      // Skip rate limiting for health checks and metrics
      return req.path === '/health' || req.path === '/ready' || req.path === '/metrics';
    }
  }),

  // Transaction endpoints - more restrictive for financial operations
  transaction: rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 10, // 10 transactions per minute
    message: {
      error: 'Too many transaction requests',
      message: 'Please wait before making another transaction',
      retryAfter: '1 minute'
    },
    standardHeaders: true,
    legacyHeaders: false,
    store: new RedisStore(),
    keyGenerator: (req) => {
      return `transaction_rate_limit:${req.user?.id || req.ip}`;
    },
    onLimitReached: (req, res, options) => {
      logger.warn('Transaction rate limit exceeded:', {
        userId: req.user?.id,
        ip: req.ip,
        path: req.path
      });
    }
  }),

  // Payment endpoints - very restrictive
  payment: rateLimit({
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 3, // 3 payment attempts per 5 minutes
    message: {
      error: 'Too many payment requests',
      message: 'Please wait before making another payment',
      retryAfter: '5 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false,
    store: new RedisStore(),
    keyGenerator: (req) => {
      return `payment_rate_limit:${req.user?.id || req.ip}`;
    },
    onLimitReached: (req, res, options) => {
      logger.error('Payment rate limit exceeded:', {
        userId: req.user?.id,
        ip: req.ip,
        path: req.path,
        userAgent: req.get('User-Agent')
      });
    }
  }),

  // Admin endpoints - moderate restrictions
  admin: rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 50, // 50 requests per window
    message: {
      error: 'Too many admin requests',
      message: 'Rate limit exceeded for admin operations',
      retryAfter: '15 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false,
    store: new RedisStore(),
    keyGenerator: (req) => {
      return `admin_rate_limit:${req.user?.id || req.ip}`;
    }
  })
};

// Enhanced rate limiter that applies different limits based on endpoint
const smartRateLimiter = (req, res, next) => {
  const path = req.path.toLowerCase();
  
  // Determine which rate limit to apply
  if (path.includes('/auth/')) {
    return rateLimits.auth(req, res, next);
  } else if (path.includes('/transaction')) {
    return rateLimits.transaction(req, res, next);
  } else if (path.includes('/payment')) {
    return rateLimits.payment(req, res, next);
  } else if (path.includes('/admin/')) {
    return rateLimits.admin(req, res, next);
  } else {
    return rateLimits.api(req, res, next);
  }
};

// Burst protection - additional layer for suspicious activity
const burstProtection = rateLimit({
  windowMs: 1000, // 1 second
  max: 10, // 10 requests per second
  message: {
    error: 'Request burst detected',
    message: 'Too many requests in a short time',
    retryAfter: '1 second'
  },
  standardHeaders: false,
  legacyHeaders: false,
  store: new RedisStore(),
  keyGenerator: (req) => {
    return `burst_protection:${req.ip}`;
  },
  skip: (req) => {
    // Skip for WebSocket connections and health checks
    return req.headers.upgrade === 'websocket' || 
           req.path === '/health' || 
           req.path === '/ready' || 
           req.path === '/metrics';
  }
});

// IP-based blocking for malicious actors
const ipBlocking = async (req, res, next) => {
  try {
    const blockedKey = `blocked_ip:${req.ip}`;
    const isBlocked = await redis.get(blockedKey);
    
    if (isBlocked) {
      logger.warn('Blocked IP attempted access:', {
        ip: req.ip,
        path: req.path,
        userAgent: req.get('User-Agent')
      });
      
      return res.status(403).json({
        error: 'Access denied',
        message: 'Your IP address has been temporarily blocked',
        code: 'IP_BLOCKED'
      });
    }
    
    next();
  } catch (error) {
    logger.error('IP blocking check failed:', error);
    // Continue on error to avoid blocking legitimate users
    next();
  }
};

// Suspicious activity detection
const suspiciousActivityDetection = async (req, res, next) => {
  try {
    const suspiciousPatterns = [
      // SQL injection patterns
      /(\b(union|select|insert|update|delete|drop|create|alter)\b)/i,
      // XSS patterns
      /<script|javascript:|on\w+\s*=/i,
      // Path traversal
      /\.\./,
      // Command injection
      /[;&|`$()]/
    ];
    
    const requestData = JSON.stringify({
      path: req.path,
      query: req.query,
      body: req.body,
      headers: req.headers
    });
    
    const isSuspicious = suspiciousPatterns.some(pattern => 
      pattern.test(requestData)
    );
    
    if (isSuspicious) {
      logger.error('Suspicious activity detected:', {
        ip: req.ip,
        path: req.path,
        userAgent: req.get('User-Agent'),
        suspiciousData: requestData.substring(0, 500) // Limit log size
      });
      
      // Increment suspicious activity counter
      const suspiciousKey = `suspicious:${req.ip}`;
      const count = await redis.incr(suspiciousKey);
      await redis.expire(suspiciousKey, 3600); // 1 hour
      
      // Block IP after 3 suspicious requests
      if (count >= 3) {
        await redis.setex(`blocked_ip:${req.ip}`, 7200, 'suspicious_activity'); // 2 hours
        logger.error('IP blocked due to suspicious activity:', { ip: req.ip, count });
      }
      
      return res.status(400).json({
        error: 'Bad request',
        message: 'Request contains invalid data',
        code: 'INVALID_REQUEST'
      });
    }
    
    next();
  } catch (error) {
    logger.error('Suspicious activity detection failed:', error);
    next();
  }
};

// User-based rate limiting with different tiers
const userTierRateLimit = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      return next();
    }
    
    // Get user tier from cache or default to 'basic'
    const userTier = await redis.get(`user:tier:${req.user.id}`) || 'basic';
    
    // Rate limits based on user tier
    const tierLimits = {
      basic: { windowMs: 15 * 60 * 1000, max: 50 },
      premium: { windowMs: 15 * 60 * 1000, max: 200 },
      enterprise: { windowMs: 15 * 60 * 1000, max: 1000 }
    };
    
    const limits = tierLimits[userTier] || tierLimits.basic;
    const key = `user_tier_limit:${req.user.id}`;
    
    const current = await redis.incr(key);
    if (current === 1) {
      await redis.pexpire(key, limits.windowMs);
    }
    
    if (current > limits.max) {
      const ttl = await redis.pttl(key);
      
      res.set({
        'X-RateLimit-Limit': limits.max,
        'X-RateLimit-Remaining': 0,
        'X-RateLimit-Reset': new Date(Date.now() + ttl)
      });
      
      return res.status(429).json({
        error: 'Rate limit exceeded',
        message: `Tier ${userTier} limit exceeded`,
        retryAfter: Math.ceil(ttl / 1000),
        tier: userTier,
        limit: limits.max
      });
    }
    
    // Add rate limit headers
    const remaining = Math.max(0, limits.max - current);
    const ttl = await redis.pttl(key);
    
    res.set({
      'X-RateLimit-Limit': limits.max,
      'X-RateLimit-Remaining': remaining,
      'X-RateLimit-Reset': new Date(Date.now() + ttl),
      'X-RateLimit-Tier': userTier
    });
    
    next();
  } catch (error) {
    logger.error('User tier rate limiting failed:', error);
    next();
  }
};

// Combined middleware that applies multiple rate limiting strategies
const combinedRateLimiter = [
  ipBlocking,
  suspiciousActivityDetection,
  burstProtection,
  smartRateLimiter,
  userTierRateLimit
];

module.exports = combinedRateLimiter;