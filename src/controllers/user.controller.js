import { User } from '../models/User.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sanitizeUser } from '../services/auth.service.js';

export const searchUsers = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  if (q.length < 2) {
    return res.status(200).json(new ApiResponse(200, { users: [] }, 'Enter at least 2 characters'));
  }

  const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const users = await User.find({
    _id: { $ne: req.user._id },
    role: 'USER',
    status: 'ACTIVE',
    $or: [{ email: regex }, { phone: regex }, { username: regex }, { fullName: regex }],
  })
    .select('_id fullName username email phone qrCodeId')
    .limit(10);

  res.status(200).json(new ApiResponse(200, { users }, 'Users fetched'));
});

export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, status: 'ACTIVE' }).select(
    '_id fullName username email phone qrCodeId'
  );
  if (!user) throw new ApiError(404, 'Recipient not found');
  res.status(200).json(new ApiResponse(200, { user }, 'User fetched'));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.fullName) updates.fullName = req.body.fullName;
  if (req.body.phone) updates.phone = req.body.phone;

  const updated = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
  res.status(200).json(new ApiResponse(200, { user: sanitizeUser(updated) }, 'Profile updated'));
});