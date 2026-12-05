import type { Request } from 'express';
import type { User } from '../../users/entities/user.entity';

/** Request object after the JWT guard has attached the authenticated user. */
export interface AuthenticatedRequest extends Request {
  user: User;
}
