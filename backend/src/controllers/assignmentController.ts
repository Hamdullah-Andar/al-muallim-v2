import { Response } from 'express';
import { Op } from 'sequelize';
import { AuthRequest } from '../middleware/authMiddleware';
import { Assignment, Submission, Class, Subject, User, Enrollment } from '../models';

// @desc    Create a new assignment (Academic or Islamic Habit)
// @route   POST /api/assignments
// @access  Private (Teacher, Admin)
export const createAssignment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, description, type, classId, subjectId, dueDate, totalPoints, trackerConfig } = req.body;

    const creatorId = req.user?.id;
    if (!creatorId) {
      res.status(401).json({ success: false, message: 'User not authenticated' });
      return;
    }

    const authRole = (req.user as any)?.get ? (req.user as any).get('role') : req.user?.role;
    const isApproved = (req.user as any)?.get
      ? (req.user as any).get('isApproved')
      : (req.user as any)?.isApproved;

    const isPersonal = authRole === 'student' || !classId;
    const resolvedClassId = isPersonal ? null : classId;
    const resolvedStudentId = isPersonal ? creatorId : null;

    if (!isPersonal && authRole === 'teacher' && !isApproved) {
      res.status(403).json({
        success: false,
        errorCode: 'TEACHER_PENDING_APPROVAL',
        message: 'Your teacher account is pending administrator approval before creating class assignments.',
      });
      return;
    }

    if (!title || !dueDate || (!isPersonal && !resolvedClassId)) {
      res.status(400).json({
        success: false,
        message: isPersonal
          ? 'title and dueDate are required'
          : 'title, classId, and dueDate are required',
      });
      return;
    }

    if (!isPersonal && resolvedClassId) {
      // Verify class exists
      const classExists = await Class.findByPk(resolvedClassId);
      if (!classExists) {
        res.status(404).json({ success: false, message: `Class not found with id: ${resolvedClassId}` });
        return;
      }
    }

    // Verify subject if provided
    if (subjectId) {
      const subjectExists = await Subject.findByPk(subjectId);
      if (!subjectExists) {
        res.status(404).json({ success: false, message: `Subject not found with id: ${subjectId}` });
        return;
      }
    }

    const normalizedTitle = String(title).trim();
    const resolvedType = type || 'standard';
    const scopeWhere = isPersonal
      ? { classId: null, studentId: resolvedStudentId, isActive: true }
      : { classId: resolvedClassId, isActive: true };

    // Option A: Allow at most 1 active Daily Prayer tracker per personal space / class
    if (resolvedType === 'prayer') {
      const existingPrayer = await Assignment.findOne({
        where: { ...scopeWhere, type: 'prayer' },
      });
      if (existingPrayer) {
        res.status(409).json({
          success: false,
          message: isPersonal
            ? 'You already have an active Daily Prayers tracker in your Personal Space.'
            : 'This class already has an active Daily Prayers tracker.',
        });
        return;
      }
    }

    // Option A: Prevent duplicate active titles (case-insensitive) within the same scope
    const duplicateTitle = await Assignment.findOne({
      where: {
        ...scopeWhere,
        title: { [Op.iLike]: normalizedTitle },
      },
    });
    if (duplicateTitle) {
      res.status(409).json({
        success: false,
        message: isPersonal
          ? `A personal habit named "${normalizedTitle}" already exists.`
          : `An assignment named "${normalizedTitle}" already exists in this class.`,
      });
      return;
    }

    const assignment = await Assignment.create({
      title: normalizedTitle,
      description: description || null,
      type: type || 'standard',
      classId: resolvedClassId,
      studentId: resolvedStudentId,
      subjectId: subjectId || null,
      dueDate: new Date(dueDate),
      totalPoints: totalPoints || 100,
      trackerConfig: trackerConfig || null,
      creatorId,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: 'Assignment created successfully',
      data: assignment,
    });
  } catch (error) {
    console.error('Error in createAssignment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create assignment',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

// @desc    Get all assignments for a class
// @route   GET /api/assignments/class/:classId
// @access  Private
export const getAssignmentsByClass = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { classId } = req.params;
    const { type, subjectId } = req.query;

    if (typeof classId !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid class ID' });
      return;
    }

    const whereClause: any = { classId, isActive: true };

    if (type && typeof type === 'string') {
      whereClause.type = type;
    }

    if (subjectId && typeof subjectId === 'string') {
      whereClause.subjectId = subjectId;
    }

    const assignments = await Assignment.findAll({
      where: whereClause,
      include: [
        {
          model: Subject,
          as: 'subject',
          attributes: ['id', 'name', 'code'],
        },
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'name', 'email'],
        },
      ],
      order: [['dueDate', 'ASC']],
    });

    res.status(200).json({
      success: true,
      count: assignments.length,
      data: assignments,
    });
  } catch (error) {
    console.error('Error in getAssignmentsByClass:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch assignments',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

// @desc    Submit an assignment or Islamic habit log
// @route   POST /api/assignments/:assignmentId/submit
// @access  Private (Student)
export const submitAssignment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { assignmentId } = req.params;
    const { content, fileUrl, trackerData } = req.body;

    if (typeof assignmentId !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid assignment ID' });
      return;
    }

    const studentId = req.user?.id;
    if (!studentId) {
      res.status(401).json({ success: false, message: 'User not authenticated' });
      return;
    }

    const assignment = await Assignment.findByPk(assignmentId);
    if (!assignment) {
      res.status(404).json({ success: false, message: 'Assignment not found' });
      return;
    }

    const parentClassId = assignment.get('classId') as string | null;
    if (parentClassId) {
      const parentClass = await Class.findByPk(parentClassId, { attributes: ['id', 'isActive'] });
      if (parentClass && parentClass.get('isActive') === false) {
        res.status(403).json({
          success: false,
          message: 'This class is archived and read-only. New submissions are disabled.',
        });
        return;
      }
    }

    // Check if submission is late
    const now = new Date();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const assignmentDueDate = assignment.get('dueDate');
    const assignmentType = assignment.get('type');
    const isLate = assignmentDueDate ? now > new Date(assignmentDueDate as any) : false;

    // Find the student's submission record
    let submission = await Submission.findOne({
      where: { assignmentId, studentId },
    });

    // If prayer progress is logged, merge with any prayers already logged today so open tabs don't overwrite each other
    let resolvedTrackerData = trackerData;
    if (assignmentType === 'prayer' && trackerData?.prayerMask !== undefined) {
      let mergedMask = Number(trackerData.prayerMask) || 0;
      const allPrayerAssignments = await Assignment.findAll({
        where: { type: 'prayer', isActive: true },
        attributes: ['id'],
      });
      const prayerIds = allPrayerAssignments.map((p) => p.get('id'));
      const todayPrayerSubs = await Submission.findAll({
        where: {
          assignmentId: { [Op.in]: prayerIds },
          studentId,
          submittedAt: { [Op.gte]: startOfToday },
        },
      });
      for (const s of todayPrayerSubs) {
        const existingMask = Number((s.get('trackerData') as any)?.prayerMask) || 0;
        mergedMask = mergedMask | existingMask;
      }
      resolvedTrackerData = {
        ...trackerData,
        prayerMask: mergedMask,
        lastLoggedAt: now.toISOString(),
      };
    }

    if (submission) {
      const existingContent = submission.get('content');
      const existingFileUrl = submission.get('fileUrl');
      const existingTrackerData = submission.get('trackerData');
      // Update existing submission (resubmission)
      await submission.update({
        content: content !== undefined ? content : existingContent,
        fileUrl: fileUrl !== undefined ? fileUrl : existingFileUrl,
        trackerData: resolvedTrackerData !== undefined ? resolvedTrackerData : existingTrackerData,
        submittedAt: now,
        status: isLate ? 'late' : 'resubmitted',
      });
    } else {
      // Create new submission
      submission = await Submission.create({
        assignmentId,
        studentId,
        content: content || null,
        fileUrl: fileUrl || null,
        trackerData: resolvedTrackerData || null,
        submittedAt: now,
        status: isLate ? 'late' : 'submitted',
      });
    }

    // If prayer progress is logged, synchronize prayerMask across all prayer assignments for this student
    if (assignmentType === 'prayer' && resolvedTrackerData?.prayerMask !== undefined) {
      const otherPrayerAssignments = await Assignment.findAll({
        where: {
          type: 'prayer',
          id: { [Op.ne]: assignmentId },
          isActive: true,
        },
        attributes: ['id'],
      });

      for (const other of otherPrayerAssignments) {
        const otherId = other.get('id');
        const otherSub = await Submission.findOne({
          where: { assignmentId: otherId, studentId },
        });

        if (otherSub) {
          const prevData = (otherSub.get('trackerData') as any) || {};
          const newTrackerData = {
            ...prevData,
            prayerMask: resolvedTrackerData.prayerMask,
            lastLoggedAt: now.toISOString(),
          };
          otherSub.set('trackerData', newTrackerData);
          otherSub.set('submittedAt', now);
          otherSub.changed('trackerData', true);
          await otherSub.save();
        } else {
          await Submission.create({
            assignmentId: otherId,
            studentId,
            content: null,
            fileUrl: null,
            trackerData: {
              prayerMask: resolvedTrackerData.prayerMask,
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
      message: 'Assignment submitted successfully',
      data: submission,
    });
    return;
  } catch (error) {
    console.error('Error in submitAssignment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit assignment',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

// @desc    Grade a student submission & give feedback
// @route   PUT /api/assignments/submissions/:submissionId/grade
// @access  Private (Teacher, Admin)
export const gradeSubmission = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { submissionId } = req.params;
    const { grade, feedback } = req.body;

    if (typeof submissionId !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid submission ID' });
      return;
    }

    if (grade === undefined || grade === null) {
      res.status(400).json({ success: false, message: 'grade is required' });
      return;
    }

    const submission = await Submission.findByPk(submissionId, {
      include: [{ model: Assignment, as: 'assignment' }],
    });

    if (!submission) {
      res.status(404).json({ success: false, message: 'Submission not found' });
      return;
    }

    const graderId = req.user?.id;

    await submission.update({
      grade: Number(grade),
      feedback: feedback || null,
      gradedBy: graderId || null,
      gradedAt: new Date(),
      status: 'graded',
    });

    res.status(200).json({
      success: true,
      message: 'Submission graded successfully',
      data: submission,
    });
  } catch (error) {
    console.error('Error in gradeSubmission:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to grade submission',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

// @desc    Get all submissions for an assignment
// @route   GET /api/assignments/:assignmentId/submissions
// @access  Private (Teacher, Admin)
export const getAssignmentSubmissions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { assignmentId } = req.params;

    if (typeof assignmentId !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid assignment ID' });
      return;
    }

    const submissions = await Submission.findAll({
      where: { assignmentId },
      include: [
        {
          model: User,
          as: 'student',
          attributes: ['id', 'name', 'email'],
        },
        {
          model: User,
          as: 'grader',
          attributes: ['id', 'name', 'email'],
        },
      ],
      order: [['submittedAt', 'DESC']],
    });

    res.status(200).json({
      success: true,
      count: submissions.length,
      data: submissions,
    });
  } catch (error) {
    console.error('Error in getAssignmentSubmissions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch assignment submissions',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

// @desc    Get all submissions of a specific student
// @route   GET /api/assignments/student/:studentId/submissions
// @access  Private
export const getStudentSubmissions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { studentId } = req.params;

    if (typeof studentId !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid student ID' });
      return;
    }

    const submissions = await Submission.findAll({
      where: { studentId },
      include: [
        {
          model: Assignment,
          as: 'assignment',
          attributes: ['id', 'title', 'type', 'totalPoints', 'dueDate'],
        },
        {
          model: User,
          as: 'grader',
          attributes: ['id', 'name', 'email'],
        },
      ],
      order: [['submittedAt', 'DESC']],
    });

    res.status(200).json({
      success: true,
      count: submissions.length,
      data: submissions,
    });
  } catch (error) {
    console.error('Error in getStudentSubmissions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch student submissions',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * 7. Get all assignments available to a student (across their enrolled classes)
 * GET /api/assignments/student/:studentId
 */
export const getStudentAssignments = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { studentId } = req.params;
    const { scope, classId } = req.query;

    let whereClause: any = { isActive: true };

    if (scope === 'personal') {
      // Only this student's personal habits (never class assignments)
      whereClause.classId = null;
      whereClause.studentId = studentId;
    } else if (typeof classId === 'string' && classId.trim() !== '') {
      // Verify enrollment (active or archived) and fetch only that specific class
      const enrolled = await Enrollment.findOne({
        where: { studentId, classId },
      });

      if (!enrolled) {
        res.status(200).json({ success: true, count: 0, data: [] });
        return;
      }

      whereClause.classId = classId;
    } else {
      // Class assignments across all active enrolled classes
      const enrollments = await Enrollment.findAll({
        where: { studentId, status: 'active' },
        attributes: ['classId'],
      });

      const classIds = enrollments.map((e) => e.classId);
      if (classIds.length === 0) {
        res.status(200).json({ success: true, count: 0, data: [] });
        return;
      }

      whereClause.classId = { [Op.in]: classIds };
    }

    // 2. Fetch matching assignments
    const assignments = await Assignment.findAll({
      where: whereClause,
      include: [
        {
          model: Submission,
          as: 'submissions',
          where: { studentId },
          required: false,
        },
        {
          model: Class,
          as: 'class',
          attributes: ['id', 'name'],
        },
        {
          model: Subject,
          as: 'subject',
          attributes: ['id', 'name'],
        },
      ],
      order: [
        ['dueDate', 'ASC'],
        [{ model: Submission, as: 'submissions' }, 'submittedAt', 'DESC'],
      ],
    });

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    // 3. Dynamic: Filter to today's submissions for all daily assignments
    const formattedAssignments = assignments.map((assignmentInstance) => {
      const a = assignmentInstance.get({ plain: true }) as any;
      a.submissions = (a.submissions || []).filter(
        (s: any) => new Date(s.submittedAt) >= startOfToday
      );
      return a;
    });

    res.status(200).json({
      success: true,
      count: formattedAssignments.length,
      data: formattedAssignments,
    });
  } catch (error) {
    console.error('Error fetching student assignments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch student assignments',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};