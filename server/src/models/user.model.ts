import type { Role } from '../generated/prisma/client.js';

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface AuthenticatedSession {
  accessToken: string;
  user: PublicUser;
}
