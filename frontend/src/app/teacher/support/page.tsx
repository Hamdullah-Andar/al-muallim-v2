import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/utils/auth'
import SupportClient from '@/components/SupportClient'

export const dynamic = 'force-dynamic'

export default async function TeacherSupportPage() {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/login')
  }

  return (
    <SupportClient
      breadcrumb="TEACHER PORTAL / SUPPORT"
      dashboardHref="/teacher/dashboard"
      libraryHref="/teacher/personal-library"
      classesHref="/teacher/classes"
    />
  )
}
