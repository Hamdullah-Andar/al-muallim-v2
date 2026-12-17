import { Request, Response } from 'express';
import { Enrollment, User, Class, Section } from '../models';

// @desc    Enroll a student into a class & section
// @route   POST /api/enrollments
// @access  Private (Admin or Teacher)
export const enrollStudent = async (req: Request, res: Response): Promise<void> => {
  try {
    const { studentId, classId, sectionId, rollNumber } = req.body;

    // 1. Basic field validation
    if (!studentId || !classId) {
      res.status(400).json({ error: 'studentId and classId are required' });
      return;
    }

    // 2. Verify student exists and has 'student' role
    const student = await User.findByPk(studentId);
    if (!student) {
      res.status(404).json({ error: 'Student not found' });
      return;
    }
    if (student.role !== 'student') {
      res.status(400).json({
        error: `User '${student.name}' is a ${student.role}. Only users with 'student' role can be enrolled.`,
      });
      return;
    }

    // 3. Verify class exists
    const classItem = await Class.findByPk(classId);
    if (!classItem) {
      res.status(404).json({ error: 'Class not found' });
      return;
    }

    // 4. If sectionId provided, verify it belongs to this class
    if (sectionId) {
      const section = await Section.findByPk(sectionId);
      if (!section) {
        res.status(404).json({ error: 'Section not found' });
        return;
      }
      if (section.classId !== classId) {
        res.status(400).json({ error: 'Specified section does not belong to this class' });
        return;
      }
    }

    // 5. Prevent duplicate active enrollment in the same class
    const existingEnrollment = await Enrollment.findOne({
      where: {
        studentId,
        classId,
        status: 'active',
      },
    });

    if (existingEnrollment) {
      res.status(409).json({
        error: 'Student is already actively enrolled in this class',
      });
      return;
    }

    // 6. Create enrollment record
    const enrollment = await Enrollment.create({
      studentId,
      classId,
      sectionId: sectionId || null,
      rollNumber: rollNumber || null,
      status: 'active',
    });

    // 7. Return with populated student and class details
    const populatedEnrollment = await Enrollment.findByPk(enrollment.id, {
      include: [
        {
          model: User,
          as: 'student',
          attributes: ['id', 'name', 'email', 'avatar'],
        },
        {
          model: Class,
          as: 'class',
          attributes: ['id', 'name', 'gradeLevel'],
        },
        {
          model: Section,
          as: 'section',
          attributes: ['id', 'name', 'roomNumber'],
        },
      ],
    });

    res.status(201).json({
      success: true,
      message: 'Student enrolled successfully',
      data: populatedEnrollment,
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to enroll student',
      details: error.message,
    });
  }
};

// @desc    Get all enrollments for a specific class
// @route   GET /api/enrollments/class/:classId
// @access  Private (Admin or Teacher)
export const getClassEnrollments = async (req: Request, res: Response): Promise<void> => {
  try {
    const { classId } = req.params;

    if (typeof classId !== 'string') {
      res.status(400).json({ error: 'Valid Class ID is required' });
      return;
    }

    const enrollments = await Enrollment.findAll({
      where: { classId },
      include: [
        {
          model: User,
          as: 'student',
          attributes: ['id', 'name', 'email', 'avatar', 'isActive'],
        },
        {
          model: Section,
          as: 'section',
          attributes: ['id', 'name', 'roomNumber'],
        },
      ],
      order: [['createdAt', 'ASC']],
    });

    res.status(200).json({
      success: true,
      count: enrollments.length,
      data: enrollments,
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to fetch class enrollments',
      details: error.message,
    });
  }
};

