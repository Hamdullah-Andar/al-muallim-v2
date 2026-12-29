import { Router } from 'express';
import { protect, authorize } from '../middleware/authMiddleware';
import {
  createSupportMessage,
  getAllSupportMessages,
  updateSupportMessageStatus,
} from '../controllers/supportController';

const router = Router();

router.post('/', protect, createSupportMessage);
router.get('/', protect, authorize('admin'), getAllSupportMessages);
router.patch('/:id', protect, authorize('admin'), updateSupportMessageStatus);

export default router;
