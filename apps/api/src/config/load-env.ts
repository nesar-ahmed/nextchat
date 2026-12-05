import { resolve } from 'node:path';
import { config } from 'dotenv';

/** Loads apps/api/.env for standalone scripts; Nest loads it through ConfigModule. */
config({ path: resolve(__dirname, '../../.env'), quiet: true });
