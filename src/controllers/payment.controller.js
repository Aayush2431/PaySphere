import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as paymentService from '../services/payment.service.js';

export const createOrder = asyncHandler(async (req, res) => {
  const result = await paymentService.createPaymentOrder({
    userId: req.user._id,
    amountRupees: req.body.amount,
    meta: { ip: req.ip, userAgent: req.headers['user-agent'] || '' },
  });
  res.status(201).json(new ApiResponse(201, result, 'Payment order created'));
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const result = await paymentService.verifyAndCapturePayment({
    userId: req.user._id,
    razorpayOrderId: req.body.razorpay_order_id,
    razorpayPaymentId: req.body.razorpay_payment_id,
    razorpaySignature: req.body.razorpay_signature,
    meta: { ip: req.ip, userAgent: req.headers['user-agent'] || '' },
  });
  res.status(200).json(new ApiResponse(200, result, 'Payment verified and demo wallet credited'));
});

export const webhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'] || '';
  const result = await paymentService.handleRazorpayWebhook({
    rawBody: req.rawBody || JSON.stringify(req.body),
    signature,
    payload: req.body,
  });
  res.status(200).json(new ApiResponse(200, result, 'Webhook acknowledged'));
});