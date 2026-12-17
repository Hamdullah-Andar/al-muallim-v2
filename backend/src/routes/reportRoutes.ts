import { Router } from 'express';
import {
  generateStudentReportCardPdf,
  generateClassReportPdf,
  getClassAssignmentPerformance,
  downloadClassPerformanceExcel,
  downloadStudentPerformanceExcel,
} from '../controllers/reportController';
import { protect } from '../middleware/authMiddleware';

const router = Router();

router.use(protect as any);

router.get('/student/:studentId/pdf', generateStudentReportCardPdf as any);
router.get('/class/:classId/pdf', generateClassReportPdf as any);
router.get('/class/:classId/performance', getClassAssignmentPerformance as any);
router.get('/class/:classId/excel', downloadClassPerformanceExcel as any);
router.get('/class/:classId/student/:studentId/excel', downloadStudentPerformanceExcel as any);

export default router;
