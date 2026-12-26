import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { getCurrentUser } from '@/utils/auth';
import { apiFetch } from '@/utils/api';
import PageHeader from '@/components/ui/PageHeader';
import CreateClassModal from '@/components/CreateClassModal';

export const dynamic = 'force-dynamic';

export default async function TeacherClassDashboard() {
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
  const uniqueStudents = new Set<string>();
  activeClasses.forEach((c: any) => {
    (c.enrollments || []).forEach((e: any) => {
      if (e.studentId) uniqueStudents.add(e.studentId);
    });
  });

  const gradients = [
    'from-[#092B2B] to-[#0f4c4c]',
    'from-[#156969] to-[#1e8989]',
    'from-[#2c5e5e] to-[#3a7c7c]',
    'from-[#1b3d2f] to-[#2d5c48]',
  ];

  return (
    <div className="w-full max-w-[1400px] mx-auto animate-in fade-in duration-500 font-sans">
      <PageHeader
        breadcrumb="TEACHER PORTAL / ACADEMY CLASSES"
        title={`Assalamu Alaikum, ${user.name.split(' ')[0] || 'Teacher'}`}
        subtitle="Manage your classrooms, 6-digit join keys, and student progress."
        actions={<CreateClassModal />}
      />

      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white dark:bg-black/40 p-4 md:p-5 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">
            Active Classrooms
          </p>
          <h3 className="text-2xl font-extrabold text-[#092B2B] dark:text-white">
            {activeClasses.length}
          </h3>
        </div>
        <div className="bg-white dark:bg-black/40 p-4 md:p-5 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">
            Enrolled Students
          </p>
          <h3 className="text-2xl font-extrabold text-[#092B2B] dark:text-white">
            {uniqueStudents.size}
          </h3>
        </div>
        <div className="bg-white dark:bg-black/40 p-4 md:p-5 rounded-2xl border border-black/5 dark:border-white/5 shadow-sm">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">
            Total Classes Created
          </p>
          <h3 className="text-2xl font-extrabold text-[#092B2B] dark:text-white">
            {classes.length}
          </h3>
        </div>
      </div>

      {/* Classrooms Grid */}
      <div>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Your Classrooms</h2>
          <Link
            href="/teacher/classes"
            className="text-xs font-bold text-primary-600 hover:underline"
          >
            View All Classes →
          </Link>
        </div>

        {classes.length === 0 ? (
          <div className="bg-white dark:bg-black/40 p-12 rounded-3xl text-center border border-dashed border-gray-200 dark:border-gray-800">
            <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-2">
              No classrooms created yet
            </h3>
            <p className="text-sm text-gray-500 mb-6">
              Create your first classroom to generate a 6-digit join key for your students.
            </p>
            <CreateClassModal />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {classes.map((c: any, index: number) => (
              <Link
                key={c.id}
                href={`/teacher/class/${c.id}`}
                className="bg-white dark:bg-black/40 rounded-[24px] border border-black/5 dark:border-white/5 shadow-sm overflow-hidden flex flex-col group hover:shadow-md transition-all"
              >
                <div
                  className={`h-32 bg-gradient-to-br ${
                    gradients[index % gradients.length]
                  } p-6 flex flex-col justify-between text-white`}
                >
                  <div className="flex justify-between items-center">
                    <span className="bg-white/20 backdrop-blur-sm text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                      {c.isActive !== false ? 'Active' : 'Archived'}
                    </span>
                    <span className="font-mono text-xs font-bold bg-black/25 px-2.5 py-1 rounded-lg">
                      Key: {c.classCode}
                    </span>
                  </div>
                  <h3 className="font-bold text-lg truncate">{c.name}</h3>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <p className="text-xs text-gray-500 line-clamp-2 mb-4">
                    {c.description || `Academic Year ${c.academicYear || '2026-2027'}`}
                  </p>
                  <div className="flex justify-between items-center text-xs font-bold text-gray-600 dark:text-gray-300">
                    <span>
                      {Array.isArray(c.enrollments) ? c.enrollments.length : 0} Students
                    </span>
                    <span className="text-primary-600 group-hover:translate-x-1 transition-transform">
                      Manage Class →
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
