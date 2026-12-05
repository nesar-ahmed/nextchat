import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { ConversationSummary, ConversationType } from '@nextchat/shared';
import { UserResponseDto } from '../../users/dto/user-response.dto';
import { ChatMessageDto } from './chat-message.dto';

export class ConversationSummaryDto implements ConversationSummary {
  @ApiProperty({ example: '00000000-0000-4000-8000-000000000001' })
  id: string;

  @ApiProperty({ enum: ['global', 'direct'], example: 'direct' })
  type: ConversationType;

  @ApiProperty({ example: 'Ada Lovelace' })
  title: string;

  @ApiPropertyOptional({ example: 'default.svg' })
  avatar?: string;

  @ApiPropertyOptional({ type: UserResponseDto })
  participant?: UserResponseDto;

  @ApiPropertyOptional({ type: ChatMessageDto })
  lastMessage?: ChatMessageDto;

  @ApiProperty({ example: 3 })
  unreadCount: number;

  @ApiProperty({ example: '2026-12-05T10:00:00.000Z' })
  updatedAt: string;
}
