'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { apiFetch } from '@/utils/api';
import { getCurrentUser } from '@/utils/auth';

export async function getCurrentDiscussionUserId(): Promise<string> {
  const user = await getCurrentUser();
  return user?.id || '';
}

function mapThread(t: any) {
  return {
    id: t.id,
    class_id: t.classId,
    author_id: t.authorId,
    title: t.title,
    message: t.content,
    is_announcement: Boolean(t.isPinned),
    is_locked: Boolean(t.isLocked),
    created_at: t.createdAt,
    reply_count: t.replyCount ?? (t.replies ? t.replies.length : 0),
    author: t.author
      ? { id: t.author.id, full_name: t.author.name, role: t.author.role }
      : { id: t.authorId, full_name: 'Member', role: 'student' },
  };
}

function mapReply(r: any) {
  return {
    id: r.id,
    post_id: r.threadId,
    author_id: r.authorId,
    message: r.content,
    created_at: r.createdAt,
    is_endorsed: Boolean(r.isEndorsed),
    author: r.author
      ? { id: r.author.id, full_name: r.author.name, role: r.author.role }
      : { id: r.authorId, full_name: 'Member', role: 'student' },
  };
}

export async function fetchClassDiscussions(classId: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return { success: false, data: [] };

  const res = await apiFetch(`/discussions/threads?classId=${classId}`, { token });
  if (!res.success || !Array.isArray(res.data)) {
    return { success: false, data: [] };
  }

  return {
    success: true,
    data: res.data.map(mapThread),
  };
}

export async function fetchDiscussionThread(postId: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return { success: false, post: null, replies: [] };

  const res = await apiFetch(`/discussions/threads/${postId}`, { token });
  if (!res.success || !res.data) {
    return { success: false, post: null, replies: [] };
  }

  const thread = res.data as any;
  return {
    success: true,
    post: mapThread(thread),
    replies: Array.isArray(thread.replies) ? thread.replies.map(mapReply) : [],
  };
}

export async function createDiscussionPost(
  classId: string,
  title: string,
  message: string,
  isAnnouncement: boolean = false
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return { success: false, message: 'Unauthorized' };

  const res = await apiFetch('/discussions/threads', {
    method: 'POST',
    token,
    body: JSON.stringify({
      classId,
      title,
      content: message,
      isPinned: isAnnouncement,
    }),
  });

  if (!res.success) {
    return { success: false, message: res.message || 'Failed to create post' };
  }

  revalidatePath(`/teacher/class/${classId}`);
  revalidatePath(`/student/class/${classId}`);
  return { success: true };
}

export async function createReply(postId: string, message: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return { success: false, message: 'Unauthorized' };

  const res = await apiFetch(`/discussions/threads/${postId}/replies`, {
    method: 'POST',
    token,
    body: JSON.stringify({ content: message }),
  });

  if (!res.success) {
    return { success: false, message: res.message || 'Failed to post reply' };
  }

  return { success: true };
}

export async function deletePostOrReply(
  _id: string,
  _type: 'post' | 'reply',
  _classId: string
) {
  return {
    success: false,
    message: 'Deleting discussion posts is not yet enabled on the backend.',
  };
}

export async function togglePostLock(
  postId: string,
  _currentLockState: boolean,
  classId: string
) {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return { success: false, message: 'Unauthorized' };

  const res = await apiFetch(`/discussions/threads/${postId}/toggle`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ action: 'lock' }),
  });

  if (!res.success) {
    return { success: false, message: res.message || 'Failed to toggle lock' };
  }

  revalidatePath(`/teacher/class/${classId}`);
  revalidatePath(`/student/class/${classId}`);
  return { success: true };
}
