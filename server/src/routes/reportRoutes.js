import { Router } from 'express';
import { getProfitOverview, getSalesByDate, getSalesByChannel, getBestSellers, getInventoryValuation, getExpensesByCategory, getCashFlow } from '../controllers/reportController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);
router.get('/profit-overview', getProfitOverview);
router.get('/sales-by-date', getSalesByDate);
router.get('/sales-by-channel', getSalesByChannel);
router.get('/best-sellers', getBestSellers);
router.get('/inventory-valuation', getInventoryValuation);
router.get('/expenses-by-category', getExpensesByCategory);
router.get('/cash-flow', getCashFlow);
export default router;
