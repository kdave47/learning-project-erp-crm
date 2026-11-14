// Guards the Customer 360 read aggregation and financial summary math.
// Run from backend/: node scripts/check-customer-profile.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });
dotenv.config({ path: path.join(__dirname, '../.env.local'), override: true });

// Ensure models are registered in mongoose
require('../src/models/coreModels/Admin');
const Client = require('../src/models/appModels/Client');
const Invoice = require('../src/models/appModels/Invoice');
const Payment = require('../src/models/appModels/Payment');
const read = require('../src/controllers/appControllers/clientController/read');

const marker = `check-360-${Date.now()}@test.local`;
await mongoose.connect(process.env.DATABASE);

try {
  // 1. Create a mock admin ID for createdBy
  const adminId = new mongoose.Types.ObjectId();

  // 2. Create test client
  const client = await Client.create({
    name: 'Test 360 Client',
    email: marker,
    phone: '+1 555-0199',
    country: 'US',
    address: '123 Market St',
    enabled: true,
  });

  // 3. Create test invoices
  // Invoice 1: $1000, fully paid
  const inv1 = await Invoice.create({
    createdBy: adminId,
    client: client._id,
    number: 9001,
    year: 2026,
    date: new Date('2026-01-01'),
    expiredDate: new Date('2026-01-31'),
    items: [{ itemName: 'Consulting', quantity: 1, price: 1000, total: 1000 }],
    subTotal: 1000,
    total: 1000,
    credit: 1000,
    currency: 'USD',
    paymentStatus: 'paid',
    removed: false,
  });

  // Invoice 2: $500, unpaid & overdue
  const inv2 = await Invoice.create({
    createdBy: adminId,
    client: client._id,
    number: 9002,
    year: 2026,
    date: new Date('2026-02-01'),
    expiredDate: new Date('2026-02-15'),
    items: [{ itemName: 'Development', quantity: 1, price: 500, total: 500 }],
    subTotal: 500,
    total: 500,
    credit: 0,
    currency: 'USD',
    paymentStatus: 'unpaid',
    isOverdue: true,
    removed: false,
  });

  // Invoice 3: $300, soft-deleted (should be excluded from totals & list)
  const inv3 = await Invoice.create({
    createdBy: adminId,
    client: client._id,
    number: 9003,
    year: 2026,
    date: new Date('2026-02-05'),
    expiredDate: new Date('2026-02-20'),
    items: [{ itemName: 'Canceled Work', quantity: 1, price: 300, total: 300 }],
    subTotal: 300,
    total: 300,
    credit: 0,
    currency: 'USD',
    paymentStatus: 'unpaid',
    removed: true,
  });

  // 4. Create test payments
  // Payment 1: $1000 against inv1
  await Payment.create({
    createdBy: adminId,
    client: client._id,
    invoice: inv1._id,
    number: 8001,
    amount: 1000,
    currency: 'USD',
    date: new Date('2026-01-15'),
    removed: false,
  });

  // Payment 2: $200, soft-deleted (should be excluded)
  await Payment.create({
    createdBy: adminId,
    client: client._id,
    invoice: inv1._id,
    number: 8002,
    amount: 200,
    currency: 'USD',
    date: new Date('2026-01-16'),
    removed: true,
  });

  // 5. Test controller invocation
  let body;
  let statusCode;
  const res = {
    status: (code) => {
      statusCode = code;
      return {
        json: (b) => {
          body = b;
        },
      };
    },
  };

  const req = {
    params: { id: client._id.toString() },
  };

  await read(Client, req, res);

  assert.strictEqual(statusCode, 200, `Expected HTTP 200, got ${statusCode}`);
  assert.strictEqual(body.success, true, 'Expected body.success to be true');
  assert.strictEqual(body.result.name, 'Test 360 Client');
  assert.strictEqual(body.result.email, marker);

  // Invoices checks
  assert.strictEqual(body.result.invoices.length, 2, 'Expected 2 active invoices (excluding soft-deleted)');
  assert.strictEqual(body.result.payments.length, 1, 'Expected 1 active payment (excluding soft-deleted)');

  // Financial summary checks
  const { financialSummary } = body.result;
  assert.strictEqual(financialSummary.totalBilled, 1500, `Expected totalBilled 1500, got ${financialSummary.totalBilled}`);
  assert.strictEqual(financialSummary.totalPaid, 1000, `Expected totalPaid 1000, got ${financialSummary.totalPaid}`);
  assert.strictEqual(financialSummary.totalOutstanding, 500, `Expected totalOutstanding 500, got ${financialSummary.totalOutstanding}`);
  assert.strictEqual(financialSummary.totalOverdue, 500, `Expected totalOverdue 500, got ${financialSummary.totalOverdue}`);
  assert.strictEqual(financialSummary.overdueCount, 1, `Expected overdueCount 1, got ${financialSummary.overdueCount}`);

  console.log('PASS: Customer 360 aggregation returns accurate financials and respects soft deletes');
} catch (err) {
  console.error('FAIL:', err);
  process.exitCode = 1;
} finally {
  const client = await Client.findOne({ email: marker });
  if (client) {
    await Invoice.deleteMany({ client: client._id });
    await Payment.deleteMany({ client: client._id });
    await Client.deleteOne({ _id: client._id });
  }
  await mongoose.disconnect();
}
