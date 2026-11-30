import { Link } from 'react-router';
import { cardClass, secondaryLinkClass } from '../components/shell/styles';

/** 403: the user is signed in, but their role can't open this page. The URL stays as it was. */
export function ForbiddenPage() {
  return (
    <section aria-labelledby="forbidden-title" className={cardClass}>
      <p className="text-label uppercase text-muted">403 · No access</p>
      <h2 id="forbidden-title" className="mt-2 font-serif text-subheading text-ink">
        You don&apos;t have access to this page
      </h2>
      <p className="mt-2 text-body text-muted">
        Your role can&apos;t open it. If you need it for your work, ask a Super Admin.
      </p>
      <Link to="/" className={`mt-6 ${secondaryLinkClass}`}>
        Go to your start page
      </Link>
    </section>
  );
}
