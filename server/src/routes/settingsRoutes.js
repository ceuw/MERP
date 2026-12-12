import { Router } from 'express';
import { getBusinessSettings, updateBusinessSettings } from '../controllers/settingsController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.get('/business', getBusinessSettings);
router.patch('/business', protect, updateBusinessSettings);
export default router;
