import type { RequestHandler } from 'express';
import { AppError } from '../errors/app-error.js';

export const authorize = (...roles: Array<'CUSTOMER' | 'PROVIDER' | 'STAFF'>): RequestHandler =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError(403, 'You do not have permission to perform this action', 'FORBIDDEN'));
    }
    next();
  };
