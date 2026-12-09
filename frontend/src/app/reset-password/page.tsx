import Link from 'next/link';
import { submitResetPassword } from './actions';

export default async function ResetPasswordPage(props: {
  searchParams: Promise<{ token?: string; message?: string }>;
}) {
  const { token, message } = await props.searchParams;

  return (
    <div className="flex flex-col w-full justify-center items-center min-h-screen p-4 bg-background">
      <form className="glass-card flex flex-col w-full max-w-md gap-4 text-foreground">
        <h1 className="text-3xl font-bold text-primary-800 dark:text-primary-400 text-center mb-1">
          Reset Password
        </h1>
        <p className="text-center text-sm opacity-70 mb-4">
          Choose a strong new password for your account
        </p>

        <input type="hidden" name="token" value={token || ''} />

        <label className="text-sm font-medium" htmlFor="password">
          New Password
        </label>
        <input
          className="rounded-md px-4 py-3 bg-white/50 dark:bg-black/50 border border-black/10 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-primary-500"
          name="password"
          type="password"
          placeholder="••••••••"
          minLength={6}
          required
        />

        <label className="text-sm font-medium" htmlFor="confirmPassword">
          Confirm New Password
        </label>
        <input
          className="rounded-md px-4 py-3 bg-white/50 dark:bg-black/50 border border-black/10 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-primary-500 mb-2"
          name="confirmPassword"
          type="password"
          placeholder="••••••••"
          minLength={6}
          required
        />

        <button
          formAction={submitResetPassword}
          disabled={!token}
          className="bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white font-semibold rounded-md px-4 py-3 transition-colors shadow-sm"
        >
          Reset Password
        </button>

        {(!token || message) && (
          <p className="mt-2 p-4 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 text-sm text-center rounded-md border border-red-200">
            {message || 'Invalid reset link: token is missing.'}
          </p>
        )}

        <div className="mt-6 text-center text-sm opacity-80">
          <Link
            href="/login"
            className="text-primary-600 dark:text-primary-400 hover:underline font-semibold"
          >
            Back to Sign In
          </Link>
        </div>
      </form>
    </div>
  );
}
