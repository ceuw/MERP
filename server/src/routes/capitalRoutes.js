import { Router } from 'express';
import { getCapitalMeta, listCapitalEntries, createCapitalEntry, deleteCapitalEntry } from '../controllers/capitalController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);
router.get('/meta', getCapitalMeta);
router.get('/', listCapitalEntries);
router.post('/', createCapitalEntry);
router.delete('/:id', deleteCapitalEntry);
export default router;
