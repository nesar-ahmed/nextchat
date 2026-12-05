import { Injectable } from '@nestjs/common';
import type { ChatMessage } from '@nextchat/shared';
import { ConversationsService } from './conversations.service';
import { GLOBAL_CONVERSATION_ID } from './constants/conversation.constant';

/** Compatibility layer for the original global-room endpoints. */
@Injectable()
export class ChatService {
  constructor(private readonly conversations: ConversationsService) {}

  list(userId: string, limit = 50): Promise<ChatMessage[]> {
    return this.conversations.listMessages(GLOBAL_CONVERSATION_ID, userId, limit);
  }

  create(userId: string, content: string): Promise<ChatMessage> {
    return this.conversations.createMessage(GLOBAL_CONVERSATION_ID, userId, content);
  }
}
