const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const { authenticate, authorize, requirePermissions } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// Service URLs from environment variables
const services = {
  auth: process.env.AUTH_SERVICE_URL || 'http://auth-service:8080',
  user: process.env.USER_SERVICE_URL || 'http://user-service:8081',
  account: process.env.ACCOUNT_SERVICE_URL || 'http://account-service:8082',
  transaction: process.env.TRANSACTION_SERVICE_URL || 'http://transaction-service:8083',
  payment: process.env.PAYMENT_SERVICE_URL || 'http://payment-service:8084',
  notification: process.env.NOTIFICATION_SERVICE_URL || 'http://notification-service:8085',
  audit: process.env.AUDIT_SERVICE_URL || 'http://audit-service:8086',
  analytics: process.env.ANALYTICS_SERVICE_URL || 'http://analytics-service:8087'
};

// Common proxy options
const createProxyOptions = (target, pathRewrite = {}) => ({
  target,
  changeOrigin: true,
  pathRewrite,
  timeout: 30000,
  proxyTimeout: 30000,
  onError: (err, req, res) => {
    logger.error('Proxy error:', {
      error: err.message,
      target,
      path: req.path,
      method: req.method
    });
    
    res.status(503).json({
      error: 'Service unavailable',
      message: 'The requested service is temporarily unavailable',
      service: target,
      timestamp: new Date().toISOString()
    });
  },
  onProxyReq: (proxyReq, req, res) => {
    // Add user context headers for downstream services
    if (req.user) {
      proxyReq.setHeader('X-User-ID', req.user.id);
      proxyReq.setHeader('X-User-Email', req.user.email);
      proxyReq.setHeader('X-User-Roles', JSON.stringify(req.user.roles));
      proxyReq.setHeader('X-User-Permissions', JSON.stringify(req.user.permissions));
    }
    
    // Add request ID for tracing
    proxyReq.setHeader('X-Request-ID', req.id || require('uuid').v4());
    
    // Add original IP
    proxyReq.setHeader('X-Original-IP', req.ip);
    
    // Forward authorization header
    if (req.headers.authorization) {
      proxyReq.setHeader('Authorization', req.headers.authorization);
    }
    
    logger.info('Proxying request:', {
      method: req.method,
      path: req.path,
      target,
      userId: req.user?.id,
      ip: req.ip
    });
  },
  onProxyRes: (proxyRes, req, res) => {
    // Log response
    logger.info('Proxy response:', {
      method: req.method,
      path: req.path,
      target,
      statusCode: proxyRes.statusCode,
      userId: req.user?.id
    });
    
    // Add security headers
    proxyRes.headers['X-Content-Type-Options'] = 'nosniff';
    proxyRes.headers['X-Frame-Options'] = 'DENY';
    proxyRes.headers['X-XSS-Protection'] = '1; mode=block';
  }
});

// Authentication Service Routes (mostly public)
router.use('/auth', createProxyMiddleware(
  createProxyOptions(services.auth, { '^/api/auth': '' })
));

// User Service Routes (authenticated)
router.use('/users', 
  authenticate,
  createProxyMiddleware(
    createProxyOptions(services.user, { '^/api/users': '' })
  )
);

// Account Service Routes (authenticated)
router.use('/accounts',
  authenticate,
  createProxyMiddleware(
    createProxyOptions(services.account, { '^/api/accounts': '' })
  )
);

// Transaction Service Routes (authenticated with role check)
router.use('/transactions',
  authenticate,
  authorize(['USER', 'ADMIN']),
  createProxyMiddleware(
    createProxyOptions(services.transaction, { '^/api/transactions': '' })
  )
);

// Payment Service Routes (authenticated with role check)
router.use('/payments',
  authenticate,
  authorize(['USER', 'ADMIN']),
  createProxyMiddleware(
    createProxyOptions(services.payment, { '^/api/payments': '' })
  )
);

// Notification Service Routes (authenticated)
router.use('/notifications',
  authenticate,
  createProxyMiddleware(
    createProxyOptions(services.notification, { '^/api/notifications': '' })
  )
);

// Audit Service Routes (admin only)
router.use('/audit',
  authenticate,
  authorize(['ADMIN', 'AUDITOR']),
  createProxyMiddleware(
    createProxyOptions(services.audit, { '^/api/audit': '' })
  )
);

// Analytics Service Routes (admin and analysts)
router.use('/analytics',
  authenticate,
  authorize(['ADMIN', 'ANALYST']),
  createProxyMiddleware(
    createProxyOptions(services.analytics, { '^/api/analytics': '' })
  )
);

// Admin Routes with specific permissions
router.use('/admin/users',
  authenticate,
  requirePermissions(['user:read', 'user:write']),
  createProxyMiddleware(
    createProxyOptions(services.user, { '^/api/admin/users': '/admin' })
  )
);

