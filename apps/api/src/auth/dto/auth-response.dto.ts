import { ApiProperty } from '@nestjs/swagger';
import type { AuthResponse } from '@nextchat/shared';
import { UserResponseDto } from '../../users/dto/user-response.dto';

export class AuthResponseDto implements AuthResponse {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  token: string;

  @ApiProperty({ type: UserResponseDto })
  user: UserResponseDto;
}
