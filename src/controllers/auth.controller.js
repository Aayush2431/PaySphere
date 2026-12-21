import { env } from '../config/env.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';

const cookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/api/auth',
};

export const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.registerUser(req.body, {
    ip: req.ip,
    userAgent: req.headers['user-agent'] || '',
  });
  res.cookie('refreshToken', refreshToken, cookieOptions);
  res.status(201).json(new ApiResponse(201, { user, accessToken }, 'Account created successfully'));
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.loginUser(req.body, {
    ip: req.ip,
    userAgent: req.headers['user-agent'] || '',
  });
  res.cookie('refreshToken', refreshToken, cookieOptions);
  res.status(200).json(new ApiResponse(200, { user, accessToken }, 'Login successful'));
});

export const refresh = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.rotateRefreshToken(req.cookies?.refreshToken);
  res.cookie('refreshToken', refreshToken, cookieOptions);
  res.status(200).json(new ApiResponse(200, { user, accessToken }, 'Session refreshed'));
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logoutUser(req.cookies?.refreshToken);
  res.clearCookie('refreshToken', { ...cookieOptions, maxAge: 0 });
  res.status(200).json(new ApiResponse(200, null, 'Logged out successfully'));
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { devResetToken } = await authService.requestPasswordReset(req.body.email);
  res.status(200).json(
    new ApiResponse(
      200,
      devResetToken ? { devModeSimulation: true, resetToken: devResetToken } : null,
      'If an account exists with this email, a password reset link has been generated.'
    )
  );
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetUserPassword(req.body);
  res.status(200).json(new ApiResponse(200, null, 'Password reset successful. Please log in.'));
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, { user: authService.sanitizeUser(req.user) }, 'Profile fetched'));
});