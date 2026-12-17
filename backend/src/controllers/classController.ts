import { Request, Response } from 'express';
import { Class, Enrollment, Section, User } from '../models';
import { sendNotification } from './notificationController';

// @desc    Create a new class
// @route   POST /api/classes
// @access  Private (Admin or Teacher)
export const createClass = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, gradeLevel, description, classTeacherId, academicYear, scheduleDays, scheduleTime } = req.body;
    const authUser = (req as any).user;
    const authRole = authUser?.get ? authUser.get('role') : authUser?.role;
    const authId = authUser?.get ? authUser.get('id') : authUser?.id;
    const resolvedTeacherId = classTeacherId || (authRole === 'teacher' ? authId : null);

    if (!name) {
      res.status(400).json({ error: 'Class name is required' });
      return;
    }

    // 1. Prevent duplicate class in the same academic year
    const resolvedAcademicYear = academicYear || '2026-2027';
    const existingClass = await Class.findOne({
      where: {
        name,
        academicYear: resolvedAcademicYear,
      },
    });

    if (existingClass) {
      res.status(409).json({
        error: `A class named '${name}' already exists for academic year '${resolvedAcademicYear}'`,
      });
      return;
    }

    // 2. If a teacher ID is resolved, verify they exist and have 'teacher' or 'admin' role
    if (resolvedTeacherId) {
      const teacher = await User.findByPk(resolvedTeacherId);
      if (!teacher) {
        res.status(404).json({ error: 'Assigned teacher not found' });
        return;
      }
      if (teacher.role !== 'teacher' && teacher.role !== 'admin') {
        res.status(400).json({ error: 'Assigned user must be a teacher or admin' });
        return;
      }
    }

    const newClass = await Class.create({
      name,
      gradeLevel: gradeLevel || null,
      description: description || null,
      classTeacherId: resolvedTeacherId,
      scheduleDays: Array.isArray(scheduleDays) ? scheduleDays : [],
      scheduleTime: scheduleTime || null,
      academicYear: resolvedAcademicYear,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: 'Class created successfully',
      data: newClass,
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to create class',
      details: error.message,
    });
  }
};

// @desc    Get all classes (with nested sections, teacher & active enrollment count)
// @route   GET /api/classes
// @access  Private (Any authenticated user)
export const getClasses = async (req: Request, res: Response): Promise<void> => {
  try {
    const { teacherId } = req.query;
    const whereClause: any = {};
    if (typeof teacherId === 'string' && teacherId.trim() !== '') {
      whereClause.classTeacherId = teacherId;
    }

    const classes = await Class.findAll({
      where: whereClause,
      include: [
        {
          model: Section,
          as: 'sections',
          where: { isActive: true },
          required: false,
        },
        {
          model: User,
          as: 'teacher',
          attributes: ['id', 'name', 'email', 'avatar'],
        },
        {
          model: Enrollment,
          as: 'enrollments',
          where: { status: 'active' },
          attributes: ['id', 'studentId'],
          required: false,
        },
      ],
      order: [['createdAt', 'DESC']],
    });

    res.status(200).json({
      success: true,
      count: classes.length,
      data: classes,
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch classes',
      details: error.message,
    });
  }
};

// @desc    Get single class by ID (with sections & teacher)
// @route   GET /api/classes/:id
// @access  Private (Any authenticated user)
export const getClassById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (typeof id !== 'string') {
      res.status(400).json({ error: 'Class ID is required' });
      return;
    }

    const foundClass = await Class.findByPk(id, {
      include: [
        {
          model: Section,
          as: 'sections',
          where: { isActive: true },
          required: false,
        },
        {
          model: User,
          as: 'teacher',
          attributes: ['id', 'name', 'email', 'avatar'],
        },
      ],
    });

    if (!foundClass) {
      res.status(404).json({ error: 'Class not found' });
      return;
    }

    res.status(200).json({
      success: true,
      data: foundClass,
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch class',
      details: error.message,
    });
  }
};

// @desc    Add a section to a class
// @route   POST /api/classes/:classId/sections
// @access  Private (Admin or Teacher)
export const createSection = async (req: Request, res: Response): Promise<void> => {
  try {
    const { classId } = req.params;
    const { name, roomNumber, capacity } = req.body;

    if (typeof classId !== 'string') {
      res.status(400).json({ error: 'Class ID parameter is required' });
      return;
    }

    if (!name) {
      res.status(400).json({ error: 'Section name is required (e.g., "Section A")' });
      return;
    }

    // 1. Verify parent class exists
    const parentClass = await Class.findByPk(classId);
    if (!parentClass) {
      res.status(404).json({ error: 'Parent class not found' });
      return;
    }

    // 2. Prevent duplicate section name in the same class
    const existingSection = await Section.findOne({
      where: {
        name,
        classId,
      },
    });

    if (existingSection) {
      res.status(409).json({
        error: `Section '${name}' already exists in this class`,
      });
      return;
    }

    // 3. Create the section
    const newSection = await Section.create({
      name,
      classId,
      roomNumber: roomNumber || null,
      capacity: capacity ? Number(capacity) : 30,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: 'Section created successfully',
      data: newSection,
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to create section',
      details: error.message,
    });
  }
};

// @desc    Configure or toggle a Live Virtual Classroom session (Jitsi / Zoom / Google Meet)
// @route   PATCH /api/classes/:id/live
// @access  Private (Admin or Approved Teacher)
export const updateLiveClassroom = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { meetingPlatform, meetingUrl, isLiveNow } = req.body;

    if (typeof id !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid class ID' });
      return;
    }

    const cls = await Class.findByPk(id);
    if (!cls) {
      res.status(404).json({ success: false, message: 'Classroom not found' });
      return;
    }

    const platform: 'jitsi' | 'zoom' | 'meet' =
      meetingPlatform === 'zoom' || meetingPlatform === 'meet' ? meetingPlatform : 'jitsi';

    let resolvedUrl = typeof meetingUrl === 'string' ? meetingUrl.trim() : cls.meetingUrl;
    if (!resolvedUrl && platform === 'jitsi') {
      const slug = `al-muallim-${(cls.classCode || 'class').toLowerCase()}-${cls.id.slice(0, 6)}`;
      resolvedUrl = `https://meet.jit.si/${slug}`;
    }

    const nextLive = typeof isLiveNow === 'boolean' ? isLiveNow : cls.isLiveNow;
    if (nextLive && !resolvedUrl) {
      res.status(400).json({
        success: false,
        message: 'Please enter a Zoom or Google Meet link before starting the live session.',
      });
      return;
    }

    const justWentLive = (nextLive && !cls.isLiveNow) || (nextLive && resolvedUrl !== cls.meetingUrl);

    await cls.update({
      meetingPlatform: platform,
      meetingUrl: resolvedUrl || null,
      isLiveNow: nextLive,
    });

    if (justWentLive && resolvedUrl) {
      const enrollments = await Enrollment.findAll({
        where: { classId: cls.id, status: 'active' },
        attributes: ['studentId'],
      });
      await Promise.all(
        enrollments.map((e: any) =>
          sendNotification({
            userId: e.studentId,
            title: `Live Class Started: ${cls.name}`,
            message: `Your teacher started a live ${platform.toUpperCase()} session. Click to join now.`,
            type: 'announcement',
            link: `/student/class/${cls.id}`,
          })
        )
      );
    }

    res.status(200).json({
      success: true,
      message: nextLive ? 'Live classroom is now active.' : 'Live classroom settings saved.',
      data: cls,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to update live classroom',
      error: error.message,
    });
  }
};
