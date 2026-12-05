import 'reflect-metadata';
import '../config/load-env';
import { createDataSource } from './database.config';

/** DataSource used by TypeORM CLIs and tooling. */
export default createDataSource(process.env.DATABASE_PATH?.trim() || 'nextchat.sqlite');
