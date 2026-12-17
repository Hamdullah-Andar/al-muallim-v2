'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { apiFetch } from '@/utils/api';

export async function login(formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  if (!email || !password) {
    redirect('/login?message=' + encodeURIComponent('Email and password required'));
  }

  // Call our Express backend API: POST /api/auth/login
  const res = await apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  if (!res.token || !res.user) {
    redirect(
      '/login?message=' +
        encodeURIComponent(res.message || res.error || 'Incorrect email or password')
    );
  }

  // Save the JWT token and user info in HTTP cookies
  const cookieStore = await cookies();
  cookieStore.set('token', res.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  });

  cookieStore.set('userRole', res.user.role, {
    httpOnly: false,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  });

  // Redirect to role-appropriate dashboard
  if (res.user.role === 'student') {
    redirect('/student/dashboard');
  } else if (res.user.role === 'admin') {
    redirect('/admin/dashboard');
  } else if (res.user.role === 'teacher') {
    redirect('/teacher/dashboard');
  } else {
    redirect('/dashboard');
  }
}