import { Link } from 'react-router';
import { cardClass, secondaryLinkClass } from '../components/shell/styles';

/** 404 for signed-in users. Signed-out visitors are sent to /login before they get here. */
export function NotFoundPage() {
  return (
    <section aria-labelledby="not-found-title" className={cardClass}>
      <p className="text-label uppercase text-muted">404 · Not found</p>
      <h2 id="not-found-title" className="mt-2 font-serif text-subheading text-ink">
        This page doesn&apos;t exist
      </h2>
      <p className="mt-2 text-body text-muted">
        Check the address, or pick a section from the menu.
      </p>
      <Link to="/" className={`mt-6 ${secondaryLinkClass}`}>
        Go to your start page
      </Link>
    </section>
  );
}
