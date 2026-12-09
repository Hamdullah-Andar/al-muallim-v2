'use server';

import { redirect } from 'next/navigation';
import { apiFetch } from '@/utils/api';

export async function registerUser(formData: FormData) {
  const fullName = formData.get('full_name') as string;
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const role = formData.get('role') as string; // 'student' or 'teacher'

  if (!email || !password || !fullName || !role) {
    redirect('/register?message=' + encodeURIComponent('Please fill out all fields'));
  }

  // Call Express backend: POST /api/auth/register
  const res = await apiFetch('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: fullName,
      email,
      password,
      role,
    }),
  });

  if (!res.token && !res.user && res.success === false) {
    redirect(
      '/register?message=' +
        encodeURIComponent(res.message || 'Registration failed. Email might already exist.')
    );
  }

  // After successful registration, redirect to login page with verification notice
  redirect(
    '/login?message=' +
      encodeURIComponent(
        'Account created! Please check your email (or server console) to verify your account before signing in.'
      )
  );
}