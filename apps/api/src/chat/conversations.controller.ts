import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { ChatMessage, ConversationSummary } from '@nextchat/shared';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { ChatRealtime } from './chat.realtime';
import { ConversationsService } from './conversations.service';
import {
  ChatMessageDto,
  ConversationSummaryDto,
  CreateDirectConversationDto,
  ListConversationMessagesDto,
  ListConversationsDto,
  SendMessageDto,
} from './dto';

@ApiTags('conversations')
@ApiBearerAuth()
@Controller('chat/conversations')
export class ConversationsController {
  constructor(
    private readonly conversationsService: ConversationsService,
    private readonly realtime: ChatRealtime,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List direct conversations and the main chat room' })
  @ApiOkResponse({ type: [ConversationSummaryDto], description: 'Conversation summaries' })
  list(
    @CurrentUser() user: User,
    @Query() query: ListConversationsDto,
  ): Promise<ConversationSummary[]> {
    return this.conversationsService.listForUser(user.id, query.query);
  }

  @Post('direct')
  @ApiOperation({ summary: 'Open a direct conversation with another user' })
  @ApiCreatedResponse({ type: ConversationSummaryDto, description: 'Conversation summary' })
  async createDirect(
    @CurrentUser() user: User,
    @Body() dto: CreateDirectConversationDto,
  ): Promise<ConversationSummary> {
    const summary = await this.conversationsService.findOrCreateDirect(user.id, dto.userId);
    const participantIds = await this.conversationsService.getParticipantIds(summary.id);
    this.realtime.emitConversationUpdated(summary, participantIds);
    return summary;
  }

  @Get(':id/messages')
  @ApiOperation({ summary: 'Get messages from a conversation' })
  @ApiOkResponse({ type: [ChatMessageDto], description: 'Messages in chronological order' })
  listMessages(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ListConversationMessagesDto,
  ): Promise<ChatMessage[]> {
    return this.conversationsService.listMessages(id, user.id, query.limit, query.before);
  }

  @Post(':id/messages')
  @ApiOperation({ summary: 'Send a message to a conversation over REST' })
  @ApiCreatedResponse({ type: ChatMessageDto, description: 'Message created' })
  async sendMessage(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SendMessageDto,
  ): Promise<ChatMessage> {
    const message = await this.conversationsService.createMessage(id, user.id, dto.content);
    const participantIds = await this.conversationsService.getParticipantIds(id);
    this.realtime.emitConversationMessage(message, participantIds);
    return message;
  }

  @Post(':id/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Mark a conversation as read' })
  @ApiNoContentResponse({ description: 'Conversation marked as read' })
  async markRead(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.conversationsService.markRead(id, user.id);
  }
}
