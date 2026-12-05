import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

/**
 * Moves profiles from an externally hosted `avatarUrl` and `website` to a
 * backend-hosted default avatar file. Safe to run on databases created by the
 * old `synchronize` setup and on fresh databases from the baseline migration.
 */
export class DefaultAvatarAndRemoveWebsite1796428800001 implements MigrationInterface {
  name = 'DefaultAvatarAndRemoveWebsite1796428800001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasTable('users'))) return;

    const table = await queryRunner.getTable('users');
    if (!table) return;

    if (!table.findColumnByName('avatar')) {
      await queryRunner.addColumn(
        'users',
        new TableColumn({
          name: 'avatar',
          type: 'varchar',
          length: '255',
          isNullable: false,
          default: "'default.svg'",
        }),
      );
    }

    await queryRunner.query(`UPDATE "users" SET "avatar" = 'default.svg' WHERE "avatar" IS NULL`);

    if (table.findColumnByName('avatarUrl')) {
      await queryRunner.dropColumn('users', 'avatarUrl');
    }

    if (table.findColumnByName('website')) {
      await queryRunner.dropColumn('users', 'website');
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasTable('users'))) return;

    const table = await queryRunner.getTable('users');
    if (!table) return;

    if (!table.findColumnByName('avatarUrl')) {
      await queryRunner.addColumn(
        'users',
        new TableColumn({
          name: 'avatarUrl',
          type: 'varchar',
          length: '2048',
          isNullable: true,
        }),
      );
    }

    if (!table.findColumnByName('website')) {
      await queryRunner.addColumn(
        'users',
        new TableColumn({
          name: 'website',
          type: 'varchar',
          length: '2048',
          isNullable: true,
        }),
      );
    }

    if (table.findColumnByName('avatar')) {
      await queryRunner.dropColumn('users', 'avatar');
    }
  }
}
