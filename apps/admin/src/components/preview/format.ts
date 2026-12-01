/**
 * Display formatting for the previews (BKZ-56). Money stays integer paise everywhere else; only
 * this UI layer turns it into rupees (AGENTS.md hard rule 3). Times show in India Standard Time.
 * TODO(BKZ-06): move these into the UI kit when its formatters exist.
 */
const IST = 'Asia/Kolkata';

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const day = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: IST });
const dayAndTime = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: IST,
});

/** 149900 → "₹1,499.00". Refuses anything that isn't whole, non-negative paise. */
export function formatRupees(paise: number): string {
  if (!Number.isInteger(paise) || paise < 0) {
    throw new RangeError(`Money must be whole, non-negative paise, not ${paise}.`);
  }
  return rupees.format(paise / 100);
}

/** An ISO instant or date ("2026-12-01") → "1 Dec 2026", in IST. Empty for null. */
export function formatDate(value: string | null): string {
  if (!value) return '—';
  // A bare date is a calendar day, not midnight UTC: pin it to IST so it never shifts a day.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00+05:30`)
    : new Date(value);
  return day.format(date);
}

/** An ISO instant → "1 Dec 2026, 11:00 am", in IST. Empty for null. */
export function formatDateTime(value: string | null): string {
  return value ? dayAndTime.format(new Date(value)) : '—';
}

/** "PICKUP_SCHEDULED" → "Pickup scheduled". Empty for null. */
export function humanize(value: string | null): string {
  if (!value) return '—';
  const words = value.toLowerCase().replaceAll('_', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}
