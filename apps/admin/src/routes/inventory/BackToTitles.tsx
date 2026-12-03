import { Link, useLocation } from 'react-router';
import { readNavState } from './navState';
import { textLinkClass } from './ui/classes';

/** Back to the titles list, with the search and filters it was left with. */
export function BackToTitles() {
  const { listSearch } = readNavState(useLocation().state);
  return (
    <Link to={`/inventory${listSearch}`} className={`${textLinkClass} mb-4`}>
      Back to titles
    </Link>
  );
}
