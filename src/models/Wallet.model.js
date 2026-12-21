import mongoose from 'mongoose';

const walletSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    balance: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Wallet balance cannot be negative'],
      validate: { validator: Number.isInteger, message: 'Balance must be an integer in paise' },
    },
    currency: { type: String, default: 'INR', immutable: true },
    status: { type: String, enum: ['ACTIVE', 'FROZEN'], default: 'ACTIVE' },
  },
  { timestamps: true }
);

export const Wallet = mongoose.model('Wallet', walletSchema);