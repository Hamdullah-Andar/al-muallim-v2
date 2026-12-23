import { Router } from 'express';
import {
  getTaskCatalog,
  createTaskCategory,
  updateTaskCategory,
  deleteTaskCategory,
  createTaskTemplate,
  updateTaskTemplate,
  deleteTaskTemplate,
} from '../controllers/taskCatalogController';
import { protect, authorize } from '../middleware/authMiddleware';

const router = Router();

router.use(protect as any);

router.get('/', getTaskCatalog as any);

router.post('/categories', authorize('admin') as any, createTaskCategory as any);
router.patch('/categories/:id', authorize('admin') as any, updateTaskCategory as any);
router.delete('/categories/:id', authorize('admin') as any, deleteTaskCategory as any);

router.post('/templates', authorize('admin') as any, createTaskTemplate as any);
router.patch('/templates/:id', authorize('admin') as any, updateTaskTemplate as any);
router.delete('/templates/:id', authorize('admin') as any, deleteTaskTemplate as any);

export default router;
