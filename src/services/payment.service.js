import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { razorpayInstance, isRazorpayConfigured } from '../config/razorpay.js';
import { PaymentOrder } from '../models/PaymentOrder.model.js';
import { Wallet } from '../models/Wallet.model.js';
import { Transaction } from '../models/Transaction.model.js';
import { LedgerEntry } from '../models/LedgerEntry.model.js';
import { Notification } from '../models/Notification.model.js';
import { AuditLog } from '../models/AuditLog.model.js';
import { ApiError } from '../utils/ApiError.js';

const timingSafeHexEqual = (a, b) => {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
};

/**
 * Atomically marks a PaymentOrder as CAPTURED and credits the user's demo wallet.
 * Safe to call from both /verify and /webhook — idempotent if already CAPTURED.
 */
const settleCapturedOrder = async ({ order, paymentId, signature, viaWebhook = false, meta = {} }) => {
  if (order.status === 'CAPTURED') {
    if (viaWebhook && !order.webhookProcessed) {
      order.webhookProcessed = true;
      await order.save();
    }
    return { order, alreadySettled: true };
  }

  const session = await mongoose.startSession();
  let createdTxn;

  try {
    await session.withTransaction(async () => {
      const freshOrder = await PaymentOrder.findById(order._id).session(session);
      if (freshOrder.status === 'CAPTURED') return;

      const wallet = await Wallet.findOne({ userId: freshOrder.userId }).session(session);
      if (!wallet) throw new ApiError(404, 'User wallet not found');

      const balanceBefore = wallet.balance;
      const balanceAfter = balanceBefore + freshOrder.amount;

      wallet.balance = balanceAfter;
      await wallet.save({ session });

      freshOrder.status = 'CAPTURED';
      freshOrder.razorpayPaymentId = paymentId;
      if (signature) freshOrder.razorpaySignature = signature;
      if (viaWebhook) freshOrder.webhookProcessed = true;
      await freshOrder.save({ session });

      const txnCode = `TXN-TOPUP-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const [txn] = await Transaction.create(
        [
          {
            transactionId: txnCode,
            senderId: null,
            receiverId: freshOrder.userId,
            amount: freshOrder.amount,
            type: 'WALLET_TOPUP',
            status: 'SUCCESS',
            paymentMethod: freshOrder.mode,
            description:
              freshOrder.mode === 'RAZORPAY_TEST'
                ? 'Demo wallet top-up via Razorpay Test Mode'
                : 'Demo wallet top-up via Local Dev Mock Mode',
            referenceNumber: paymentId,
          },
        ],
        { session }
      );

      await LedgerEntry.create(
        [
          {
            transactionId: txn._id,
            walletId: wallet._id,
            userId: freshOrder.userId,
            entryType: 'CREDIT',
            amount: freshOrder.amount,
            balanceBefore,
            balanceAfter,
          },
        ],
        { session }
      );

      createdTxn = txn;
    });
  } finally {
    await session.endSession();
  }

  const updatedOrder = await PaymentOrder.findById(order._id);
  const formattedAmt = `₹${(updatedOrder.amount / 100).toFixed(2)}`;

  await Promise.all([
    Notification.create({
      userId: updatedOrder.userId,
      title: 'Demo Wallet Credited',
      message: `${formattedAmt} added to your PaySphere demo wallet (${updatedOrder.mode}).`,
      type: 'TOPUP',
      metadata: { orderId: updatedOrder.razorpayOrderId, transactionId: createdTxn?._id },
    }),
    AuditLog.create({
      actorId: updatedOrder.userId,
      action: viaWebhook ? 'PAYMENT_WEBHOOK_CAPTURED' : 'PAYMENT_VERIFIED_CAPTURED',
      ipAddress: meta.ip || '',
      userAgent: meta.userAgent || '',
      details: {
        orderId: updatedOrder.razorpayOrderId,
        paymentId,
        amountPaise: updatedOrder.amount,
        mode: updatedOrder.mode,
      },
    }),
  ]);

  return { order: updatedOrder, transaction: createdTxn, alreadySettled: false };
};

export const createPaymentOrder = async ({ userId, amountRupees, meta }) => {
  const amountPaise = Math.round(Number(amountRupees) * 100);
  if (!Number.isInteger(amountPaise) || amountPaise < 1000) {
    throw new ApiError(400, 'Minimum top-up amount is ₹10.00');
  }

  const receipt = `rcpt_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

  if (isRazorpayConfigured) {
    const rzpOrder = await razorpayInstance.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes: { userId: userId.toString(), environment: 'ACADEMIC_TEST_MODE' },
    });

    const paymentOrder = await PaymentOrder.create({
      userId,
      razorpayOrderId: rzpOrder.id,
      amount: amountPaise,
      currency: 'INR',
      status: 'CREATED',
      mode: 'RAZORPAY_TEST',
    });

    await AuditLog.create({
      actorId: userId,
      action: 'RAZORPAY_ORDER_CREATED',
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
      details: { orderId: rzpOrder.id, amountPaise },
    });

    return {
      mode: 'RAZORPAY_TEST',
      keyId: env.razorpayKeyId,
      orderId: paymentOrder.razorpayOrderId,
      amount: paymentOrder.amount,
      currency: paymentOrder.currency,
    };
  }

  // Clearly labelled Local Dev Mock Mode (when Razorpay test keys are not set)
  if (env.nodeEnv === 'production') {
    throw new ApiError(503, 'Payment gateway is not configured');
  }

  const mockOrderId = `order_mock_${crypto.randomBytes(8).toString('hex')}`;
  const paymentOrder = await PaymentOrder.create({
    userId,
    razorpayOrderId: mockOrderId,
    amount: amountPaise,
    currency: 'INR',
    status: 'CREATED',
    mode: 'MOCK_DEV',
  });

  return {
    mode: 'MOCK_DEV',
    keyId: null,
    orderId: paymentOrder.razorpayOrderId,
    amount: paymentOrder.amount,
    currency: paymentOrder.currency,
    notice: 'LOCAL DEVELOPMENT MOCK MODE — Razorpay test keys are not configured.',
  };
};

export const verifyAndCapturePayment = async ({
  userId,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  meta,
}) => {
  const order = await PaymentOrder.findOne({ razorpayOrderId, userId });
  if (!order) throw new ApiError(404, 'Payment order not found');

  if (order.mode === 'MOCK_DEV') {
    if (env.nodeEnv === 'production') {
      throw new ApiError(403, 'Mock payment mode is disabled in production');
    }
    return settleCapturedOrder({
      order,
      paymentId: razorpayPaymentId || `pay_mock_${crypto.randomBytes(6).toString('hex')}`,
      signature: 'MOCK_DEV_UNVERIFIED',
      viaWebhook: false,
      meta,
    });
  }

  // Server-side HMAC SHA256 verification for Razorpay Test Mode
  const expectedSignature = crypto
    .createHmac('sha256', env.razorpayKeySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  if (!timingSafeHexEqual(expectedSignature, razorpaySignature)) {
    order.status = 'FAILED';
    await order.save();
    await AuditLog.create({
      actorId: userId,
      action: 'PAYMENT_SIGNATURE_FAILED',
      status: 'FAILURE',
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
      details: { razorpayOrderId, razorpayPaymentId },
    });
    throw new ApiError(400, 'Invalid Razorpay payment signature');
  }

  // Verify live payment status directly with Razorpay API
  const rzpPayment = await razorpayInstance.payments.fetch(razorpayPaymentId);
  if (!rzpPayment || (rzpPayment.status !== 'captured' && rzpPayment.status !== 'authorized')) {
    throw new ApiError(400, `Payment not completed on Razorpay (status: ${rzpPayment?.status || 'unknown'})`);
  }

  return settleCapturedOrder({
    order,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature,
    viaWebhook: false,
    meta,
  });
};

export const handleRazorpayWebhook = async ({ rawBody, signature, payload }) => {
  if (!env.razorpayWebhookSecret) {
    throw new ApiError(503, 'Webhook secret is not configured');
  }

  const expectedSignature = crypto
    .createHmac('sha256', env.razorpayWebhookSecret)
    .update(rawBody)
    .digest('hex');

  if (!timingSafeHexEqual(expectedSignature, signature)) {
    throw new ApiError(400, 'Invalid webhook signature');
  }

  const event = payload?.event;
  if (event === 'payment.captured') {
    const paymentEntity = payload.payload?.payment?.entity;
    const order = await PaymentOrder.findOne({ razorpayOrderId: paymentEntity?.order_id });
    if (!order) return { ignored: true, reason: 'Order not found' };
    if (order.webhookProcessed) return { ignored: true, reason: 'Duplicate webhook ignored' };

    await settleCapturedOrder({
      order,
      paymentId: paymentEntity.id,
      signature,
      viaWebhook: true,
    });
    return { processed: true };
  }

  if (event === 'payment.failed') {
    const paymentEntity = payload.payload?.payment?.entity;
    await PaymentOrder.updateOne(
      { razorpayOrderId: paymentEntity?.order_id, status: 'CREATED' },
      { status: 'FAILED', webhookProcessed: true }
    );
    return { processed: true };
  }

  return { ignored: true, reason: `Unhandled event: ${event}` };
};