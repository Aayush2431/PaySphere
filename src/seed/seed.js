import argon2 from 'argon2';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.model.js';
import { Wallet } from '../models/Wallet.model.js';
import { Transaction } from '../models/Transaction.model.js';
import { LedgerEntry } from '../models/LedgerEntry.model.js';
import { Notification } from '../models/Notification.model.js';

const seed = async () => {
  if (env.nodeEnv === 'production') {
    console.error('[SEED] Refusing to run seed script in production environment.');
    process.exit(1);
  }

  await connectDB();

  const existingCount = await User.countDocuments();
  if (existingCount > 0) {
    console.log(`[SEED] Database already has ${existingCount} users. Skipping to protect existing data.`);
    await mongoose.disconnect();
    return;
  }

  const adminHash = await argon2.hash('Admin@123', { type: argon2.argon2id });
  const userHash = await argon2.hash('Demo@123', { type: argon2.argon2id });

  const admin = await User.create({
    fullName: 'PaySphere Admin',
    username: 'admin',
    email: 'admin@paysphere.dev',
    phone: '9000000000',
    passwordHash: adminHash,
    role: 'ADMIN',
    isEmailVerified: true,
  });

  const demoProfiles = [
    { fullName: 'Aarav Sharma', username: 'aarav', email: 'aarav@paysphere.dev', phone: '9876543210' },
    { fullName: 'Priya Patel', username: 'priya', email: 'priya@paysphere.dev', phone: '9876543211' },
    { fullName: 'Rohan Verma', username: 'rohan', email: 'rohan@paysphere.dev', phone: '9876543212' },
    { fullName: 'Ananya Iyer', username: 'ananya', email: 'ananya@paysphere.dev', phone: '9876543213' },
    { fullName: 'Vikram Nair', username: 'vikram', email: 'vikram@paysphere.dev', phone: '9876543214' },
  ];

  const users = [];
  const wallets = [];

  for (const profile of demoProfiles) {
    const user = await User.create({ ...profile, passwordHash: userHash, role: 'USER', isEmailVerified: true });
    const wallet = await Wallet.create({ userId: user._id, balance: 1000000 }); // ₹10,000.00 in paise
    users.push(user);
    wallets.push(wallet);

    const txn = await Transaction.create({
      transactionId: `TXN-SEED-${user.username.toUpperCase()}`,
      receiverId: user._id,
      amount: 1000000,
      type: 'WALLET_TOPUP',
      status: 'SUCCESS',
      paymentMethod: 'MOCK_DEV',
      description: 'Initial academic demo wallet credit',
      referenceNumber: `REF-SEED-${Date.now()}`,
    });

    await LedgerEntry.create({
      transactionId: txn._id,
      walletId: wallet._id,
      userId: user._id,
      entryType: 'CREDIT',
      amount: 1000000,
      balanceBefore: 0,
      balanceAfter: 1000000,
    });

    await Notification.create({
      userId: user._id,
      title: 'Welcome to PaySphere!',
      message: 'Your demo wallet has been credited with ₹10,000.00 for testing.',
      type: 'TOPUP',
    });
  }

  console.log('[SEED] Successfully seeded 1 admin and 5 demo users with ₹10,000.00 demo wallets.');
  console.log('Admin Login: admin@paysphere.dev / Admin@123');
  console.log('Demo User Login: aarav@paysphere.dev / Demo@123');
  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('[SEED] Failed:', err);
  process.exit(1);
});