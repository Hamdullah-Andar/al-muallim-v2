import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token) {
      return NextResponse.json({ success: false, data: [] }, { status: 401 });
    }

    const scope = request.nextUrl.searchParams.get('scope') || '';
    const qs = scope ? `?scope=${encodeURIComponent(scope)}` : '';

    const res = await fetch(`${API_BASE_URL}/task-catalog${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error('Error proxying task catalog:', err);
    return NextResponse.json({ success: false, data: [] }, { status: 500 });
  }
}
