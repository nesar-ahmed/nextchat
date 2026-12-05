import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { User } from '@nextchat/shared';
import { DEFAULT_AVATAR } from '../constants/avatar.constant';

export class UserResponseDto implements User {
  @ApiProperty({ example: '6f1c2b6e-1f6f-4a3e-9d1e-2b3c4d5e6f70' })
  id: string;

  @ApiPropertyOptional({ example: 'ada@example.com' })
  email?: string;

  @ApiProperty({ example: 'ada' })
  username: string;

  @ApiProperty({ example: 'Ada Lovelace' })
  displayName: string;

  @ApiProperty({ example: DEFAULT_AVATAR, description: 'Filename of the avatar served by the API' })
  avatar?: string;

  @ApiPropertyOptional({
    example: 'Mathematician and writer, often described as the first computer programmer.',
  })
  bio?: string;

  @ApiPropertyOptional({ example: 'London, United Kingdom' })
  location?: string;

  @ApiPropertyOptional({ example: '2026-01-01T00:00:00.000Z' })
  createdAt?: string;
}
