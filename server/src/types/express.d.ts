import type { AccessTokenClaims } from '../utils/jwt.js';

declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenClaims;
    }
  }
}

export {};
