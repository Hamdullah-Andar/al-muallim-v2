import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { SupportMessage, User, Notification } from '../models';

let supportTableSynced = false;

async function ensureSupportTable() {
  if (supportTableSynced) return;
  await SupportMessage.sync();
  supportTableSynced = true;
}

export const createSupportMessage = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureSupportTable();
    const { subject, message } = req.body;

    if (!subject || !String(subject).trim() || !message || !String(message).trim()) {
      res.status(400).json({ success: false, message: 'Subject and message are required' });
      return;
    }

    const user = req.user as any;
    const senderName = user?.get ? user.get('name') : user?.name || 'User';
    const senderEmail = user?.get ? user.get('email') : user?.email || '';
    const senderRole = user?.get ? user.get('role') : user?.role || 'student';
    const userId = user?.get ? user.get('id') : user?.id || null;

    const created = await SupportMessage.create({
      userId,
      senderName: String(senderName),
      senderEmail: String(senderEmail),
      senderRole: String(senderRole),
      subject: String(subject).trim(),
      message: String(message).trim(),
      status: 'open',
    });

    // Notify all admin users via bell notifications (non-blocking)
    try {
      const admins = await User.findAll({ where: { role: 'admin' }, attributes: ['id'] });
      for (const admin of admins) {
        const adminId = admin.get ? admin.get('id') : admin.id;
        await Notification.create({
          userId: adminId,
          title: `New Support Request from ${senderName}`,
          message: String(subject).trim(),
          type: 'system',
          link: '/admin/dashboard',
          isRead: false,
        });
      }
    } catch (notifyErr) {
      console.error('Support notification warning:', notifyErr);
    }

    res.status(201).json({ success: true, data: created });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Failed to submit message' });
  }
};

export const getAllSupportMessages = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureSupportTable();
    const messages = await SupportMessage.findAll({
      order: [['createdAt', 'DESC']],
    });
    res.status(200).json({ success: true, data: messages });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Failed to fetch support messages' });
  }
};

export const updateSupportMessageStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ensureSupportTable();
    const id = String(req.params.id);
    const { status } = req.body;

    const msg = await SupportMessage.findByPk(id);
    if (!msg) {
      res.status(404).json({ success: false, message: 'Support message not found' });
      return;
    }

    const nextStatus = status === 'resolved' ? 'resolved' : 'open';
    await msg.update({ status: nextStatus });

    res.status(200).json({ success: true, data: msg });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Failed to update status' });
  }
};
