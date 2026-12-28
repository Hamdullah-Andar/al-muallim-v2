import { getCurrentUser } from '@/utils/auth'
import SupportClient from '@/components/SupportClient'

export const dynamic = 'force-dynamic'

export default async function SupportPage() {
  const user = await getCurrentUser()
  const isTeacher = user?.role === 'teacher'
  const isAdmin = user?.role === 'admin'

  return (
    <div className="min-h-screen bg-[#fbfbfb] dark:bg-background p-4 md:p-8">
      <SupportClient
        breadcrumb="AL-MU'ALLIM / SUPPORT"
        dashboardHref={
          isAdmin ? '/admin/dashboard' : isTeacher ? '/teacher/dashboard' : user ? '/student/dashboard' : '/login'
        }
        libraryHref={isTeacher ? '/teacher/personal-library' : '/student/personal-library'}
        classesHref={isTeacher ? '/teacher/classes' : '/student/classes'}
      />
    </div>
  )
}
