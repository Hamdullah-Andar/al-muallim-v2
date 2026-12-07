import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { Assignment, BookProgress, Submission } from '../models';

/**
 * GET /api/book-progress
 * Fetch all persistent reading bookmarks for the logged-in student
 */
export const getMyBookProgress = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const studentId = req.user?.id;
    if (!studentId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const list = await BookProgress.findAll({
      where: { studentId },
      order: [['lastReadAt', 'DESC']],
    });

    res.status(200).json({
      success: true,
      count: list.length,
      data: list,
    });
  } catch (error) {
    console.error('Error fetching book progress:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch book progress',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * GET /api/book-progress/:bookId
 * Fetch persistent reading bookmark for a specific book
 */
export const getBookProgressById = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const studentId = req.user?.id;
    const { bookId } = req.params;

    if (!studentId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    if (typeof bookId !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid bookId' });
      return;
    }

    const progress = await BookProgress.findOne({
      where: { studentId, bookId },
    });

    res.status(200).json({
      success: true,
      data: progress || null,
    });
  } catch (error) {
    console.error('Error fetching book progress by id:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch book progress',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * POST /api/book-progress/sync
 * Persist reading portion bookmark and optionally update linked assignment submission
 */
export const syncBookProgress = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const studentId = req.user?.id;
    if (!studentId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { bookId, bookTitle, portionNumber, assignmentId } = req.body;
    if (!bookId || typeof bookId !== 'string') {
      res.status(400).json({ success: false, message: 'bookId is required' });
      return;
    }

    const parsedPortion = Math.max(1, Number(portionNumber) || 1);
    const now = new Date();

    let progress = await BookProgress.findOne({
      where: { studentId, bookId },
    });

    if (progress) {
      const prevCompleted = Number(progress.get('completedPortions')) || 0;
      const nextCompleted = Math.max(prevCompleted, parsedPortion);
      const nextCurrent = Math.min(120, Math.max(Number(progress.get('currentPortion')) || 1, parsedPortion + 1));

      await progress.update({
        bookTitle: bookTitle || progress.get('bookTitle'),
        completedPortions: nextCompleted,
        currentPortion: nextCurrent,
        lastReadAt: now,
      });
    } else {
      progress = await BookProgress.create({
        studentId,
        bookId,
        bookTitle: bookTitle || null,
        completedPortions: parsedPortion,
        currentPortion: Math.min(120, parsedPortion + 1),
        lastReadAt: now,
      });
    }

    // If linked to an assignment (Personal Reading Habit or Class Reading Assignment), also log today's submission
    if (assignmentId && typeof assignmentId === 'string') {
      const assignment = await Assignment.findByPk(assignmentId);
      if (assignment) {
        const dueDate = assignment.get('dueDate');
        const isLate = dueDate ? now > new Date(dueDate as any) : false;

        const existingSub = await Submission.findOne({
          where: { assignmentId, studentId },
        });

        if (existingSub) {
          const prevTd = (existingSub.get('trackerData') as any) || {};
          const prevVal = Number(prevTd.completedValue) || 0;
          existingSub.set('trackerData', {
            ...prevTd,
            isCompleted: true,
            completedValue: prevVal + 1,
            lastLoggedAt: now.toISOString(),
          });
          existingSub.set('submittedAt', now);
          existingSub.set('status', isLate ? 'late' : 'resubmitted');
          existingSub.changed('trackerData', true);
          await existingSub.save();
        } else {
          await Submission.create({
            assignmentId,
            studentId,
            content: null,
            fileUrl: null,
            trackerData: {
              isCompleted: true,
              completedValue: 1,
              lastLoggedAt: now.toISOString(),
            },
            submittedAt: now,
            status: isLate ? 'late' : 'submitted',
          });
        }
      }
    }

    res.status(200).json({
      success: true,
      message: 'Reading progress saved successfully',
      data: progress,
    });
  } catch (error) {
    console.error('Error syncing book progress:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to sync book progress',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
