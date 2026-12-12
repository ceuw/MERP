import { Router } from 'express';
import { listCustomers, getCustomer, createCustomer, updateCustomer } from '../controllers/customerController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);
router.get('/', listCustomers);
router.post('/', createCustomer);
router.get('/:id', getCustomer);
router.patch('/:id', updateCustomer);
export default router;
