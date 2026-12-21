import QRCode from 'qrcode';
import { User } from '../models/User.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getMyQrCode = asyncHandler(async (req, res) => {
  const payload = `paysphere://pay?id=${req.user.qrCodeId}`;

  const qrImageDataUrl = await QRCode.toDataURL(payload, {
    width: 320,
    margin: 2,
    color: {
      dark: '#0f172a', // PaySphere Navy
      light: '#ffffff',
    },
  });

  res.status(200).json(
    new ApiResponse(
      200,
      {
        qrCodeId: req.user.qrCodeId,
        payload,
        qrImageDataUrl,
        owner: {
          fullName: req.user.fullName,
          username: req.user.username,
        },
      },
      'QR code generated successfully'
    )
  );
});

export const resolveQrCode = asyncHandler(async (req, res) => {
  const raw = req.body.qrData.trim();
  let qrCodeId = raw;

  // Support both full URI (paysphere://pay?id=PS_USR_...) and raw opaque ID
  if (raw.startsWith('paysphere://pay')) {
    try {
      const parsed = new URL(raw);
      qrCodeId = parsed.searchParams.get('id') || '';
    } catch {
      throw new ApiError(400, 'Malformed PaySphere QR code');
    }
  }

  if (!qrCodeId || !qrCodeId.startsWith('PS_USR_')) {
    throw new ApiError(400, 'Unrecognized QR code. Please scan a valid PaySphere QR.');
  }

  const recipient = await User.findOne({ qrCodeId, status: 'ACTIVE', role: 'USER' }).select(
    '_id fullName username email phone qrCodeId'
  );

  if (!recipient) {
    throw new ApiError(404, 'No active PaySphere user found for this QR code');
  }

  if (recipient._id.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot scan your own QR code to pay yourself');
  }

  res.status(200).json(new ApiResponse(200, { recipient }, 'QR code resolved'));
});