import type { Role } from '../generated/prisma/client.js';


export interface AuthUser {
  id: number;
  email: string;
  role: Role;
}


export interface JwtPayload {
  sub: number;
  email: string;
  role: Role;
}
