import { Router } from 'express';
import {
  listPurchases,
  getPurchase,
  createPurchase,
  updatePurchasePayment,
  cancelPurchase,
  getPurchaseMeta,
} from '../controllers/purchaseController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/meta', getPurchaseMeta);
router.get('/', listPurchases);
router.post('/', createPurchase);
router.get('/:id', getPurchase);
router.patch('/:id', updatePurchasePayment);
router.post('/:id/cancel', cancelPurchase);

export default router;
