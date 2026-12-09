import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';

function handleSignOut(req: NextRequest) {
  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.search = '';

  revalidatePath('/', 'layout');

  const response = NextResponse.redirect(url, { status: 302 });
  response.cookies.delete('token');
  response.cookies.delete('userRole');
  return response;
}

export async function POST(req: NextRequest) {
  return handleSignOut(req);
}

export async function GET(req: NextRequest) {
  return handleSignOut(req);
}
