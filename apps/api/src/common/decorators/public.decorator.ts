import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Allows a route to be called without a JWT. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
