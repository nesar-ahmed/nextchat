import 'reflect-metadata';
import '../../config/load-env';
import * as bcrypt from 'bcryptjs';
import {
  GLOBAL_CONVERSATION_ID,
  GLOBAL_CONVERSATION_TITLE,
} from '../../chat/constants/conversation.constant';
import { ConversationParticipant } from '../../chat/entities/conversation-participant.entity';
import { Conversation } from '../../chat/entities/conversation.entity';
import { Message } from '../../chat/entities/message.entity';
import { User } from '../../users/entities/user.entity';
import { createDataSource } from '../database.config';
import {
  DEMO_PASSWORD,
  legacySeedMessageUpdates,
  seedDirectConversations,
  seedMessages,
  seedUsers,
} from './seed-data';

async function main(): Promise<void> {
  const database = process.env.DATABASE_PATH?.trim() || 'nextchat.sqlite';
  const dataSource = createDataSource(database);
  await dataSource.initialize();

  try {
    const users = dataSource.getRepository(User);
    const messages = dataSource.getRepository(Message);
    const conversations = dataSource.getRepository(Conversation);
    const participants = dataSource.getRepository(ConversationParticipant);
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const usersByUsername = new Map<string, User>();

    for (const entry of seedUsers) {
      let user = await users.findOne({ where: { email: entry.email } });

      if (user) {
        await users.update(user.id, {
          displayName: entry.displayName,
          bio: entry.bio,
          avatar: entry.avatar,
          location: entry.location,
        });
        user = { ...user, ...entry };
        console.log(`Updated profile for ${entry.username}`);
      } else {
        user = await users.save(users.create({ ...entry, passwordHash }));
        console.log(`Created user ${entry.username}`);
      }

      usersByUsername.set(entry.username, user);
    }

    let globalConversation = await conversations.findOne({
      where: { id: GLOBAL_CONVERSATION_ID },
    });

    if (!globalConversation) {
      globalConversation = await conversations.save(
        conversations.create({
          id: GLOBAL_CONVERSATION_ID,
          type: 'global',
          title: GLOBAL_CONVERSATION_TITLE,
          directKey: null,
        }),
      );
      console.log('Created main chat room');
    }

    for (const update of legacySeedMessageUpdates) {
      await messages.update({ content: update.from }, { content: update.to });
    }

    const globalMessageCount = await messages.count({
      where: { conversationId: globalConversation.id },
    });

    if (globalMessageCount === 0) {
      for (const entry of seedMessages) {
        const sender = usersByUsername.get(entry.senderUsername);
        if (!sender) continue;

        await messages.save(
          messages.create({
            conversationId: globalConversation.id,
            senderId: sender.id,
            content: entry.content,
            createdAt: new Date(Date.now() - entry.minutesAgo * 60_000).toISOString(),
          }),
        );
      }
      console.log(`Created ${seedMessages.length} main chat messages.`);
    } else {
      console.log('Main chat messages already exist — skipping message seed.');
    }

    for (const entry of seedDirectConversations) {
      const members = entry.participants
        .map((username) => usersByUsername.get(username))
        .filter((member): member is User => Boolean(member));

      if (members.length !== 2) continue;

      const directKey = members
        .map((member) => member.id)
        .sort()
        .join(':');

      let conversation = await conversations.findOne({ where: { directKey } });

      if (!conversation) {
        conversation = await conversations.save(
          conversations.create({
            type: 'direct',
            directKey,
            title: '',
          }),
        );

        await participants.save(
          members.map((member) =>
            participants.create({
              conversationId: conversation!.id,
              userId: member.id,
              lastReadAt: null,
            }),
          ),
        );

        console.log(`Created direct conversation ${entry.participants.join(' / ')}`);
      }

      const conversationMessageCount = await messages.count({
        where: { conversationId: conversation.id },
      });
      if (conversationMessageCount > 0) continue;

      for (const message of entry.messages) {
        const sender = usersByUsername.get(message.senderUsername);
        if (!sender) continue;

        await messages.save(
          messages.create({
            conversationId: conversation.id,
            senderId: sender.id,
            content: message.content,
            createdAt: new Date(Date.now() - message.minutesAgo * 60_000).toISOString(),
          }),
        );
      }

      await conversations.update(conversation.id, { updatedAt: new Date() });
    }

    console.log('Seed complete.');
    console.log(`Demo accounts (password: ${DEMO_PASSWORD}):`);
    for (const entry of seedUsers) {
      console.log(`  ${entry.email}  @${entry.username}`);
    }
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
});