router.use('/admin/accounts',
  authenticate,
  requirePermissions(['account:read', 'account:write']),
  createProxyMiddleware(
    createProxyOptions(services.account, { '^/api/admin/accounts': '/admin' })
  )
);

router.use('/admin/transactions',
  authenticate,
  requirePermissions(['transaction:read', 'transaction:write']),
  createProxyMiddleware(
    createProxyOptions(services.transaction, { '^/api/admin/transactions': '/admin' })
  )
);

// Health check aggregator
router.get('/health/all', async (req, res) => {
  try {
    const axios = require('axios');
    const healthChecks = await Promise.allSettled([
      axios.get(`${services.auth}/actuator/health`, { timeout: 5000 }),
      axios.get(`${services.user}/health`, { timeout: 5000 }),
      axios.get(`${services.account}/actuator/health`, { timeout: 5000 }),
      axios.get(`${services.transaction}/health`, { timeout: 5000 }),
      axios.get(`${services.payment}/health`, { timeout: 5000 }),
      axios.get(`${services.notification}/health`, { timeout: 5000 }),
      axios.get(`${services.audit}/health`, { timeout: 5000 }),
      axios.get(`${services.analytics}/health`, { timeout: 5000 })
    ]);

    const results = {
      auth: healthChecks[0].status === 'fulfilled' ? 'healthy' : 'unhealthy',
      user: healthChecks[1].status === 'fulfilled' ? 'healthy' : 'unhealthy',
      account: healthChecks[2].status === 'fulfilled' ? 'healthy' : 'unhealthy',
      transaction: healthChecks[3].status === 'fulfilled' ? 'healthy' : 'unhealthy',
      payment: healthChecks[4].status === 'fulfilled' ? 'healthy' : 'unhealthy',
      notification: healthChecks[5].status === 'fulfilled' ? 'healthy' : 'unhealthy',
      audit: healthChecks[6].status === 'fulfilled' ? 'healthy' : 'unhealthy',
      analytics: healthChecks[7].status === 'fulfilled' ? 'healthy' : 'unhealthy'
    };

    const healthyCount = Object.values(results).filter(status => status === 'healthy').length;
    const overallStatus = healthyCount === Object.keys(results).length ? 'healthy' : 'degraded';

    res.status(overallStatus === 'healthy' ? 200 : 207).json({
      status: overallStatus,
      timestamp: new Date().toISOString(),
      services: results,
      healthy: healthyCount,
      total: Object.keys(results).length
    });
  } catch (error) {
    logger.error('Health check aggregation failed:', error);
    res.status(503).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

// API documentation endpoint
router.get('/docs', (req, res) => {
  res.json({
    name: 'FinanceCore API Gateway',
    version: '1.0.0',
    description: 'API Gateway for FinanceCore microservices',
    endpoints: {
      auth: {
        base: '/api/auth',
        description: 'Authentication and authorization',
        public: true,
        methods: ['POST /login', 'POST /register', 'POST /refresh', 'POST /logout']
      },
      users: {
        base: '/api/users',
        description: 'User management',
        authentication: 'required',
        methods: ['GET /', 'GET /:id', 'PUT /:id', 'DELETE /:id']
      },
      accounts: {
        base: '/api/accounts',
        description: 'Account management',
        authentication: 'required',
        methods: ['GET /', 'POST /', 'GET /:id', 'PUT /:id', 'DELETE /:id']
      },
      transactions: {
        base: '/api/transactions',
        description: 'Transaction processing',
        authentication: 'required',
        roles: ['USER', 'ADMIN'],
        methods: ['GET /', 'POST /', 'GET /:id', 'PUT /:id']
      },
      payments: {
        base: '/api/payments',
        description: 'Payment processing',
        authentication: 'required',
        roles: ['USER', 'ADMIN'],
        methods: ['GET /', 'POST /', 'GET /:id', 'PUT /:id']
      },
      notifications: {
        base: '/api/notifications',
        description: 'Notification management',
        authentication: 'required',
        methods: ['GET /', 'POST /', 'PUT /:id/read']
      },
      audit: {
        base: '/api/audit',
        description: 'Audit trail access',
        authentication: 'required',
        roles: ['ADMIN', 'AUDITOR'],
        methods: ['GET /', 'GET /:id']
      },
      analytics: {
        base: '/api/analytics',
        description: 'Analytics and reporting',
        authentication: 'required',
        roles: ['ADMIN', 'ANALYST'],
        methods: ['GET /dashboard', 'GET /reports', 'POST /queries']
      }
    },
    authentication: {
      type: 'Bearer Token (JWT)',
      header: 'Authorization: Bearer <token>',
      public_endpoints: ['/api/auth/*', '/api/health', '/api/docs']
    },
    rate_limits: {
      auth: '5 requests per 15 minutes',
      api: '100 requests per 15 minutes',
      transactions: '10 requests per minute',
      payments: '3 requests per 5 minutes'
    }
  });
});

module.exports = router;