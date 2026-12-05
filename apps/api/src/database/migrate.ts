import 'reflect-metadata';
import '../config/load-env';
import { createDataSource } from './database.config';

async function main(): Promise<void> {
  const database = process.env.DATABASE_PATH?.trim() || 'nextchat.sqlite';
  const dataSource = createDataSource(database);
  await dataSource.initialize();

  try {
    const migrations = await dataSource.runMigrations({ transaction: 'each' });

    if (migrations.length === 0) {
      console.log('No pending migrations.');
      return;
    }

    for (const migration of migrations) {
      console.log(`Ran migration ${migration.name}`);
    }
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error) => {
  console.error('Migration failed:', error);
  process.exitCode = 1;
});
