import { ApiProperty } from '@nestjs/swagger';
import type { ChatMessage } from '@nextchat/shared';
import { UserResponseDto } from '../../users/dto/user-response.dto';

export class ChatMessageDto implements ChatMessage {
  @ApiProperty({ example: '8f1c2b6e-1f6f-4a3e-9d1e-2b3c4d5e6f70' })
  id: string;

  @ApiProperty({ example: '00000000-0000-4000-8000-000000000001' })
  conversationId: string;

  @ApiProperty({ example: 'Hello everyone! 👋' })
  content: string;

  @ApiProperty({ type: UserResponseDto })
  sender: UserResponseDto;

  @ApiProperty({ example: '2026-12-05T10:00:00.000Z' })
  createdAt: string;
}
