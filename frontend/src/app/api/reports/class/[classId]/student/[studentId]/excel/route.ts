import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ classId: string; studentId: string }> }
) {
  try {
    const { classId, studentId } = await context.params;
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const period = request.nextUrl.searchParams.get('period') || 'current_week';
    const month = request.nextUrl.searchParams.get('month') || '';
    const qs = new URLSearchParams({ period, ...(month ? { month } : {}) }).toString();

    const backendRes = await fetch(
      `${API_BASE_URL}/reports/class/${encodeURIComponent(classId)}/student/${encodeURIComponent(studentId)}/excel?${qs}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      }
    );

    if (!backendRes.ok) {
      const errText = await backendRes.text();
      return NextResponse.json(
        { success: false, message: errText || 'Failed to generate student Excel report' },
        { status: backendRes.status }
      );
    }

    const buffer = await backendRes.arrayBuffer();
    const contentDisposition =
      backendRes.headers.get('content-disposition') ||
      'attachment; filename="al-muallim-student-assignments.xlsx"';

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': contentDisposition,
      },
    });
  } catch (error) {
    console.error('Error proxying student Excel report:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
