import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { ChatMessage } from '@nextchat/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { ChatRealtime } from './chat.realtime';
import { ChatService } from './chat.service';
import { ListMessagesDto, SendMessageDto } from './dto';

@ApiTags('chat')
@ApiBearerAuth()
@Controller('chat')
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly realtime: ChatRealtime,
  ) {}

  @Get('messages')
  @ApiOperation({ summary: 'Get the latest messages in the main chat room' })
  @ApiOkResponse({ description: 'Messages in chronological order' })
  list(@CurrentUser() user: User, @Query() query: ListMessagesDto): Promise<ChatMessage[]> {
    return this.chatService.list(user.id, query.limit);
  }

  @Post('messages')
  @ApiOperation({ summary: 'Send a message to the main chat room' })
  @ApiCreatedResponse({ description: 'Message created' })
  async send(@CurrentUser() user: User, @Body() dto: SendMessageDto): Promise<ChatMessage> {
    const message = await this.chatService.create(user.id, dto.content);
    this.realtime.emitMessage(message);
    return message;
  }
}
