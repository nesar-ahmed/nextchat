import { Injectable } from '@nestjs/common';
import type { ChatMessage, ConversationSummary, ConversationTypingEvent } from '@nextchat/shared';
import { GLOBAL_CONVERSATION_ID } from './constants/conversation.constant';
import type { ChatEmitter } from './interfaces/chat-emitter.interface';

/**
 * Lets both the REST controllers and the socket gateway broadcast messages
 * without importing each other.
 */
@Injectable()
export class ChatRealtime {
  private server: ChatEmitter | null = null;

  setServer(server: ChatEmitter): void {
    this.server = server;
  }

  emitMessage(message: ChatMessage): void {
    this.server?.emit('chat:message', message);
    this.server?.emit('conversation:message', message);
  }

  emitConversationMessage(message: ChatMessage, participantIds: string[]): void {
    if (message.conversationId === GLOBAL_CONVERSATION_ID) {
      this.emitMessage(message);
      return;
    }

    for (const userId of participantIds) {
      this.server?.to(`user:${userId}`).emit('conversation:message', message);
    }
  }

  emitConversationUpdated(summary: ConversationSummary, participantIds: string[]): void {
    for (const userId of participantIds) {
      this.server?.to(`user:${userId}`).emit('conversation:updated', summary);
    }
  }

  emitTyping(
    conversationId: string,
    user: { id: string; displayName: string },
    typing: boolean,
    participantIds: string[],
  ): void {
    const payload: ConversationTypingEvent = {
      conversationId,
      userId: user.id,
      displayName: user.displayName,
      typing,
    };

    if (conversationId === GLOBAL_CONVERSATION_ID) {
      this.server?.emit('conversation:typing', payload);
      return;
    }

    for (const userId of participantIds) {
      this.server?.to(`user:${userId}`).emit('conversation:typing', payload);
    }
  }

  emitOnlineCount(count: number): void {
    this.server?.emit('online:count', count);
  }
}
