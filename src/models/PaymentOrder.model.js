import mongoose from 'mongoose';

const paymentOrderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    razorpayOrderId: { type: String, required: true, unique: true },
    razorpayPaymentId: { type: String, unique: true, sparse: true },
    razorpaySignature: { type: String },
    amount: { type: Number, required: true, min: 100 },
    currency: { type: String, default: 'INR' },
    status: { type: String, enum: ['CREATED', 'CAPTURED', 'FAILED'], default: 'CREATED' },
    webhookProcessed: { type: Boolean, default: false },
    mode: { type: String, enum: ['RAZORPAY_TEST', 'MOCK_DEV'], required: true },
  },
  { timestamps: true }
);

paymentOrderSchema.index({ userId: 1, createdAt: -1 });

export const PaymentOrder = mongoose.model('PaymentOrder', paymentOrderSchema);