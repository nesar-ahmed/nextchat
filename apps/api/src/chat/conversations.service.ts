import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { ChatMessage, ConversationSummary } from '@nextchat/shared';
import { LessThan, type FindOptionsWhere, Repository } from 'typeorm';
import { UsersService } from '../users/users.service';
import {
  GLOBAL_CONVERSATION_ID,
  GLOBAL_CONVERSATION_TITLE,
} from './constants/conversation.constant';
import { ConversationParticipant } from './entities/conversation-participant.entity';
import { Conversation } from './entities/conversation.entity';
import { Message } from './entities/message.entity';

@Injectable()
export class ConversationsService {
  constructor(
    @InjectRepository(Conversation)
    private readonly conversations: Repository<Conversation>,
    @InjectRepository(ConversationParticipant)
    private readonly participants: Repository<ConversationParticipant>,
    @InjectRepository(Message) private readonly messages: Repository<Message>,
    private readonly usersService: UsersService,
  ) {}

  async getGlobalConversation(): Promise<Conversation> {
    let conversation = await this.conversations.findOne({
      where: { id: GLOBAL_CONVERSATION_ID },
    });

    if (!conversation) {
      conversation = await this.conversations.save(
        this.conversations.create({
          id: GLOBAL_CONVERSATION_ID,
          type: 'global',
          title: GLOBAL_CONVERSATION_TITLE,
          directKey: null,
        }),
      );
    }

    return conversation;
  }

  async listForUser(userId: string, query?: string): Promise<ConversationSummary[]> {
    const global = await this.getGlobalConversation();
    const memberships = await this.participants.find({
      where: { userId },
      relations: { conversation: { participants: { user: true } } },
    });

    const summaries = await Promise.all([
      this.buildSummary(global, userId),
      ...memberships.map((membership) => this.buildSummary(membership.conversation, userId)),
    ]);

    const term = query?.trim().toLowerCase();
    const visible = term
      ? summaries.filter(
          (summary) =>
            summary.title.toLowerCase().includes(term) ||
            summary.participant?.username.toLowerCase().includes(term),
        )
      : summaries;

    return visible.sort((first, second) => {
      if (first.type !== second.type) return first.type === 'global' ? -1 : 1;
      return second.updatedAt.localeCompare(first.updatedAt);
    });
  }

  async findOrCreateDirect(userId: string, otherUserId: string): Promise<ConversationSummary> {
    if (userId === otherUserId) {
      throw new BadRequestException('You cannot start a conversation with yourself.');
    }

    await this.usersService.findById(otherUserId);
    const directKey = [userId, otherUserId].sort().join(':');

    let conversation = await this.conversations.findOne({
      where: { directKey },
      relations: { participants: { user: true } },
    });

    if (!conversation) {
      try {
        const created = await this.conversations.save(
          this.conversations.create({
            type: 'direct',
            directKey,
            title: '',
          }),
        );

        await this.participants.save([
          this.participants.create({
            conversationId: created.id,
            userId,
            lastReadAt: new Date(),
          }),
          this.participants.create({
            conversationId: created.id,
            userId: otherUserId,
            lastReadAt: null,
          }),
        ]);

        conversation = await this.conversations.findOne({
          where: { id: created.id },
          relations: { participants: { user: true } },
        });
      } catch {
        conversation = await this.conversations.findOne({
          where: { directKey },
          relations: { participants: { user: true } },
        });
      }
    }

    if (!conversation) throw new NotFoundException('Conversation could not be created');
    return this.buildSummary(conversation, userId);
  }

  async getByIdForUser(conversationId: string, userId: string): Promise<Conversation> {
    const conversation = await this.conversations.findOne({
      where: { id: conversationId },
      relations: { participants: { user: true } },
    });

    if (!conversation) throw new NotFoundException('Conversation not found');

    if (
      conversation.type === 'direct' &&
      !conversation.participants.some((participant) => participant.userId === userId)
    ) {
      throw new NotFoundException('Conversation not found');
    }

    return conversation;
  }