// @desc    Update student enrollment (status, section, rollNumber)
// @route   PATCH /api/enrollments/:id
// @access  Private (Admin only)
export const updateEnrollment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, sectionId, rollNumber } = req.body;

    if (typeof id !== 'string') {
      res.status(400).json({ error: 'Valid Enrollment ID is required' });
      return;
    }

    const enrollment = await Enrollment.findByPk(id);
    if (!enrollment) {
      res.status(404).json({ error: 'Enrollment record not found' });
      return;
    }

    // If changing section, verify it belongs to the same class
    if (sectionId) {
      const section = await Section.findByPk(sectionId);
      if (!section || section.classId !== enrollment.classId) {
        res.status(400).json({ error: 'Section does not exist or does not belong to this class' });
        return;
      }
      enrollment.sectionId = sectionId;
    }

    if (status) enrollment.status = status;
    if (rollNumber !== undefined) enrollment.rollNumber = rollNumber;

    await enrollment.save();

    res.status(200).json({
      success: true,
      message: 'Enrollment updated successfully',
      data: enrollment,
    });
  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to update enrollment',
      details: error.message,
    });
  }
};


/**
 * 4. Get all enrollments for a specific student
 * GET /api/enrollments/student/:studentId
 */
export const getStudentEnrollments = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { studentId } = req.params;

    const enrollments = await Enrollment.findAll({
      where: { studentId },
      include: [
        {
          model: Class,
          as: 'class',
          attributes: ['id', 'name', 'classCode', 'gradeLevel', 'academicYear', 'description', 'meetingPlatform', 'meetingUrl', 'isLiveNow', 'isActive'],
        },
        {
          model: Section,
          as: 'section',
          attributes: ['id', 'name', 'capacity'],
        },
      ],
      order: [['enrolledAt', 'DESC']],
    });

    res.status(200).json({
      success: true,
      count: enrollments.length,
      data: enrollments,
    });
  } catch (error) {
    console.error('Error fetching student enrollments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch student enrollments',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};


/**
 * 5. Student joins a class using a 6-digit classroom key
 * POST /api/enrollments/join
 */
export const joinClassWithCode = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { classCode } = req.body;
    const authReq = req as any;
    const studentId = authReq.user?.id;

    if (!studentId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    if (!classCode || typeof classCode !== 'string' || classCode.trim().length !== 6) {
      res.status(400).json({
        success: false,
        message: 'A valid 6-digit classroom key is required',
      });
      return;
    }

    // 1. Find the class by its 6-digit code (including teacher name)
    const targetClass = await Class.findOne({
      where: {
        classCode: classCode.trim().toUpperCase(),
      },
      include: [
        {
          model: User,
          as: 'teacher',
          attributes: ['id', 'name'],
        },
      ],
    });

    if (!targetClass) {
      res.status(404).json({
        success: false,
        message: 'No classroom found with this key. Please check with your teacher.',
      });
      return;
    }

    const teacherName = (targetClass as any).teacher?.name || 'your instructor';

    if (!targetClass.isActive) {
      res.status(403).json({
        success: false,
        errorCode: 'CLASS_CLOSED',
        message: 'This classroom is closed.',
        data: {
          name: targetClass.name,
          teacher: teacherName,
        },
      });
      return;
    }

    // 2. Check if student is already enrolled in this class
    const existingEnrollment = await Enrollment.findOne({
      where: {
        classId: targetClass.id,
        studentId,
      },
    });

    if (existingEnrollment) {
      if (existingEnrollment.status === 'active') {
        res.status(400).json({
          success: false,
          message: `You are already enrolled in "${targetClass.name}"!`,
        });
        return;
      }
      // Re-activate if previously dropped
      existingEnrollment.status = 'active';
      await existingEnrollment.save();

      res.status(200).json({
        success: true,
        message: `Welcome back! Re-enrolled in "${targetClass.name}" successfully.`,
        data: {
          classId: targetClass.id,
          name: targetClass.name,
          teacher: teacherName,
        },
      });
      return;
    }

    // 3. Create the enrollment
    const enrollment = await Enrollment.create({
      studentId,
      classId: targetClass.id,
      status: 'active',
    });

    res.status(201).json({
      success: true,
      message: `Successfully joined "${targetClass.name}"!`,
      data: {
        enrollmentId: enrollment.id,
        classId: targetClass.id,
        name: targetClass.name,
        teacher: teacherName,
      },
    });
  } catch (error) {
    console.error('Error joining class with code:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to join class',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};