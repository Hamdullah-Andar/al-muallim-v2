import { Router } from 'express';
import {
  getAdminOverview,
  getPendingTeachers,
  approveTeacherAccount,
  toggleUserActiveStatus,
  toggleAssignmentStatus,
  deleteAssignmentAdmin,
  toggleClassStatusAdmin,
  getSchoolAnalytics,
} from '../controllers/adminController';
import { protect, authorize } from '../middleware/authMiddleware';

const router = Router();

router.use(protect as any);
router.use(authorize('admin') as any);

router.get('/overview', getAdminOverview as any);
router.get('/analytics', getSchoolAnalytics as any);
router.get('/users/pending-teachers', getPendingTeachers as any);
router.patch('/users/:id/approve', approveTeacherAccount as any);
router.patch('/users/:id/status', toggleUserActiveStatus as any);
router.patch('/assignments/:id/status', toggleAssignmentStatus as any);
router.delete('/assignments/:id', deleteAssignmentAdmin as any);
router.patch('/classes/:id/status', toggleClassStatusAdmin as any);

export default router;
