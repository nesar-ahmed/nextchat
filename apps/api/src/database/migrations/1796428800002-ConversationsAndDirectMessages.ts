import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableColumn,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

const GLOBAL_CONVERSATION_ID = '00000000-0000-4000-8000-000000000001';

/**
 * Adds conversations and participants, creates the main chat room, and links
 * existing messages to it.
 */
export class ConversationsAndDirectMessages1796428800002 implements MigrationInterface {
  name = 'ConversationsAndDirectMessages1796428800002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasTable('conversations'))) {
      await queryRunner.createTable(
        new Table({
          name: 'conversations',
          columns: [
            { name: 'id', type: 'varchar', isPrimary: true, isNullable: false },
            {
              name: 'type',
              type: 'varchar',
              length: '20',
              isNullable: false,
              default: "'direct'",
            },
            { name: 'directKey', type: 'varchar', length: '80', isNullable: true },
            { name: 'title', type: 'varchar', length: '120', isNullable: false, default: "''" },
            {
              name: 'createdAt',
              type: 'datetime',
              isNullable: false,
              default: "(datetime('now'))",
            },
            {
              name: 'updatedAt',
              type: 'datetime',
              isNullable: false,
              default: "(datetime('now'))",
            },
          ],
          indices: [
            new TableIndex({
              name: 'IDX_conversations_directKey',
              columnNames: ['directKey'],
              isUnique: true,
            }),
          ],
        }),
        true,
      );
    }

    if (!(await queryRunner.hasTable('conversation_participants'))) {
      await queryRunner.createTable(
        new Table({
          name: 'conversation_participants',
          columns: [
            { name: 'id', type: 'varchar', isPrimary: true, isNullable: false },
            { name: 'conversationId', type: 'varchar', isNullable: false },
            { name: 'userId', type: 'varchar', isNullable: false },
            { name: 'lastReadAt', type: 'datetime', isNullable: true },
            {
              name: 'createdAt',
              type: 'datetime',
              isNullable: false,
              default: "(datetime('now'))",
            },
          ],
          indices: [
            new TableIndex({
              name: 'IDX_conversation_participants_conversationId',
              columnNames: ['conversationId'],
            }),
            new TableIndex({
              name: 'IDX_conversation_participants_userId',
              columnNames: ['userId'],
            }),
            new TableIndex({
              name: 'UQ_conversation_participants',
              columnNames: ['conversationId', 'userId'],
              isUnique: true,
            }),
          ],
          foreignKeys: [
            new TableForeignKey({
              name: 'FK_conversation_participants_conversation',
              columnNames: ['conversationId'],
              referencedTableName: 'conversations',
              referencedColumnNames: ['id'],
              onDelete: 'CASCADE',
            }),
            new TableForeignKey({
              name: 'FK_conversation_participants_user',
              columnNames: ['userId'],
              referencedTableName: 'users',
              referencedColumnNames: ['id'],
              onDelete: 'CASCADE',
            }),
          ],
        }),
        true,
      );
    }

    const globalRoom = await queryRunner.query('SELECT "id" FROM "conversations" WHERE "id" = ?', [
      GLOBAL_CONVERSATION_ID,
    ]);

    if (globalRoom.length === 0) {
      await queryRunner.query(
        `INSERT INTO "conversations" ("id", "type", "directKey", "title", "createdAt", "updatedAt")
         VALUES (?, ?, NULL, ?, datetime('now'), datetime('now'))`,
        [GLOBAL_CONVERSATION_ID, 'global', 'Main chat'],
      );
    }

    const messages = await queryRunner.getTable('messages');
    if (messages && !messages.findColumnByName('conversationId')) {
      await queryRunner.addColumn(
        'messages',
        new TableColumn({
          name: 'conversationId',
          type: 'varchar',
          isNullable: false,
          default: `'${GLOBAL_CONVERSATION_ID}'`,
        }),
      );

      await queryRunner.createForeignKey(
        'messages',
        new TableForeignKey({
          name: 'FK_messages_conversation',
          columnNames: ['conversationId'],
          referencedTableName: 'conversations',
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE',
        }),
      );

      await queryRunner.createIndex(
        'messages',
        new TableIndex({
          name: 'IDX_messages_conversation_createdAt',
          columnNames: ['conversationId', 'createdAt'],
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const messages = await queryRunner.getTable('messages');
    if (messages) {
      const foreignKey = messages.foreignKeys.find(
        (key) => key.name === 'FK_messages_conversation',
      );
      if (foreignKey) await queryRunner.dropForeignKey('messages', foreignKey);

      const index = messages.indices.find(
        (entry) => entry.name === 'IDX_messages_conversation_createdAt',
      );
      if (index) await queryRunner.dropIndex('messages', index);

      if (messages.findColumnByName('conversationId')) {
        await queryRunner.dropColumn('messages', 'conversationId');
      }
    }

    await queryRunner.dropTable('conversation_participants', true);
    await queryRunner.dropTable('conversations', true);
  }
}
