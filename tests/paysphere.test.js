import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import argon2 from 'argon2';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { User } from '../src/models/User.model.js';
import { Wallet } from '../src/models/Wallet.model.js';
import { Transaction } from '../src/models/Transaction.model.js';
import { LedgerEntry } from '../src/models/LedgerEntry.model.js';
import { PaymentOrder } from '../src/models/PaymentOrder.model.js';
import { Notification } from '../src/models/Notification.model.js';
import { AuditLog } from '../src/models/AuditLog.model.js';
import { RefreshToken } from '../src/models/RefreshToken.model.js';

const runId = Date.now().toString().slice(-6);
const userAEmail = `testa_${runId}@paysphere.test`;
const userBEmail = `testb_${runId}@paysphere.test`;
const adminEmail = `testadmin_${runId}@paysphere.test`;

let tokenA;
let tokenB;
let adminToken;
let userAId;
let userBId;
let userBQrId;
let adminId;

beforeAll(async () => {
  await connectDB();

  // Create a temporary admin for RBAC tests
  const hash = await argon2.hash('Admin@123', { type: argon2.argon2id });
  const admin = await User.create({
    fullName: 'Test Admin',
    username: `testadmin_${runId}`,
    email: adminEmail,
    phone: `91${runId}01`,
    passwordHash: hash,
    role: 'ADMIN',
  });
  adminId = admin._id;

  const loginRes = await request(app).post('/api/auth/login').send({
    email: adminEmail,
    password: 'Admin@123',
  });
  adminToken = loginRes.body.data.accessToken;
});

afterAll(async () => {
  const testIds = [userAId, userBId, adminId].filter(Boolean);
  await Promise.all([
    User.deleteMany({ _id: { $in: testIds } }),
    Wallet.deleteMany({ userId: { $in: testIds } }),
    Transaction.deleteMany({ $or: [{ senderId: { $in: testIds } }, { receiverId: { $in: testIds } }] }),
    LedgerEntry.deleteMany({ userId: { $in: testIds } }),
    PaymentOrder.deleteMany({ userId: { $in: testIds } }),
    Notification.deleteMany({ userId: { $in: testIds } }),
    AuditLog.deleteMany({ actorId: { $in: testIds } }),
    RefreshToken.deleteMany({ userId: { $in: testIds } }),
  ]);
  await mongoose.disconnect();
});

describe('1. Authentication, Wallet Provisioning & RBAC', () => {
  test('Registers User A and automatically creates a ₹0.00 demo wallet', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Test User A',
      username: `testa_${runId}`,
      email: userAEmail,
      phone: `92${runId}01`,
      password: 'Password@1',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.role).toBe('USER');

    tokenA = res.body.data.accessToken;
    userAId = res.body.data.user._id;

    const walletRes = await request(app)
      .get('/api/wallet/balance')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(walletRes.statusCode).toBe(200);
    expect(walletRes.body.data.balance).toBe(0);
  });

  test('Registers User B', async () => {
    const res = await request(app).post('/api/auth/register').send({
      fullName: 'Test User B',
      username: `testb_${runId}`,
      email: userBEmail,
      phone: `93${runId}01`,
      password: 'Password@1',
    });

    expect(res.statusCode).toBe(201);
    tokenB = res.body.data.accessToken;
    userBId = res.body.data.user._id;
    userBQrId = res.body.data.user.qrCodeId;
  });

  test('Rejects invalid login credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: userAEmail,
      password: 'WrongPassword@1',
    });
    expect(res.statusCode).toBe(401);
  });

  test('Rejects unauthorized API access without token', async () => {
    const res = await request(app).get('/api/wallet');
    expect(res.statusCode).toBe(401);
  });

  test('Blocks regular user from Admin APIs (403) and allows Admin (200)', async () => {
    const forbidden = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(forbidden.statusCode).toBe(403);

    const allowed = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allowed.statusCode).toBe(200);
    expect(allowed.body.data.metrics).toBeDefined();
  });
});

