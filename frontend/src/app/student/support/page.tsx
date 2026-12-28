import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/utils/auth'
import SupportClient from '@/components/SupportClient'

export const dynamic = 'force-dynamic'

export default async function StudentSupportPage() {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/login')
  }

  return (
    <SupportClient
      breadcrumb="STUDENT PORTAL / SUPPORT"
      dashboardHref="/student/dashboard"
      libraryHref="/student/personal-library"
      classesHref="/student/classes"
    />
  )
}
