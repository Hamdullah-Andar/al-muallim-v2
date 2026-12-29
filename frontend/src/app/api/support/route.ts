import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value
    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Please sign in to send a support message.' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const res = await fetch(`${API_BASE_URL}/support`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    })

    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch (err) {
    console.error('Error proxying support POST:', err)
    return NextResponse.json(
      { success: false, message: 'Failed to submit support message' },
      { status: 500 }
    )
  }
}
