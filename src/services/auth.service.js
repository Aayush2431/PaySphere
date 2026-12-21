import crypto from 'node:crypto';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.model.js';
import { Wallet } from '../models/Wallet.model.js';
import { RefreshToken } from '../models/RefreshToken.model.js';
import { AuditLog } from '../models/AuditLog.model.js';
import { ApiError } from '../utils/ApiError.js';

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const signAccessToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpiresIn,
  });

const issueRefreshToken = async (userId, familyId = crypto.randomUUID()) => {
  const rawToken = crypto.randomBytes(48).toString('hex');
  await RefreshToken.create({
    userId,
    tokenHash: hashToken(rawToken),
    familyId,
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });
  return rawToken;
};

export const sanitizeUser = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  username: user.username,
  email: user.email,
  phone: user.phone,
  role: user.role,
  status: user.status,
  qrCodeId: user.qrCodeId,
  isEmailVerified: user.isEmailVerified,
  createdAt: user.createdAt,
});

export const registerUser = async (payload, meta) => {
  const existing = await User.findOne({
    $or: [{ email: payload.email }, { phone: payload.phone }, { username: payload.username }],
  });
  if (existing) throw new ApiError(409, 'Email, phone number, or username is already registered');

  const passwordHash = await argon2.hash(payload.password, { type: argon2.argon2id });

  const session = await mongoose.startSession();
  let createdUser;
  try {
    await session.withTransaction(async () => {
      const [user] = await User.create(
        [
          {
            fullName: payload.fullName,
            username: payload.username,
            email: payload.email,
            phone: payload.phone,
            passwordHash,
            role: 'USER', // Public registration can never create ADMIN
          },
        ],
        { session }
      );
      await Wallet.create([{ userId: user._id, balance: 0, currency: 'INR' }], { session });
      createdUser = user;
    });
  } finally {
    await session.endSession();
  }

  await AuditLog.create({
    actorId: createdUser._id,
    action: 'USER_REGISTERED',
    ipAddress: meta.ip,
    userAgent: meta.userAgent,
  });

  const accessToken = signAccessToken(createdUser);
  const refreshToken = await issueRefreshToken(createdUser._id);
  return { user: sanitizeUser(createdUser), accessToken, refreshToken };
};

export const loginUser = async ({ email, password }, meta) => {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) throw new ApiError(401, 'Invalid email or password');
  if (user.status === 'BLOCKED') throw new ApiError(403, 'Account is suspended');

  const valid = await argon2.verify(user.passwordHash, password);
  if (!valid) {
    await AuditLog.create({
      actorId: user._id,
      action: 'LOGIN_FAILED',
      status: 'FAILURE',
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
    });
    throw new ApiError(401, 'Invalid email or password');
  }

  const accessToken = signAccessToken(user);
  const refreshToken = await issueRefreshToken(user._id);

  await AuditLog.create({
    actorId: user._id,
    action: 'LOGIN_SUCCESS',
    ipAddress: meta.ip,
    userAgent: meta.userAgent,
  });

  return { user: sanitizeUser(user), accessToken, refreshToken };
};

export const rotateRefreshToken = async (rawToken) => {
  if (!rawToken) throw new ApiError(401, 'Refresh token missing');

  const stored = await RefreshToken.findOne({ tokenHash: hashToken(rawToken) });
  if (!stored) throw new ApiError(401, 'Invalid refresh token');

  // Theft detection: if a previously rotated token is reused, revoke the entire family
  if (stored.isRevoked) {
    await RefreshToken.updateMany({ familyId: stored.familyId }, { isRevoked: true });
    throw new ApiError(401, 'Refresh token reuse detected. Please log in again.');
  }

  if (stored.expiresAt < new Date()) throw new ApiError(401, 'Refresh token expired');

  const user = await User.findById(stored.userId);
  if (!user || user.status === 'BLOCKED') throw new ApiError(403, 'Account unavailable');

  const newRawToken = await issueRefreshToken(user._id, stored.familyId);
  stored.isRevoked = true;
  stored.replacedByToken = hashToken(newRawToken);
  await stored.save();

  return { user: sanitizeUser(user), accessToken: signAccessToken(user), refreshToken: newRawToken };
};

export const logoutUser = async (rawToken) => {
  if (!rawToken) return;
  await RefreshToken.updateOne({ tokenHash: hashToken(rawToken) }, { isRevoked: true });
};

export const requestPasswordReset = async (email) => {
  const user = await User.findOne({ email });
  if (!user) return { devResetToken: null }; // Prevent user enumeration

  const rawToken = crypto.randomBytes(32).toString('hex');
  user.resetPasswordTokenHash = hashToken(rawToken);
  user.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  return { devResetToken: env.nodeEnv === 'development' ? rawToken : null };
};

export const resetUserPassword = async ({ token, newPassword }) => {
  const user = await User.findOne({
    resetPasswordTokenHash: hashToken(token),
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');

  if (!user) throw new ApiError(400, 'Reset token is invalid or has expired');

  user.passwordHash = await argon2.hash(newPassword, { type: argon2.argon2id });
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  await user.save();

  // Revoke all active sessions after password reset
  await RefreshToken.updateMany({ userId: user._id }, { isRevoked: true });
};