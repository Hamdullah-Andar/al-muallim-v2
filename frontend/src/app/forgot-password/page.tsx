import Link from 'next/link';
import { requestPasswordReset } from './actions';

export default async function ForgotPasswordPage(props: {
  searchParams: Promise<{ message?: string; success?: string }>;
}) {
  const searchParams = await props.searchParams;
  const isSuccess = searchParams?.success === 'true';

  return (
    <div className="flex flex-col w-full justify-center items-center min-h-screen p-4 bg-background">
      <form className="glass-card flex flex-col w-full max-w-md gap-4 text-foreground">
        <h1 className="text-3xl font-bold text-primary-800 dark:text-primary-400 text-center mb-1">
          Forgot Password
        </h1>
        <p className="text-center text-sm opacity-70 mb-4">
          Enter your email to receive a password reset link
        </p>

        <label className="text-sm font-medium" htmlFor="email">
          Email Address
        </label>
        <input
          className="rounded-md px-4 py-3 bg-white/50 dark:bg-black/50 border border-black/10 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-primary-500 mb-2"
          name="email"
          type="email"
          placeholder="you@example.com"
          required
        />

        <button
          formAction={requestPasswordReset}
          className="bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-md px-4 py-3 transition-colors shadow-sm"
        >
          Send Reset Link
        </button>

        {searchParams?.message && (
          <p
            className={`mt-2 p-4 text-sm text-center rounded-md border ${
              isSuccess
                ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200'
                : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-200'
            }`}
          >
            {searchParams.message}
          </p>
        )}

        <div className="mt-6 text-center text-sm opacity-80">
          Remember your password?{' '}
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
