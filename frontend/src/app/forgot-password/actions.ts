'use server';

import { redirect } from 'next/navigation';
import { apiFetch } from '@/utils/api';

export async function requestPasswordReset(formData: FormData) {
  const email = (formData.get('email') as string)?.trim();

  if (!email) {
    redirect('/forgot-password?message=' + encodeURIComponent('Please enter your email address.'));
  }

  await apiFetch('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });

  redirect(
    '/forgot-password?success=true&message=' +
      encodeURIComponent(
        'If an account matches that email, a password reset link has been sent (check your inbox or backend console).'
      )
  );
}
