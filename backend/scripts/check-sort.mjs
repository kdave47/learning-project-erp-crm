// Guards the case-insensitive ordering in paginatedList (collation). Needs local Mongo.
// Run from backend/: npm run check:sort
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

const require = createRequire(import.meta.url);
dotenv.config({ path: '.env' });
dotenv.config({ path: '.env.local', override: true });

const Client = require('../src/models/appModels/Client');
const paginatedList = require('../src/controllers/middlewaresControllers/createCRUDController/paginatedList');

const marker = `check-sort-${Date.now()}@test.local`;
await mongoose.connect(process.env.DATABASE);
try {
  const names = ['apple', 'Banana', 'cherry', 'Apricot'];
  await Client.insertMany(names.map((name) => ({ name, email: marker })));

  let body;
  const res = { status: () => ({ json: (b) => (body = b) }) };
  const query = { sortBy: 'name', sortValue: '1', filter: 'email', equal: marker };
  await paginatedList(Client, { query }, res);

  assert.deepStrictEqual(
    body.result.map((c) => c.name),
    ['apple', 'Apricot', 'Banana', 'cherry']
  );
  console.log('PASS: customers sort case-insensitively');
} catch (err) {
  console.error('FAIL:', err.message);
  process.exitCode = 1;
} finally {
  await Client.deleteMany({ email: marker });
  await mongoose.disconnect();
}
