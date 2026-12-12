import { Router } from 'express';
import { listOrders, getOrder, createOrder, updateOrder, getOrderMeta } from '../controllers/orderController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);
router.get('/meta', getOrderMeta);
router.get('/', listOrders);
router.post('/', createOrder);
router.get('/:id', getOrder);
router.patch('/:id', updateOrder);
export default router;
