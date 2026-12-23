import { Router } from 'express';
import { protect } from '../middleware/authMiddleware';
import {
  getClassBooks,
  getPersonalBooks,
  uploadBook,
  getBookFile,
  deleteBook,
} from '../controllers/libraryController';

const router = Router();

router.get('/file/:id', getBookFile);
router.get('/class/:classId', protect, getClassBooks);
router.get('/personal', protect, getPersonalBooks);
router.post('/upload', protect, uploadBook);
router.delete('/:id', protect, deleteBook);

export default router;
