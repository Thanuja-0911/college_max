import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthenticatedRequest, AuthUser } from '../types/index.js';
import { sendError } from '../utils/response.js';

const JWT_SECRET = process.env.JWT_SECRET || 'collegemax_super_secret_jwt_key_2026_mbu';

export function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    let token: string | undefined;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return sendError(res, 'UNAUTHORIZED', 'Authentication token is required', 401);
    }

    const decoded = jwt.verify(token, JWT_SECRET) as AuthUser;
    req.user = decoded;
    return next();
  } catch (error) {
    return sendError(res, 'INVALID_TOKEN', 'Session has expired or token is invalid. Please log in again.', 401);
  }
}
