'use server';

import { redirect } from 'next/navigation';
import { apiFetch } from '@/utils/api';

export async function submitResetPassword(formData: FormData) {
  const token = formData.get('token') as string;
  const password = formData.get('password') as string;
  const confirmPassword = formData.get('confirmPassword') as string;

  if (!token) {
    redirect('/reset-password?message=' + encodeURIComponent('Reset token is missing.'));
  }

  if (!password || password.length < 6) {
    redirect(
      `/reset-password?token=${encodeURIComponent(token)}&message=` +
        encodeURIComponent('Password must be at least 6 characters long.')
    );
  }

  if (password !== confirmPassword) {
    redirect(
      `/reset-password?token=${encodeURIComponent(token)}&message=` +
        encodeURIComponent('Passwords do not match.')
    );
  }

  const res = await apiFetch('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, password }),
  });

  if (!res.success) {
    redirect(
      `/reset-password?token=${encodeURIComponent(token)}&message=` +
        encodeURIComponent(res.message || (res as any).error || 'Reset link is invalid or expired.')
    );
  }

  redirect(
    '/login?message=' +
      encodeURIComponent('Password has been reset successfully! Please sign in.')
  );
}
