import { Router } from 'express';
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  archiveProduct,
  getProductMeta,
  getInventorySummary,
} from '../controllers/productController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/meta', getProductMeta);
router.get('/summary', getInventorySummary);
router.get('/', listProducts);
router.post('/', createProduct);
router.get('/:id', getProduct);
router.patch('/:id', updateProduct);
router.delete('/:id', archiveProduct);

export default router;
