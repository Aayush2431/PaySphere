import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    transactionId: { type: String, required: true, unique: true },
    idempotencyKey: { type: String, unique: true, sparse: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: {
      type: Number,
      required: true,
      min: [1, 'Amount must be at least 1 paise'],
      validate: { validator: Number.isInteger, message: 'Amount must be an integer in paise' },
    },
    type: { type: String, enum: ['P2P_TRANSFER', 'WALLET_TOPUP', 'QR_PAYMENT'], required: true },
    status: { type: String, enum: ['PENDING', 'SUCCESS', 'FAILED', 'REVERSED'], default: 'PENDING' },
    paymentMethod: { type: String, enum: ['WALLET', 'RAZORPAY_TEST', 'MOCK_DEV'], required: true },
    description: { type: String, trim: true, maxlength: 200, default: '' },
    referenceNumber: { type: String, required: true },
  },
  { timestamps: true }
);

transactionSchema.index({ senderId: 1, createdAt: -1 });
transactionSchema.index({ receiverId: 1, createdAt: -1 });
transactionSchema.index({ status: 1, type: 1 });

export const Transaction = mongoose.model('Transaction', transactionSchema);