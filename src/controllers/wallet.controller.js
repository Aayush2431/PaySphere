import { Wallet } from '../models/Wallet.model.js';
import { LedgerEntry } from '../models/LedgerEntry.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getWallet = asyncHandler(async (req, res) => {
  const wallet = await Wallet.findOne({ userId: req.user._id });
  if (!wallet) throw new ApiError(404, 'Wallet not found');

  const [stats] = await LedgerEntry.aggregate([
    { $match: { walletId: wallet._id } },
    {
      $group: {
        _id: null,
        totalCredited: { $sum: { $cond: [{ $eq: ['$entryType', 'CREDIT'] }, '$amount', 0] } },
        totalDebited: { $sum: { $cond: [{ $eq: ['$entryType', 'DEBIT'] }, '$amount', 0] } },
        entryCount: { $sum: 1 },
      },
    },
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        wallet,
        stats: stats || { totalCredited: 0, totalDebited: 0, entryCount: 0 },
      },
      'Wallet details fetched'
    )
  );
});

export const getBalance = asyncHandler(async (req, res) => {
  const wallet = await Wallet.findOne({ userId: req.user._id }).select('balance currency status');
  if (!wallet) throw new ApiError(404, 'Wallet not found');
  res.status(200).json(new ApiResponse(200, { balance: wallet.balance, currency: wallet.currency }, 'Balance fetched'));
});

export const getStatement = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
  const skip = (page - 1) * limit;

  const wallet = await Wallet.findOne({ userId: req.user._id });
  if (!wallet) throw new ApiError(404, 'Wallet not found');

  const [entries, total] = await Promise.all([
    LedgerEntry.find({ walletId: wallet._id })
      .populate('transactionId', 'transactionId type status description referenceNumber')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    LedgerEntry.countDocuments({ walletId: wallet._id }),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      { entries, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
      'Wallet statement fetched'
    )
  );
});