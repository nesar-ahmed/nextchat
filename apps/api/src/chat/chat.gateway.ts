import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type {
  ConversationTypingInput,
  SendConversationMessageInput,
  SendMessageAck,
} from '@nextchat/shared';
import type { Server, Socket } from 'socket.io';
import { AuthService } from '../auth/auth.service';
import type { User } from '../users/entities/user.entity';
import { ChatRealtime } from './chat.realtime';
import { GLOBAL_CONVERSATION_ID } from './constants/conversation.constant';
import { ConversationsService } from './conversations.service';
import type { AuthedSocket } from './interfaces/authed-socket.interface';

@WebSocketGateway({
  namespace: '/chat',
  cors: { origin: true, credentials: true },
})
export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);
  private readonly online = new Set<string>();

  constructor(
    private readonly authService: AuthService,
    private readonly conversationsService: ConversationsService,
    private readonly realtime: ChatRealtime,
  ) {}

  afterInit(): void {
    this.realtime.setServer(this.server);
    this.logger.log('Socket.IO gateway ready on namespace /chat');
  }

  async handleConnection(client: AuthedSocket): Promise<void> {
    try {
      const token = this.extractToken(client);
      if (!token) throw new Error('Missing token');

      const user = await this.authService.validateToken(token);
      client.data.user = user;
      await client.join(`user:${user.id}`);
      this.online.add(client.id);
      this.realtime.emitOnlineCount(this.online.size);
    } catch {
      client.emit('chat:error', { message: 'Please sign in again.' });
      client.disconnect(true);
    }
  }

  handleDisconnect(client: AuthedSocket): void {
    if (this.online.delete(client.id)) {
      this.realtime.emitOnlineCount(this.online.size);
    }
  }

  @SubscribeMessage('chat:send')
  async onSend(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() content: string,
  ): Promise<SendMessageAck> {
    const user = client.data.user;
    if (!user) return { ok: false, error: 'Please sign in again.' };
    if (typeof content !== 'string' || !content.trim()) {
      return { ok: false, error: 'Please enter a message.' };
    }

    try {
      const message = await this.conversationsService.createMessage(
        GLOBAL_CONVERSATION_ID,
        user.id,
        content,
      );
      this.realtime.emitMessage(message);
      return { ok: true, message };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Could not send message',
      };
    }
  }

  @SubscribeMessage('conversation:send')
  async onConversationSend(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() payload: SendConversationMessageInput,
  ): Promise<SendMessageAck> {
    const user = client.data.user;
    if (!user) return { ok: false, error: 'Please sign in again.' };
    if (!payload?.conversationId || typeof payload.content !== 'string') {
      return { ok: false, error: 'Please enter a message.' };
    }

    try {
      const message = await this.conversationsService.createMessage(
        payload.conversationId,
        user.id,
        payload.content,
      );
      const participantIds = await this.conversationsService.getParticipantIds(
        payload.conversationId,
      );
      this.realtime.emitConversationMessage(message, participantIds);
      return { ok: true, message };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Could not send message',
      };
    }
  }

  @SubscribeMessage('conversation:read')
  async onConversationRead(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() conversationId: string,
  ): Promise<void> {
    const user = client.data.user;
    if (!user || typeof conversationId !== 'string') return;
    await this.conversationsService.markRead(conversationId, user.id);
  }

  @SubscribeMessage('conversation:typing')
  async onConversationTyping(
    @ConnectedSocket() client: AuthedSocket,
    @MessageBody() payload: ConversationTypingInput,
  ): Promise<void> {
    const user = client.data.user;
    if (!user || !payload?.conversationId) return;

    try {
      await this.conversationsService.getByIdForUser(payload.conversationId, user.id);
    } catch {
      return;
    }

    const participantIds = await this.conversationsService.getParticipantIds(
      payload.conversationId,
    );
    this.realtime.emitTyping(payload.conversationId, user, Boolean(payload.typing), participantIds);
  }

  private extractToken(client: Socket): string | null {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken) return authToken;

    const header = client.handshake.headers.authorization;
    if (typeof header === 'string' && header.startsWith('Bearer ')) {
      return header.slice('Bearer '.length);
    }
    return null;
  }
}