  async listMessages(
    conversationId: string,
    userId: string,
    limit = 50,
    before?: string,
  ): Promise<ChatMessage[]> {
    await this.getByIdForUser(conversationId, userId);

    const where: FindOptionsWhere<Message> = { conversationId };
    if (before) where.createdAt = LessThan(before);

    const messages = await this.messages.find({
      where,
      relations: { sender: true },
      order: { createdAt: 'DESC' },
      take: limit,
    });

    return messages.reverse().map((message) => this.toMessageDto(message));
  }

  async createMessage(
    conversationId: string,
    userId: string,
    content: string,
  ): Promise<ChatMessage> {
    const trimmed = content.trim();
    if (!trimmed) throw new BadRequestException('Please enter a message.');

    await this.getByIdForUser(conversationId, userId);

    const message = await this.messages.save(
      this.messages.create({
        conversationId,
        senderId: userId,
        content: trimmed,
        createdAt: new Date().toISOString(),
      }),
    );

    await this.conversations.update(conversationId, { updatedAt: new Date() });

    const participant = await this.participants.findOne({
      where: { conversationId, userId },
    });
    if (participant) {
      participant.lastReadAt = new Date();
      await this.participants.save(participant);
    }

    const withSender = await this.messages.findOne({
      where: { id: message.id },
      relations: { sender: true },
    });

    if (!withSender) throw new Error('Message could not be loaded');
    return this.toMessageDto(withSender);
  }

  async markRead(conversationId: string, userId: string): Promise<void> {
    await this.getByIdForUser(conversationId, userId);

    const participant = await this.participants.findOne({
      where: { conversationId, userId },
    });
    if (!participant) return;

    participant.lastReadAt = new Date();
    await this.participants.save(participant);
  }

  async getParticipantIds(conversationId: string): Promise<string[]> {
    const conversation = await this.conversations.findOne({
      where: { id: conversationId },
      relations: { participants: true },
    });

    if (!conversation || conversation.type === 'global') return [];
    return conversation.participants.map((participant) => participant.userId);
  }

  private async buildSummary(
    conversation: Conversation,
    userId: string,
  ): Promise<ConversationSummary> {
    const otherParticipant =
      conversation.type === 'direct'
        ? conversation.participants?.find((participant) => participant.userId !== userId)
        : undefined;

    const [lastMessage, unreadCount] = await Promise.all([
      this.messages.findOne({
        where: { conversationId: conversation.id },
        relations: { sender: true },
        order: { createdAt: 'DESC' },
      }),
      this.countUnread(conversation, userId),
    ]);

    return {
      id: conversation.id,
      type: conversation.type,
      title:
        conversation.type === 'global'
          ? conversation.title || GLOBAL_CONVERSATION_TITLE
          : otherParticipant?.user.displayName || 'Direct message',
      avatar:
        conversation.type === 'global' ? undefined : (otherParticipant?.user.avatar ?? undefined),
      participant: otherParticipant
        ? this.usersService.toPublicUser(otherParticipant.user)
        : undefined,
      lastMessage: lastMessage ? this.toMessageDto(lastMessage) : undefined,
      unreadCount,
      updatedAt: new Date(conversation.updatedAt).toISOString(),
    };
  }

  private async countUnread(conversation: Conversation, userId: string): Promise<number> {
    if (conversation.type === 'global') return 0;

    const participant = await this.participants.findOne({
      where: { conversationId: conversation.id, userId },
    });
    if (!participant) return 0;

    const query = this.messages
      .createQueryBuilder('message')
      .where('message.conversationId = :conversationId', {
        conversationId: conversation.id,
      })
      .andWhere('message.senderId != :userId', { userId });

    if (participant.lastReadAt) {
      query.andWhere('message.createdAt > :lastReadAt', {
        lastReadAt: new Date(participant.lastReadAt).toISOString(),
      });
    }

    return query.getCount();
  }

  private toMessageDto(message: Message): ChatMessage {
    return {
      id: message.id,
      conversationId: message.conversationId,
      content: message.content,
      sender: this.usersService.toPublicUser(message.sender),
      createdAt: message.createdAt,
    };
  }
}
