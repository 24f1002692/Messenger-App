// Entry point for `npm test`: checks the test database, applies migrations, runs every test.
import 'dotenv/config';
import { spawnSync } from 'node:child_process';

const url = process.env.TEST_DATABASE_URL;

// The tests DELETE ALL USERS, so only run against a database with "test" in its name.
if (!url || !new URL(url).pathname.includes('test')) {
    console.error('Set TEST_DATABASE_URL to a separate database whose name contains "test".');
    process.exit(1);
}

function run(command, args, options = {}) {
    const result = spawnSync(command, args, { stdio: 'inherit', ...options });
    if (result.status !== 0) process.exit(result.status ?? 1);
}

const env = { ...process.env, DATABASE_URL: url };
run('npx prisma generate', [], { shell: true, env });          // keeps the client in step with the schema
run('npx prisma migrate deploy', [], { shell: true, env });    // creates/updates the test tables
run(process.execPath, ['--import', './tests/setup.js', '--test', '--test-concurrency=1', 'tests/**/*.test.js']);
