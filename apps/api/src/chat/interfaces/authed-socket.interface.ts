import type { Socket } from 'socket.io';
import type { User } from '../../users/entities/user.entity';

export interface AuthedSocket extends Socket {
  data: { user?: User };
}
