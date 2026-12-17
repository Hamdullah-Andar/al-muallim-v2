import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getCurrentUser } from '@/utils/auth';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ studentId: string }> }
) {
  try {
    const { studentId } = await context.params;
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    let resolvedStudentId = studentId;
    if (studentId === 'me') {
      const user = await getCurrentUser();
      if (!user?.id) {
        return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
      }
      resolvedStudentId = user.id;
    }

    const classId = request.nextUrl.searchParams.get('classId');
    const query = classId ? `?classId=${encodeURIComponent(classId)}` : '';

    const backendRes = await fetch(
      `${API_BASE_URL}/reports/student/${encodeURIComponent(resolvedStudentId)}/pdf${query}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
      }
    );

    if (!backendRes.ok) {
      const errText = await backendRes.text();
      return NextResponse.json(
        { success: false, message: errText || 'Failed to generate PDF report card' },
        { status: backendRes.status }
      );
    }

    const pdfBuffer = await backendRes.arrayBuffer();
    const contentDisposition =
      backendRes.headers.get('content-disposition') ||
      'attachment; filename="al-muallim-report-card.pdf"';

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': contentDisposition,
      },
    });
  } catch (error) {
    console.error('Error proxying PDF report card:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