describe('2. Atomic P2P Transfers, Double-Entry Ledger & Idempotency', () => {
  beforeAll(async () => {
    // Seed ₹2,000.00 (200000 paise) into User A's wallet for transfer tests
    await Wallet.updateOne({ userId: userAId }, { balance: 200000 });
  });

  test('Prevents self-transfer', async () => {
    const res = await request(app)
      .post('/api/transfers')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ receiverId: userAId, amount: 100 });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/own wallet/i);
  });

  test('Prevents transfer when balance is insufficient', async () => {
    const res = await request(app)
      .post('/api/transfers')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ receiverId: userBId, amount: 5000 });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/insufficient/i);
  });

  test('Executes atomic transfer, creates balanced ledger entries, and prevents duplicates via Idempotency-Key', async () => {
    const idempotencyKey = crypto.randomUUID();

    // First transfer of ₹500.00 (50000 paise)
    const first = await request(app)
      .post('/api/transfers')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('Idempotency-Key', idempotencyKey)
      .send({ receiverId: userBId, amount: 500, description: 'Jest P2P test' });

    expect(first.statusCode).toBe(201);
    const txnId = first.body.data.transaction._id;

    // Replay with the exact same Idempotency-Key
    const replay = await request(app)
      .post('/api/transfers')
      .set('Authorization', `Bearer ${tokenA}`)
      .set('Idempotency-Key', idempotencyKey)
      .send({ receiverId: userBId, amount: 500, description: 'Jest P2P test' });

    expect(replay.statusCode).toBe(200);
    expect(replay.body.data.idempotentReplay).toBe(true);

    // Verify wallets changed ONLY once (₹2000 -> ₹1500 for A, ₹0 -> ₹500 for B)
    const [walletA, walletB, ledgerEntries] = await Promise.all([
      Wallet.findOne({ userId: userAId }),
      Wallet.findOne({ userId: userBId }),
      LedgerEntry.find({ transactionId: txnId }),
    ]);

    expect(walletA.balance).toBe(150000);
    expect(walletB.balance).toBe(50000);
    expect(ledgerEntries).toHaveLength(2);

    const debit = ledgerEntries.find((e) => e.entryType === 'DEBIT');
    const credit = ledgerEntries.find((e) => e.entryType === 'CREDIT');
    expect(debit.amount).toBe(50000);
    expect(credit.amount).toBe(50000);
  });
});

describe('3. QR Code Generation & Resolution', () => {
  test('Generates opaque QR code for User B and resolves it for User A', async () => {
    const myQr = await request(app)
      .get('/api/qr/my-code')
      .set('Authorization', `Bearer ${tokenB}`);

    expect(myQr.statusCode).toBe(200);
    expect(myQr.body.data.qrCodeId).toBe(userBQrId);
    expect(myQr.body.data.qrImageDataUrl).toMatch(/^data:image\/png;base64,/);

    const resolved = await request(app)
      .post('/api/qr/resolve')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ qrData: myQr.body.data.payload });

    expect(resolved.statusCode).toBe(200);
    expect(resolved.body.data.recipient._id).toBe(userBId);
  });

  test('Rejects scanning own QR code', async () => {
    const res = await request(app)
      .post('/api/qr/resolve')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ qrData: userBQrId });

    expect(res.statusCode).toBe(400);
  });
});

describe('4. Payment Gateway Verification & Logout', () => {
  test('Creates a payment order and rejects tampered signatures when Razorpay is configured', async () => {
    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ amount: 100 });

    expect(orderRes.statusCode).toBe(201);
    expect(orderRes.body.data.orderId).toBeDefined();

    if (orderRes.body.data.mode === 'RAZORPAY_TEST') {
      const badVerify = await request(app)
        .post('/api/payments/verify')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          razorpay_order_id: orderRes.body.data.orderId,
          razorpay_payment_id: 'pay_fake_12345',
          razorpay_signature: 'invalid_signature_hex',
        });
      expect(badVerify.statusCode).toBe(400);
    }
  });

  test('Logs out cleanly', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.statusCode).toBe(200);
  });
});