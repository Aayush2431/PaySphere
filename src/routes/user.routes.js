import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { updateProfileSchema } from '../validators/auth.validator.js';

const router = Router();

router.use(authenticate);
router.get('/search', userController.searchUsers);
router.put('/profile', validate(updateProfileSchema), userController.updateProfile);
router.get('/:id', userController.getUserById);

export default router;