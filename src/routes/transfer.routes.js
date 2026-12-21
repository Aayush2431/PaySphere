import { Router } from 'express';
import * as transferController from '../controllers/transfer.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createTransferSchema } from '../validators/transfer.validator.js';

const router = Router();
router.use(authenticate);

router.post('/', validate(createTransferSchema), transferController.createTransfer);
router.get('/', transferController.getTransfers);
router.get('/:id', transferController.getTransferById);

export default router;