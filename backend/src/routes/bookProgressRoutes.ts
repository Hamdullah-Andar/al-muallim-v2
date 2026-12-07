import { Router } from 'express';
import {
  getMyBookProgress,
  getBookProgressById,
  syncBookProgress,
} from '../controllers/bookProgressController';
import { protect } from '../middleware/authMiddleware';

const router = Router();

router.use(protect);

router.get('/', getMyBookProgress);
router.get('/:bookId', getBookProgressById);
router.post('/sync', syncBookProgress);

export default router;
