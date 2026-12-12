import { Router } from 'express';
import { listSuppliers, getSupplier, createSupplier, updateSupplier } from '../controllers/supplierController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.get('/', listSuppliers);
router.post('/', createSupplier);
router.get('/:id', getSupplier);
router.patch('/:id', updateSupplier);

export default router;
