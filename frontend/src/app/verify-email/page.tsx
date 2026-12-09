import Link from 'next/link';
import { apiFetch } from '@/utils/api';

export const dynamic = 'force-dynamic';

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  let isSuccess = false;
  let message = 'Verification token is missing.';

  if (token) {
    const res = await apiFetch(`/auth/verify-email?token=${encodeURIComponent(token)}`);
    if (res.success) {
      isSuccess = true;
      message = res.message || 'Your email has been verified successfully!';
    } else {
      message =
        res.message ||
        (res as any).error ||
        'Verification link is invalid or has expired.';
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-[#0a0a0a] p-4 font-sans">
      <div className="bg-white dark:bg-[#141414] rounded-3xl max-w-md w-full p-8 shadow-xl border border-black/5 dark:border-white/10 text-center">
        <div
          className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center mb-6 ${
            isSuccess
              ? 'bg-[#bdf3df] text-[#092B2B]'
              : 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400'
          }`}
        >
          {isSuccess ? (
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          )}
        </div>

        <h1 className="text-2xl font-extrabold text-[#092B2B] dark:text-white mb-3">
          {isSuccess ? 'Email Verified!' : 'Verification Failed'}
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-8 leading-relaxed">
          {message}
        </p>

        <Link
          href="/login"
          className="inline-block w-full bg-[#092B2B] hover:bg-[#0a3838] text-white font-bold py-3.5 rounded-xl transition-all shadow-sm"
        >
          Go to Sign In
        </Link>
      </div>
    </div>
  );
}
