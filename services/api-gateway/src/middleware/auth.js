const jwt = require('jsonwebtoken');
const redis = require('../utils/redis');
const logger = require('../utils/logger');

// Public routes that don't require authentication
const PUBLIC_ROUTES = [
  { method: 'POST', path: '/api/auth/login' },
  { method: 'POST', path: '/api/auth/register' },
  { method: 'POST', path: '/api/auth/refresh' },
  { method: 'POST', path: '/api/auth/forgot-password' },
  { method: 'POST', path: '/api/auth/reset-password' },
  { method: 'GET', path: '/api/auth/verify-email' },
  { method: 'GET', path: '/health' },
  { method: 'GET', path: '/ready' },
  { method: 'GET', path: '/metrics' }
];

// Check if route is public
const isPublicRoute = (method, path) => {
  return PUBLIC_ROUTES.some(route => 
    route.method === method && 
    (route.path === path || path.startsWith(route.path))
  );
};

// Extract token from request
const extractToken = (req) => {
  const authHeader = req.headers.authorization;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  
  // Also check for token in cookies
  if (req.cookies && req.cookies.accessToken) {
    return req.cookies.accessToken;
  }
  
  return null;
};

// Verify JWT token
const verifyToken = async (token) => {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-jwt-key');
    
    // Check if token is blacklisted
    const isBlacklisted = await redis.get(`blacklist:${token}`);
    if (isBlacklisted) {
      throw new Error('Token is blacklisted');
    }
    
    return decoded;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
};

// Main authentication middleware
const authenticate = async (req, res, next) => {
  try {
    // Skip authentication for public routes
    if (isPublicRoute(req.method, req.path)) {
      return next();
    }
    
    const token = extractToken(req);
    
    if (!token) {
      return res.status(401).json({
        error: 'Access denied',
        message: 'No token provided',
        code: 'NO_TOKEN'
      });
    }
    
    // Verify the token
    const decoded = await verifyToken(token);
    
    // Get user data from cache or database
    let userData = await redis.get(`user:${decoded.userId}`);
    
    if (userData) {
      userData = JSON.parse(userData);
    } else {
      // If not in cache, we'll let the downstream service handle it
      // This allows for better separation of concerns
      userData = {
        userId: decoded.userId,
        email: decoded.email,
        roles: decoded.roles || []
      };
    }
    
    // Add user info to request
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      roles: userData.roles || [],
      permissions: userData.permissions || [],
      sessionId: decoded.sessionId
    };
    
    // Add token info for downstream services
    req.token = {
      access: token,
      decoded: decoded
    };
    
    // Update last activity
    await redis.setex(`user:activity:${decoded.userId}`, 3600, Date.now());
    
    next();
  } catch (error) {
    logger.error('Authentication error:', {
      error: error.message,
      path: req.path,
      method: req.method,
      ip: req.ip
    });
    
    return res.status(401).json({
      error: 'Authentication failed',
      message: error.message,
      code: 'AUTH_FAILED'
    });
  }
};

// Role-based authorization middleware
const authorize = (requiredRoles = []) => {
  return (req, res, next) => {
    try {
      // Skip if no specific roles required
      if (requiredRoles.length === 0) {
        return next();
      }
      
      // Check if user has required roles
      const userRoles = req.user?.roles || [];
      const hasRequiredRole = requiredRoles.some(role => 
        userRoles.includes(role) || userRoles.includes('ADMIN') // Admin can access everything
      );
      
      if (!hasRequiredRole) {
        return res.status(403).json({
          error: 'Access forbidden',
          message: 'Insufficient permissions',
          code: 'INSUFFICIENT_PERMISSIONS',
          required: requiredRoles,
          current: userRoles
        });
      }
      
      next();
    } catch (error) {
      logger.error('Authorization error:', {
        error: error.message,
        userId: req.user?.id,
        requiredRoles,
        userRoles: req.user?.roles
      });
      
      return res.status(403).json({
        error: 'Authorization failed',
        message: error.message,
        code: 'AUTHZ_FAILED'
      });
    }
  };
};

// Permission-based authorization middleware
const requirePermissions = (requiredPermissions = []) => {
  return (req, res, next) => {
    try {
      if (requiredPermissions.length === 0) {
        return next();
      }
      
      const userPermissions = req.user?.permissions || [];
      const userRoles = req.user?.roles || [];
      
      // Admin role bypasses permission checks
      if (userRoles.includes('ADMIN')) {
        return next();
      }
      
      const hasRequiredPermissions = requiredPermissions.every(permission =>
        userPermissions.includes(permission)
      );
      
      if (!hasRequiredPermissions) {
        return res.status(403).json({
          error: 'Access forbidden',
          message: 'Insufficient permissions',
          code: 'INSUFFICIENT_PERMISSIONS',
          required: requiredPermissions,
          current: userPermissions
        });
      }
      
      next();
    } catch (error) {
      logger.error('Permission check error:', {
        error: error.message,
        userId: req.user?.id,
        requiredPermissions,
        userPermissions: req.user?.permissions
      });
      
      return res.status(403).json({
        error: 'Permission check failed',
        message: error.message,
        code: 'PERMISSION_CHECK_FAILED'
      });
    }
  };
};

// Optional authentication middleware (doesn't fail if no token)
const optionalAuth = async (req, res, next) => {
  try {
    const token = extractToken(req);
    
    if (token) {
      const decoded = await verifyToken(token);
      req.user = {
        id: decoded.userId,
        email: decoded.email,
        roles: decoded.roles || [],
        sessionId: decoded.sessionId
      };
      req.token = { access: token, decoded: decoded };
    }
    
    next();
  } catch (error) {
    // For optional auth, we don't fail the request
    logger.warn('Optional auth failed:', error.message);
    next();
  }
};

// Session validation middleware
const validateSession = async (req, res, next) => {
  try {
    if (!req.user?.sessionId) {
      return next();
    }
    
    const sessionKey = `session:${req.user.sessionId}`;
    const sessionData = await redis.get(sessionKey);
    
    if (!sessionData) {
      return res.status(401).json({
        error: 'Session expired',
        message: 'Please login again',
        code: 'SESSION_EXPIRED'
      });
    }
    
    // Extend session
    await redis.expire(sessionKey, 86400); // 24 hours
    
    next();
  } catch (error) {
    logger.error('Session validation error:', error);
    return res.status(500).json({
      error: 'Session validation failed',
      message: error.message,
      code: 'SESSION_VALIDATION_FAILED'
    });
  }
};

module.exports = {
  authenticate,
  authorize,
  requirePermissions,
  optionalAuth,
  validateSession,
  isPublicRoute
};