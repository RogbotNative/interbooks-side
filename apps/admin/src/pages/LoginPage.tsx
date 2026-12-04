import { BRAND_NAME, Button } from '@bookz/ui';
import { useState, type FormEvent } from 'react';
import { AuthError } from '../lib/auth/adapter';
import { DEMO_ACCOUNTS } from '../lib/auth/devAuthAdapter';
import { roleLabels, isAdminRole } from '../lib/auth/roles';
import { useSession } from '../lib/auth/session';
import { useDocumentTitle } from '../lib/useDocumentTitle';

interface FieldErrors {
  email?: string;
  password?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Checks before anything is sent. The server decides whether the password is right.
 * TODO(CONTRACT): validate with the login request schema from @bookz/schemas (BKZ-09/10).
 */
function validate(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  if (email.trim() === '') errors.email = 'Enter your email address.';
  else if (!EMAIL.test(email.trim())) errors.email = 'Enter a valid email address.';
  if (password === '') errors.password = 'Enter your password.';
  return errors;
}

// TODO(BKZ-06): swap these for the UI kit's Input once it exists.
const inputClass =
  'mt-2 block min-h-11 w-full rounded-md border-[1.5px] bg-surface px-3 text-body-large text-ink ' +
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest';

/** Email + password sign-in for Super Admin and Staff. Signed-in users never see it. */
export function LoginPage() {
  const { signIn, endReason } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  useDocumentTitle('Sign in');

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validate(email, password);
    setFieldErrors(errors);
    setFormError(null);
    if (errors.email || errors.password) return;

    setSubmitting(true);
    try {
      // On success the session changes and the login route sends the user on.
      await signIn({ email: email.trim(), password });
    } catch (error) {
      setFormError(
        error instanceof AuthError
          ? error.message
          : "Couldn't sign in. Check your connection and try again.",
      );
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md">
        <p className="text-center font-serif text-display text-forest">{BRAND_NAME}</p>
        <p className="mt-1 text-center text-label uppercase text-muted">Admin</p>

        <form
          noValidate
          onSubmit={(event) => void onSubmit(event)}
          aria-labelledby="login-title"
          className="mt-8 flex flex-col gap-5 rounded-xl border border-sand bg-surface p-8 shadow-card"
        >
          <h1 id="login-title" className="font-serif text-heading text-ink">
            Sign in
          </h1>

          {endReason === 'expired' ? (
            <p role="status" className="rounded-md bg-slate-soft px-4 py-3 text-body text-ink">
              Your session ended. Sign in again to carry on.
            </p>
          ) : null}
          {endReason === 'signedOut' ? (
            <p role="status" className="rounded-md bg-slate-soft px-4 py-3 text-body text-ink">
              You&apos;ve signed out.
            </p>
          ) : null}
          {formError ? (
            <p role="alert" className="rounded-md bg-rose-soft px-4 py-3 text-body text-terracotta">
              {formError}
            </p>
          ) : null}

          <div>
            <label htmlFor="login-email" className="text-body font-semibold text-ink">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={fieldErrors.email ? true : undefined}
              aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
              className={`${inputClass} ${fieldErrors.email ? 'border-terracotta' : 'border-sand'}`}
            />
            {fieldErrors.email ? (
              <FieldError id="login-email-error" text={fieldErrors.email} />
            ) : null}
          </div>

          <div>
            <label htmlFor="login-password" className="text-body font-semibold text-ink">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={fieldErrors.password ? true : undefined}
              aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
              className={`${inputClass} ${fieldErrors.password ? 'border-terracotta' : 'border-sand'}`}
            />
            {fieldErrors.password ? (
              <FieldError id="login-password-error" text={fieldErrors.password} />
            ) : null}
          </div>

          <Button label="Sign in" type="submit" size="lg" fullWidth loading={submitting} />
        </form>

        {import.meta.env.DEV || __DEMO_BUILD__ ? <DemoAccounts /> : null}
      </div>
    </main>
  );
}

function FieldError({ id, text }: { id: string; text: string }) {
  return (
    <p id={id} className="mt-2 rounded-xs bg-rose-soft px-2 py-1 text-caption text-terracotta">
      {text}
    </p>
  );
}

/** Dev only: lists the demo accounts. A production build drops this and the stub it reads. */
function DemoAccounts() {
  return (
    <section
      aria-labelledby="demo-title"
      className="mt-6 rounded-md bg-amber-soft px-4 py-3 text-body-small text-ink"
    >
      <h2 id="demo-title" className="font-bold">
        Demo mode
      </h2>
      <p className="mt-1">No real accounts yet. Sign in with any password as:</p>
      <ul className="mt-1">
        {DEMO_ACCOUNTS.map((account) => (
          <li key={account.email}>
            {account.email} ({isAdminRole(account.role) ? roleLabels[account.role] : account.role})
          </li>
        ))}
      </ul>
    </section>
  );
}
