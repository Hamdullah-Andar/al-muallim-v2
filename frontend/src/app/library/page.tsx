import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/utils/auth'

export const dynamic = 'force-dynamic'

export default async function LibraryRedirectPage() {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/login')
  }
  if (user.role === 'teacher') {
    redirect('/teacher/personal-library')
  }
  if (user.role === 'admin') {
    redirect('/admin/dashboard')
  }
  redirect('/student/personal-library')
}
