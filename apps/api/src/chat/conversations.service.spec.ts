import { NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDataSource } from '../database/database.config';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { GLOBAL_CONVERSATION_ID } from './constants/conversation.constant';
import { ConversationsService } from './conversations.service';
import { ConversationParticipant } from './entities/conversation-participant.entity';
import { Conversation } from './entities/conversation.entity';
import { Message } from './entities/message.entity';

describe('ConversationsService', () => {
  let dataSource: DataSource;
  let service: ConversationsService;
  let users: User[];

  async function createUser(username: string): Promise<User> {
    const repository = dataSource.getRepository(User);
    return repository.save(
      repository.create({
        email: `${username}@example.com`,
        username,
        displayName: username[0].toUpperCase() + username.slice(1),
        avatar: 'default.svg',
        passwordHash: 'hashed-password',
      }),
    );
  }

  beforeEach(async () => {
    dataSource = createDataSource(':memory:');
    await dataSource.initialize();

    const usersService = new UsersService(dataSource.getRepository(User));
    service = new ConversationsService(
      dataSource.getRepository(Conversation),
      dataSource.getRepository(ConversationParticipant),
      dataSource.getRepository(Message),
      usersService,
    );

    users = await Promise.all([createUser('alice'), createUser('bob'), createUser('carol')]);
  });

  afterEach(async () => {
    await dataSource.destroy();
  });

  it('creates and reuses a direct conversation', async () => {
    const [alice, bob] = users;

    const created = await service.findOrCreateDirect(alice.id, bob.id);

    expect(created.type).toBe('direct');
    expect(created.title).toBe('Bob');
    expect(created.participant?.username).toBe('bob');
    expect(created.unreadCount).toBe(0);

    const reused = await service.findOrCreateDirect(alice.id, bob.id);
    expect(reused.id).toBe(created.id);

    const fromBob = await service.findOrCreateDirect(bob.id, alice.id);
    expect(fromBob.id).toBe(created.id);
    expect(fromBob.title).toBe('Alice');

    const conversations = await service.listForUser(alice.id);
    expect(conversations).toHaveLength(2);
    expect(conversations[0].id).toBe(GLOBAL_CONVERSATION_ID);
    expect(conversations[1].id).toBe(created.id);
  });

  it('stores messages and tracks unread counts', async () => {
    const [alice, bob] = users;
    const conversation = await service.findOrCreateDirect(alice.id, bob.id);

    const message = await service.createMessage(conversation.id, alice.id, '  Hello Bob!  ');
    expect(message.content).toBe('Hello Bob!');
    expect(message.conversationId).toBe(conversation.id);
    expect(message.sender.username).toBe('alice');

    const bobConversations = await service.listForUser(bob.id);
    const bobSummary = bobConversations.find((item) => item.id === conversation.id);
    expect(bobSummary?.unreadCount).toBe(1);
    expect(bobSummary?.lastMessage?.content).toBe('Hello Bob!');

    const history = await service.listMessages(conversation.id, bob.id);
    expect(history).toHaveLength(1);
    expect(history[0].content).toBe('Hello Bob!');

    await service.markRead(conversation.id, bob.id);

    const afterRead = await service.listForUser(bob.id);
    expect(afterRead.find((item) => item.id === conversation.id)?.unreadCount).toBe(0);
  });

  it('limits message history and supports pagination', async () => {
    const [alice, bob] = users;
    const conversation = await service.findOrCreateDirect(alice.id, bob.id);

    const first = await service.createMessage(conversation.id, alice.id, 'First');
    await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await service.createMessage(conversation.id, alice.id, 'Second');
    await new Promise((resolve) => setTimeout(resolve, 5));
    await service.createMessage(conversation.id, alice.id, 'Third');

    const latest = await service.listMessages(conversation.id, bob.id, 2);
    expect(latest.map((message) => message.content)).toEqual(['Second', 'Third']);

    const older = await service.listMessages(conversation.id, bob.id, 2, second.createdAt);
    expect(older.map((message) => message.content)).toEqual(['First']);

    const between = await service.listMessages(conversation.id, bob.id, 2, first.createdAt);
    expect(between).toEqual([]);
  });

  it('prevents non-participants from reading or writing', async () => {
    const [alice, bob, carol] = users;
    const conversation = await service.findOrCreateDirect(alice.id, bob.id);

    await expect(service.listMessages(conversation.id, carol.id)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      service.createMessage(conversation.id, carol.id, 'I should not be here'),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.markRead(conversation.id, carol.id)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('rejects self conversations and unknown recipients', async () => {
    const [alice] = users;

    await expect(service.findOrCreateDirect(alice.id, alice.id)).rejects.toThrow(
      'You cannot start a conversation with yourself.',
    );

    await expect(
      service.findOrCreateDirect(alice.id, '00000000-0000-4000-8000-000000000099'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('filters conversations by participant name or username', async () => {
    const [alice, bob, carol] = users;
    await service.findOrCreateDirect(alice.id, bob.id);
    await service.findOrCreateDirect(alice.id, carol.id);

    const bobResults = await service.listForUser(alice.id, 'bob');
    expect(bobResults).toHaveLength(1);
    expect(bobResults[0].title).toBe('Bob');

    const usernameResults = await service.listForUser(alice.id, 'carol');
    expect(usernameResults).toHaveLength(1);
    expect(usernameResults[0].participant?.username).toBe('carol');

    const noResults = await service.listForUser(alice.id, 'nobody');
    expect(noResults).toEqual([]);
  });

  it('exposes the main chat room without direct unread counts', async () => {
    const [alice] = users;
    const summaries = await service.listForUser(alice.id);
    const global = summaries.find((summary) => summary.id === GLOBAL_CONVERSATION_ID);

    expect(global?.type).toBe('global');
    expect(global?.title).toBe('Main chat');
    expect(global?.unreadCount).toBe(0);

    await expect(service.markRead(GLOBAL_CONVERSATION_ID, alice.id)).resolves.toBeUndefined();
  });
});
