import { User } from '../models/User.model.js';
import { Wallet } from '../models/Wallet.model.js';
import { Transaction } from '../models/Transaction.model.js';
import { AuditLog } from '../models/AuditLog.model.js';
import { RefreshToken } from '../models/RefreshToken.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalWallets,
    totalTransactions,
    successfulTransactions,
    failedTransactions,
    volumeAgg,
    monthlyAgg,
    recentTransactions,
  ] = await Promise.all([
    User.countDocuments({ role: 'USER' }),
    Wallet.countDocuments(),
    Transaction.countDocuments(),
    Transaction.countDocuments({ status: 'SUCCESS' }),
    Transaction.countDocuments({ status: 'FAILED' }),
    Transaction.aggregate([
      { $match: { status: 'SUCCESS' } },
      { $group: { _id: null, totalVolume: { $sum: '$amount' } } },
    ]),
    Transaction.aggregate([
      { $match: { status: 'SUCCESS' } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          volume: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 6 },
    ]),
    Transaction.find()
      .populate('senderId receiverId', 'fullName username email')
      .sort({ createdAt: -1 })
      .limit(8),
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyChart = monthlyAgg.map((m) => ({
    month: `${monthNames[m._id.month - 1]} ${m._id.year}`,
    volumeRupees: Math.round(m.volume / 100),
    count: m.count,
  }));

  res.status(200).json(
    new ApiResponse(
      200,
      {
        metrics: {
          totalUsers,
          totalWallets,
          totalTransactions,
          successfulTransactions,
          failedTransactions,
          totalVolumePaise: volumeAgg[0]?.totalVolume || 0,
        },
        monthlyChart,
        recentTransactions,
      },
      'Admin dashboard metrics fetched'
    )
  );
});

export const getAllUsers = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  const filter = { role: 'USER' };
  if (q) {
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ fullName: regex }, { username: regex }, { email: regex }, { phone: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  const userIds = users.map((u) => u._id);
  const wallets = await Wallet.find({ userId: { $in: userIds } }).lean();
  const walletMap = new Map(wallets.map((w) => [w.userId.toString(), w]));

  const enriched = users.map((u) => ({
    ...u,
    walletBalance: walletMap.get(u._id.toString())?.balance ?? 0,
    walletStatus: walletMap.get(u._id.toString())?.status ?? 'ACTIVE',
  }));

  res.status(200).json(new ApiResponse(200, { users: enriched }, 'Users fetched'));
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['ACTIVE', 'BLOCKED'].includes(status)) {
    throw new ApiError(400, 'Status must be ACTIVE or BLOCKED');
  }

  const target = await User.findById(req.params.id);
  if (!target) throw new ApiError(404, 'User not found');
  if (target.role === 'ADMIN') throw new ApiError(403, 'Cannot modify another administrator');

  target.status = status;
  await target.save();

  // If blocked, immediately revoke all active refresh tokens
  if (status === 'BLOCKED') {
    await RefreshToken.updateMany({ userId: target._id }, { isRevoked: true });
  }

  await AuditLog.create({
    actorId: req.user._id,
    action: status === 'BLOCKED' ? 'ADMIN_BLOCKED_USER' : 'ADMIN_UNBLOCKED_USER',
    targetId: target._id,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'] || '',
    details: { targetEmail: target.email, newStatus: status },
  });

  res.status(200).json(new ApiResponse(200, { user: target }, `User status updated to ${status}`));
});

export const getAllTransactions = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.type) filter.type = req.query.type;

  const transactions = await Transaction.find(filter)
    .populate('senderId receiverId', 'fullName username email')
    .sort({ createdAt: -1 })
    .limit(100);

  res.status(200).json(new ApiResponse(200, { transactions }, 'All transactions fetched'));
});

export const getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await AuditLog.find()
    .populate('actorId', 'fullName username email role')
    .sort({ createdAt: -1 })
    .limit(100);

  res.status(200).json(new ApiResponse(200, { logs }, 'Audit logs fetched'));
});