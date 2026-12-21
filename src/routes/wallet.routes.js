import { Router } from 'express';
import * as walletController from '../controllers/wallet.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();
router.use(authenticate);

router.get('/', walletController.getWallet);
router.get('/balance', walletController.getBalance);
router.get('/statement', walletController.getStatement);

export default router;