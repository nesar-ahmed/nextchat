import { createRequire } from 'node:module';

const REQUIRED_MAJOR = 22;
const nodeOnly = process.argv.includes('--node-only');
const currentMajor = Number.parseInt(process.versions.node.split('.')[0], 10);

if (currentMajor !== REQUIRED_MAJOR) {
  console.error('');
  console.error(`NextChat requires Node.js ${REQUIRED_MAJOR}.x.`);
  console.error(`Current version: ${process.version}`);
  console.error('');
  console.error('Switch to the required version before running the app:');
  console.error('  nvm use');
  console.error('  npm install');
  console.error('');
  process.exit(1);
}

if (nodeOnly) process.exit(0);

const require = createRequire(import.meta.url);

try {
  require('better-sqlite3');
} catch (error) {
  if (error?.code === 'ERR_DLOPEN_FAILED') {
    console.error('');
    console.error('The SQLite native module was built for a different Node.js version.');
    console.error(`Current version: ${process.version}`);
    console.error('');
    console.error('Rebuild it for Node.js 22:');
    console.error('  npm run db:rebuild');
    console.error('');
    process.exit(1);
  }
}
