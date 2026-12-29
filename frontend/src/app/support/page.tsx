import { getCurrentUser } from '@/utils/auth'
import TopNavbar from '@/components/ui/TopNavbar'
import SupportClient from '@/components/SupportClient'

export const dynamic = 'force-dynamic'

export default async function SupportPage() {
  const user = await getCurrentUser()
  const isTeacher = user?.role === 'teacher'
  const isAdmin = user?.role === 'admin'

  return (
    <div className="min-h-screen flex flex-col bg-[#fbfbfb] dark:bg-background">
      {user && (
        <TopNavbar
          portalName={isAdmin ? 'Admin Portal' : isTeacher ? 'Teacher Portal' : 'Student Portal'}
          userName={user.name || 'User'}
          userEmail={user.email || ''}
          userRole={isAdmin ? 'Admin' : isTeacher ? 'Teacher' : 'Student'}
        />
      )}
      <div className="p-4 md:p-6 flex-1">
        <SupportClient
          breadcrumb="AL-MU'ALLIM / SUPPORT"
          dashboardHref={
            isAdmin ? '/admin/dashboard' : isTeacher ? '/teacher/dashboard' : user ? '/student/dashboard' : '/login'
          }
          libraryHref={isTeacher ? '/teacher/personal-library' : '/student/personal-library'}
          classesHref={isTeacher ? '/teacher/classes' : '/student/classes'}
        />
      </div>
    </div>
  )
}
