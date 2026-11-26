'use server';

import { cookies } from 'next/headers';
import { apiFetch } from '@/utils/api';

export interface NotificationItem {
  id: string;
  user_id?: string;
  scope: 'personal' | 'classroom';
  category: string;
  title: string;
  message: string;
  link_url?: string | null;
  is_read: boolean;
  created_at: string;
}

/**
 * Fetch all notifications for current logged-in user from Express API
 */
export async function getNotifications(): Promise<{
  notifications: NotificationItem[];
  unreadCount: number;
}> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return { notifications: [], unreadCount: 0 };
    }

    const res = await apiFetch('/notifications', { token });

    if (res.success && Array.isArray(res.data)) {
      // Map Express backend attributes to frontend UI format
      const notifications: NotificationItem[] = res.data.map((n: any) => ({
        id: n.id,
        user_id: n.userId,
        scope: n.type === 'announcement' || n.type === 'discussion' ? 'classroom' : 'personal',
        category: n.type,
        title: n.title,
        message: n.message,
        link_url: n.link || null,
        is_read: Boolean(n.isRead),
        created_at: n.createdAt,
      }));

      const unreadCount =
        typeof res.unreadCount === 'number'
          ? res.unreadCount
          : notifications.filter((n) => !n.is_read).length;

      return {
        notifications,
        unreadCount,
      };
    }

    return { notifications: [], unreadCount: 0 };
  } catch (err) {
    console.error('Error fetching notifications:', err);
    return { notifications: [], unreadCount: 0 };
  }
}

/**
 * Mark a single notification as read
 */
export async function markNotificationAsRead(notificationId: string) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    const res = await apiFetch(`/notifications/${notificationId}/read`, {
      method: 'PATCH',
      token,
    });

    return { success: res.success };
  } catch (err) {
    console.error('Error in markNotificationAsRead:', err);
    return { success: false };
  }
}

/**
 * Mark all notifications as read for current user
 */
export async function markAllNotificationsAsRead() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    const res = await apiFetch('/notifications/read-all', {
      method: 'PATCH',
      token,
    });

    return { success: res.success };
  } catch (err) {
    console.error('Error in markAllNotificationsAsRead:', err);
    return { success: false };
  }
}

/**
 * Stubs for helper triggers called by other components
 */
export async function checkDailyPendingTaskReminders() {
  return { success: true };
}

export async function createNotification(
  _recipientId: string,
  _scope: 'personal' | 'classroom',
  _category: string,
  _title: string,
  _message: string,
  _linkUrl?: string
) {
  return { success: true };
}

export async function notifyStudentsNewAssignment(
  _classId: string,
  _assignmentTitle: string,
  _category: string
) {
  return { success: true };
}

export async function notifyResourceRequest(
  _requestTitle: string,
  _requestAuthor?: string
) {
  return { success: true };
}