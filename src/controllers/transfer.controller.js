import { Transaction } from '../models/Transaction.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { executeP2PTransfer } from '../services/transfer.service.js';

export const createTransfer = asyncHandler(async (req, res) => {
  const idempotencyKey = req.headers['idempotency-key'] || null;
  const { transaction, idempotentReplay } = await executeP2PTransfer({
    senderId: req.user._id,
    receiverId: req.body.receiverId,
    amountRupees: req.body.amount,
    description: req.body.description,
    type: req.body.type,
    idempotencyKey,
    meta: { ip: req.ip, userAgent: req.headers['user-agent'] || '' },
  });

  res
    .status(idempotentReplay ? 200 : 201)
    .json(
      new ApiResponse(
        idempotentReplay ? 200 : 201,
        { transaction, idempotentReplay },
        idempotentReplay ? 'Duplicate request prevented; returning original transfer' : 'Transfer completed successfully'
      )
    );
});

export const getTransfers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter = {
    $or: [{ senderId: req.user._id }, { receiverId: req.user._id }],
  };

  if (req.query.type) filter.type = req.query.type;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) {
    const regex = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$and = [{ $or: [{ transactionId: regex }, { description: regex }, { referenceNumber: regex }] }];
  }
  if (req.query.startDate || req.query.endDate) {
    filter.createdAt = {};
    if (req.query.startDate) filter.createdAt.$gte = new Date(req.query.startDate);
    if (req.query.endDate) filter.createdAt.$lte = new Date(req.query.endDate);
  }

  const sortOrder = req.query.sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };

  const [transactions, total] = await Promise.all([
    Transaction.find(filter)
      .populate('senderId receiverId', 'fullName username email')
      .sort(sortOrder)
      .skip(skip)
      .limit(limit),
    Transaction.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      { transactions, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
      'Transactions fetched'
    )
  );
});

export const getTransferById = asyncHandler(async (req, res) => {
  const txn = await Transaction.findById(req.params.id).populate('senderId receiverId', 'fullName username email phone');
  if (!txn) throw new ApiError(404, 'Transaction not found');

  const isParticipant =
    txn.senderId?._id?.toString() === req.user._id.toString() ||
    txn.receiverId?._id?.toString() === req.user._id.toString() ||
    req.user.role === 'ADMIN';

  if (!isParticipant) throw new ApiError(403, 'You are not authorized to view this transaction');

  res.status(200).json(new ApiResponse(200, { transaction: txn }, 'Transaction details fetched'));
});