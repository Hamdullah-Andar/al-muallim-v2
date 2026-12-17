import { Router } from 'express';
import {
  createClass,
  getClasses,
  getClassById,
  createSection,
  updateLiveClassroom,
} from '../controllers/classController';
import { protect, authorize, requireApprovedTeacher } from '../middleware/authMiddleware';

const router = Router();

// All class routes require a logged-in user!
router.use(protect as any);

// Read routes: Students, Teachers, Admins can view classes
router.get('/', getClasses);
router.get('/:id', getClassById);

// Create class: Admin or Approved Teacher!
router.post('/', authorize('admin', 'teacher') as any, requireApprovedTeacher as any, createClass);

// Create section: Admin or Approved Teacher
router.post('/:classId/sections', authorize('admin', 'teacher') as any, requireApprovedTeacher as any, createSection);

// Live virtual classroom (Jitsi / Zoom / Google Meet)
router.patch('/:id/live', authorize('admin', 'teacher') as any, requireApprovedTeacher as any, updateLiveClassroom);

export default router;
