import { Router } from 'express';
import * as qrController from '../controllers/qr.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { resolveQrSchema } from '../validators/qr.validator.js';

const router = Router();
router.use(authenticate);

router.get('/my-code', qrController.getMyQrCode);
router.post('/resolve', validate(resolveQrSchema), qrController.resolveQrCode);

export default router;