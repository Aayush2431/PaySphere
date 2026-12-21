import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { User } from '../models/User.model.js';
import { Wallet } from '../models/Wallet.model.js';
import { Transaction } from '../models/Transaction.model.js';
import { LedgerEntry } from '../models/LedgerEntry.model.js';
import { Notification } from '../models/Notification.model.js';
import { AuditLog } from '../models/AuditLog.model.js';
import { ApiError } from '../utils/ApiError.js';

export const executeP2PTransfer = async ({
  senderId,
  receiverId,
  amountRupees,
  description,
  type = 'P2P_TRANSFER',
  idempotencyKey,
  meta,
}) => {
  // 1. Prevent self-transfer
  if (senderId.toString() === receiverId.toString()) {
    throw new ApiError(400, 'You cannot transfer money to your own wallet');
  }

  // 2. Convert INR to integer paise safely
  const amountPaise = Math.round(Number(amountRupees) * 100);
  if (!Number.isInteger(amountPaise) || amountPaise < 100) {
    throw new ApiError(400, 'Minimum transfer amount is ₹1.00');
  }

  // 3. Idempotency check (prevents duplicate charges on double-click / retries)
  if (idempotencyKey) {
    const existingTxn = await Transaction.findOne({ idempotencyKey }).populate(
      'senderId receiverId',
      'fullName username email phone'
    );
    if (existingTxn) {
      return { transaction: existingTxn, idempotentReplay: true };
    }
  }

  // 4. Verify recipient exists and is active
  const receiver = await User.findOne({ _id: receiverId, status: 'ACTIVE', role: 'USER' });
  if (!receiver) {
    throw new ApiError(404, 'Recipient account not found or inactive');
  }

  const session = await mongoose.startSession();
  let createdTxn;

  try {
    await session.withTransaction(async () => {
      const senderWallet = await Wallet.findOne({ userId: senderId }).session(session);
      const receiverWallet = await Wallet.findOne({ userId: receiverId }).session(session);

      if (!senderWallet || senderWallet.status !== 'ACTIVE') {
        throw new ApiError(403, 'Your wallet is currently inactive or frozen');
      }
      if (!receiverWallet || receiverWallet.status !== 'ACTIVE') {
        throw new ApiError(400, 'Recipient wallet is unavailable');
      }
      if (senderWallet.balance < amountPaise) {
        throw new ApiError(400, 'Insufficient wallet balance');
      }

      const senderBefore = senderWallet.balance;
      const senderAfter = senderBefore - amountPaise;
      const receiverBefore = receiverWallet.balance;
      const receiverAfter = receiverBefore + amountPaise;

      // Atomic balance updates
      senderWallet.balance = senderAfter;
      receiverWallet.balance = receiverAfter;
      await senderWallet.save({ session });
      await receiverWallet.save({ session });

      const txnCode = `TXN-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const refNum = `REF-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

      const [txn] = await Transaction.create(
        [
          {
            transactionId: txnCode,
            idempotencyKey: idempotencyKey || undefined,
            senderId,
            receiverId,
            amount: amountPaise,
            type,
            status: 'SUCCESS',
            paymentMethod: 'WALLET',
            description,
            referenceNumber: refNum,
          },
        ],
        { session }
      );

      // Double-entry ledger: DEBIT sender + CREDIT receiver
      await LedgerEntry.create(
        [
          {
            transactionId: txn._id,
            walletId: senderWallet._id,
            userId: senderId,
            entryType: 'DEBIT',
            amount: amountPaise,
            balanceBefore: senderBefore,
            balanceAfter: senderAfter,
          },
          {
            transactionId: txn._id,
            walletId: receiverWallet._id,
            userId: receiverId,
            entryType: 'CREDIT',
            amount: amountPaise,
            balanceBefore: receiverBefore,
            balanceAfter: receiverAfter,
          },
        ],
        { session, ordered: true }
      );

      createdTxn = txn;
    });
  } finally {
    await session.endSession();
  }

  const populatedTxn = await Transaction.findById(createdTxn._id).populate(
    'senderId receiverId',
    'fullName username email phone'
  );

  const formattedAmt = `₹${(amountPaise / 100).toFixed(2)}`;

  // Post-commit notifications & audit trail
  await Promise.all([
    Notification.create([
      {
        userId: senderId,
        title: 'Money Sent',
        message: `You sent ${formattedAmt} to ${receiver.fullName} (@${receiver.username}).`,
        type: 'TRANSFER_SENT',
        metadata: { transactionId: populatedTxn._id },
      },
      {
        userId: receiverId,
        title: 'Money Received',
        message: `You received ${formattedAmt} from ${populatedTxn.senderId.fullName}.`,
        type: 'TRANSFER_RECEIVED',
        metadata: { transactionId: populatedTxn._id },
      },
    ]),
    AuditLog.create({
      actorId: senderId,
      action: 'P2P_TRANSFER_EXECUTED',
      targetId: receiverId,
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
      details: { transactionId: populatedTxn.transactionId, amountPaise },
    }),
  ]);

  return { transaction: populatedTxn, idempotentReplay: false };
};