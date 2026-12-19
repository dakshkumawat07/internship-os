import { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../lib/auth-crypto';
import { unauthorized } from '../lib/errors';

export interface AuthenticatedRequest extends Request {
  auth?: {
    userId: string;
    studentProfileId: string;
    email: string;
  };
}

export function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next(unauthorized('Missing or malformed Authorization header.'));
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    next(unauthorized('Missing access token.'));
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    req.auth = {
      userId: payload.sub,
      studentProfileId: payload.studentProfileId,
      email: payload.email,
    };
    next();
  } catch {
    next(unauthorized('Invalid or expired access token.'));
  }
}
