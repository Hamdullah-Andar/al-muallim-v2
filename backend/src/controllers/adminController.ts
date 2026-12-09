import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { Assignment, Class, Enrollment, Submission, User } from '../models';
import { sendNotification } from './notificationController';

/**
 * GET /api/admin/overview
 * School-wide summary: stats, users (teachers/students), classes, and assignments
 */
export const getAdminOverview = async (
  _req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const [users, classes, assignments] = await Promise.all([
      User.findAll({
        attributes: [
          'id',
          'name',
          'email',
          'role',
          'isActive',
          'isEmailVerified',
          'isApproved',
          'createdAt',
        ],
        order: [['createdAt', 'DESC']],
      }),
      Class.findAll({
        include: [
          {
            model: User,
            as: 'teacher',
            attributes: ['id', 'name', 'email'],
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
      }),
      Assignment.findAll({
        include: [
          {
            model: Class,
            as: 'class',
            attributes: ['id', 'name', 'classCode'],
          },
          {
            model: User,
            as: 'creator',
            attributes: ['id', 'name', 'role'],
          },
        ],
        order: [['createdAt', 'DESC']],
        limit: 50,
      }),
    ]);

    const plainUsers = users.map((u) => u.get({ plain: true }) as any);
    const plainClasses = classes.map((c) => {
      const obj = c.get({ plain: true }) as any;
      return {
        ...obj,
        studentCount: Array.isArray(obj.enrollments) ? obj.enrollments.length : 0,
      };
    });
    const plainAssignments = assignments.map((a) => a.get({ plain: true }) as any);

    const stats = {
      totalUsers: plainUsers.length,
      totalStudents: plainUsers.filter((u) => u.role === 'student').length,
      totalTeachers: plainUsers.filter((u) => u.role === 'teacher').length,
      pendingTeachersCount: plainUsers.filter(
        (u) => u.role === 'teacher' && !u.isApproved
      ).length,
      totalClasses: plainClasses.length,
      totalAssignments: plainAssignments.length,
    };

    res.status(200).json({
      success: true,
      data: {
        stats,
        users: plainUsers,
        classes: plainClasses,
        assignments: plainAssignments,
      },
    });
  } catch (error) {
    console.error('Error fetching admin overview:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load admin overview',
    });
  }
};

/**
 * GET /api/admin/users/pending-teachers
 * List all teacher accounts awaiting admin approval
 */
export const getPendingTeachers = async (
  _req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const teachers = await User.findAll({
      where: { role: 'teacher', isApproved: false },
      attributes: ['id', 'name', 'email', 'isEmailVerified', 'isApproved', 'createdAt'],
      order: [['createdAt', 'DESC']],
    });

    res.status(200).json({
      success: true,
      count: teachers.length,
      data: teachers,
    });
  } catch (error) {
    console.error('Error fetching pending teachers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending teachers',
    });
  }
};

/**
 * PATCH /api/admin/users/:id/approve
 * Approve (or revoke approval for) a teacher account
 */
export const approveTeacherAccount = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { approved } = req.body ?? {};
    const nextApproved = approved !== undefined ? Boolean(approved) : true;

    if (typeof id !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid user ID' });
      return;
    }

    const user = await User.findByPk(id, {
      attributes: { exclude: ['password'] },
    });

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    await user.update({ isApproved: nextApproved });

    if (nextApproved) {
      try {
        await sendNotification({
          userId: user.get('id'),
          title: 'Account Approved',
          message:
            'Your teacher account has been approved by an administrator. You can now create classrooms and assignments!',
          type: 'announcement',
          link: '/teacher/dashboard',
        });
      } catch (notifyErr) {
        console.warn('Could not send approval notification:', notifyErr);
      }
    }

    res.status(200).json({
      success: true,
      message: nextApproved
        ? `Teacher account "${user.get('name')}" approved successfully.`
        : `Teacher account "${user.get('name')}" approval revoked.`,
      data: {
        id: user.get('id'),
        name: user.get('name'),
        email: user.get('email'),
        role: user.get('role'),
        isApproved: user.get('isApproved'),
      },
    });
  } catch (error) {
    console.error('Error approving teacher account:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update teacher approval status',
    });
  }
};

/**
 * PATCH /api/admin/users/:id/status
 * Activate or deactivate a user account
 */
export const toggleUserActiveStatus = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { isActive } = req.body ?? {};
    const currentAdminId = (req.user as any)?.get
      ? (req.user as any).get('id')
      : req.user?.id;

    if (typeof id !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid user ID' });
      return;
    }

    if (id === currentAdminId) {
      res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own administrator account.',
      });
      return;
    }

    const user = await User.findByPk(id, {
      attributes: { exclude: ['password'] },
    });
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    const nextActive =
      isActive !== undefined ? Boolean(isActive) : !user.get('isActive');
    await user.update({ isActive: nextActive });

    res.status(200).json({
      success: true,
      message: `User "${user.get('name')}" ${nextActive ? 'activated' : 'deactivated'}.`,
      data: {
        id: user.get('id'),
        isActive: user.get('isActive'),
      },
    });
  } catch (error) {
    console.error('Error toggling user active status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user status',
    });
  }
};

/**
 * PATCH /api/admin/assignments/:id/status
 * Archive or restore an assignment
 */
export const toggleAssignmentStatus = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { isActive } = req.body ?? {};

    if (typeof id !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid assignment ID' });
      return;
    }

    const assignment = await Assignment.findByPk(id);
    if (!assignment) {
      res.status(404).json({ success: false, message: 'Assignment not found' });
      return;
    }

    const nextActive =
      isActive !== undefined ? Boolean(isActive) : !assignment.get('isActive');
    await assignment.update({ isActive: nextActive });

    res.status(200).json({
      success: true,
      message: `Assignment "${assignment.get('title')}" ${nextActive ? 'restored' : 'archived'}.`,
      data: {
        id: assignment.get('id'),
        isActive: assignment.get('isActive'),
      },
    });
  } catch (error) {
    console.error('Error toggling assignment status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update assignment status',
    });
  }
};

/**
 * DELETE /api/admin/assignments/:id
 * Permanently delete an assignment
 */
export const deleteAssignmentAdmin = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    if (typeof id !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid assignment ID' });
      return;
    }

    const assignment = await Assignment.findByPk(id);
    if (!assignment) {
      res.status(404).json({ success: false, message: 'Assignment not found' });
      return;
    }

    const title = assignment.get('title');
    await Submission.destroy({ where: { assignmentId: id } });
    await assignment.destroy();

    res.status(200).json({
      success: true,
      message: `Assignment "${title}" deleted permanently.`,
    });
  } catch (error) {
    console.error('Error deleting assignment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete assignment',
    });
  }
};

/**
 * PATCH /api/admin/classes/:id/status
 * Archive or reopen a classroom
 */
export const toggleClassStatusAdmin = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { isActive } = req.body ?? {};
    if (typeof id !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid class ID' });
      return;
    }

    const targetClass = await Class.findByPk(id);
    if (!targetClass) {
      res.status(404).json({ success: false, message: 'Classroom not found' });
      return;
    }

    const nextActive =
      isActive !== undefined ? Boolean(isActive) : !targetClass.get('isActive');
    await targetClass.update({ isActive: nextActive });

    res.status(200).json({
      success: true,
      message: `Classroom "${targetClass.get('name')}" ${nextActive ? 'reopened' : 'archived'}.`,
      data: {
        id: targetClass.get('id'),
        isActive: targetClass.get('isActive'),
      },
    });
  } catch (error) {
    console.error('Error toggling class status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update classroom status',
    });
  }
};
