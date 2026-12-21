import Razorpay from 'razorpay';
import { env } from './env.js';

export const isRazorpayConfigured = Boolean(env.razorpayKeyId && env.razorpayKeySecret);

export const razorpayInstance = isRazorpayConfigured
  ? new Razorpay({
      key_id: env.razorpayKeyId,
      key_secret: env.razorpayKeySecret,
    })
  : null;