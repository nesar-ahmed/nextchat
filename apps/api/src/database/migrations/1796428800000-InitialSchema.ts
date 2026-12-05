import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

/**
 * Baseline schema for a fresh database.
 *
 * The table checks make this safe to run against a database created by the
 * previous `synchronize` setup, so it also serves as a clean migration baseline.
 */
export class InitialSchema1796428800000 implements MigrationInterface {
  name = 'InitialSchema1796428800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasTable('users'))) {
      await queryRunner.createTable(
        new Table({
          name: 'users',
          columns: [
            { name: 'id', type: 'varchar', isPrimary: true, isNullable: false },
            { name: 'email', type: 'varchar', length: '191', isNullable: false },
            { name: 'username', type: 'varchar', length: '40', isNullable: false },
            { name: 'displayName', type: 'varchar', length: '80', isNullable: false },
            {
              name: 'avatar',
              type: 'varchar',
              length: '255',
              isNullable: false,
              default: "'default.svg'",
            },
            { name: 'bio', type: 'varchar', length: '280', isNullable: true },
            { name: 'location', type: 'varchar', length: '120', isNullable: true },
            { name: 'passwordHash', type: 'varchar', isNullable: false },
            {
              name: 'createdAt',
              type: 'datetime',
              isNullable: false,
              default: "(datetime('now'))",
            },
          ],
        }),
        true,
      );

      await queryRunner.createIndices('users', [
        new TableIndex({
          name: 'IDX_users_email',
          columnNames: ['email'],
          isUnique: true,
        }),
        new TableIndex({
          name: 'IDX_users_username',
          columnNames: ['username'],
          isUnique: true,
        }),
      ]);
    }

    if (!(await queryRunner.hasTable('messages'))) {
      await queryRunner.createTable(
        new Table({
          name: 'messages',
          columns: [
            { name: 'id', type: 'varchar', isPrimary: true, isNullable: false },
            { name: 'senderId', type: 'varchar', isNullable: false },
            { name: 'content', type: 'text', isNullable: false },
            { name: 'createdAt', type: 'varchar', isNullable: false },
          ],
        }),
        true,
      );

      await queryRunner.createIndices('messages', [
        new TableIndex({
          name: 'IDX_messages_createdAt',
          columnNames: ['createdAt'],
        }),
      ]);

      await queryRunner.createForeignKey(
        'messages',
        new TableForeignKey({
          name: 'FK_messages_sender',
          columnNames: ['senderId'],
          referencedTableName: 'users',
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE',
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('messages', true);
    await queryRunner.dropTable('users', true);
  }
}
