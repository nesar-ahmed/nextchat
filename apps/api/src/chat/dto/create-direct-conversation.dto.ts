import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CreateDirectConversationDto {
  @ApiProperty({ example: '6f1c2b6e-1f6f-4a3e-9d1e-2b3c4d5e6f70' })
  @IsUUID()
  userId: string;
}
