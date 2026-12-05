import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DataSource, type DataSourceOptions } from 'typeorm';
import { ConversationParticipant } from '../chat/entities/conversation-participant.entity';
import { Conversation } from '../chat/entities/conversation.entity';
import { Message } from '../chat/entities/message.entity';
import { User } from '../users/entities/user.entity';
import { InitialSchema1796428800000 } from './migrations/1796428800000-InitialSchema';
import { DefaultAvatarAndRemoveWebsite1796428800001 } from './migrations/1796428800001-DefaultAvatarAndRemoveWebsite';
import { ConversationsAndDirectMessages1796428800002 } from './migrations/1796428800002-ConversationsAndDirectMessages';

export const entities = [User, Conversation, ConversationParticipant, Message];

export const migrations = [
  InitialSchema1796428800000,
  DefaultAvatarAndRemoveWebsite1796428800001,
  ConversationsAndDirectMessages1796428800002,
];

/** Shared TypeORM options used by the Nest module and the CLI scripts. */
export function buildTypeOrmOptions(database: string): TypeOrmModuleOptions {
  if (database !== ':memory:') {
    mkdirSync(dirname(database), { recursive: true });
  }

  return {
    type: 'better-sqlite3',
    database,
    entities,
    migrations,
    migrationsTableName: 'migrations',
    // In-memory test databases receive the migrations automatically. File
    // databases are migrated explicitly with `npm run db:migrate`.
    migrationsRun: database === ':memory:',
    synchronize: false,
    logging: ['error'],
  };
}

export function createDataSource(database: string): DataSource {
  return new DataSource(buildTypeOrmOptions(database) as DataSourceOptions);
}
