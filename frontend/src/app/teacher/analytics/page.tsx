import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getCurrentUser } from '@/utils/auth';
import { apiFetch } from '@/utils/api';
import { mapAssignmentForClient, isSubmissionCompleted } from '@/utils/studentData';
import AnalyticsClient from './AnalyticsClient';

export const dynamic = 'force-dynamic';

export default async function TeacherAnalyticsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  const classesRes = await apiFetch(`/classes?teacherId=${user.id}`, { token });
  const classes: any[] =
    classesRes.success && Array.isArray(classesRes.data) ? classesRes.data : [];
  const activeClasses = classes.filter((c: any) => c.isActive !== false);

  const [enrollmentResults, assignmentResults] = await Promise.all([
    Promise.all(
      activeClasses.map((c: any) => apiFetch(`/enrollments/class/${c.id}`, { token }))
    ),
    Promise.all(
      activeClasses.map((c: any) => apiFetch(`/assignments/class/${c.id}`, { token }))
    ),
  ]);

  const formattedStudents: any[] = [];
  activeClasses.forEach((c: any, idx: number) => {
    const enrolls =
      enrollmentResults[idx]?.success && Array.isArray(enrollmentResults[idx].data)
        ? enrollmentResults[idx].data
        : [];
    enrolls.forEach((e: any) => {
      formattedStudents.push({
        studentId: e.studentId,
        fullName: e.student?.name || 'Student',
        email: e.student?.email || '',
        classId: c.id,
        className: c.name,
        joinedAt: e.enrolledAt || e.createdAt,
      });
    });
  });

  const formattedAssignments: any[] = [];
  const rawAssignments: any[] = [];
  activeClasses.forEach((c: any, idx: number) => {
    const list =
      assignmentResults[idx]?.success && Array.isArray(assignmentResults[idx].data)
        ? assignmentResults[idx].data
        : [];
    list.forEach((a: any) => {
      rawAssignments.push(a);
      const mapped = mapAssignmentForClient(a);
      formattedAssignments.push({
        id: a.id,
        classId: c.id,
        className: c.name,
        category: mapped.category,
        title: a.title,
        trackingType: mapped.tracking_type || a.type,
        isDaily: true,
      });
    });
  });

  const submissionResults = await Promise.all(
    rawAssignments.map((a: any) => apiFetch(`/assignments/${a.id}/submissions`, { token }))
  );

  const progressRecords: any[] = [];
  rawAssignments.forEach((a: any, idx: number) => {
    const subs =
      submissionResults[idx]?.success && Array.isArray(submissionResults[idx].data)
        ? submissionResults[idx].data
        : [];
    subs.forEach((s: any) => {
      const td = s.trackerData || {};
      progressRecords.push({
        student_id: s.studentId,
        assignment_id: a.id,
        tracking_date: new Date(s.submittedAt || s.updatedAt || Date.now())
          .toISOString()
          .split('T')[0],
        completed_value: td.prayerMask ?? td.currentCount ?? td.completedValue ?? 0,
        is_completed: isSubmissionCompleted(a, td),
      });
    });
  });

  return (
    <AnalyticsClient
      teacherName={user.name || 'Teacher'}
      classes={activeClasses.map((c: any) => ({
        id: c.id,
        name: c.name,
        code: c.classCode,
      }))}
      students={formattedStudents}
      assignments={formattedAssignments}
      progressRecords={progressRecords}
      attendanceRecords={[]}
    />
  );
}
