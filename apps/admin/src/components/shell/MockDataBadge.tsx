/**
 * Shown in the header while mock mode is on, so nobody mistakes the mocks' made-up data for real
 * data during a demo. Ink on amber-soft: the UI kit's "pending" tone.
 */
export function MockDataBadge() {
  return (
    <span
      title="Every answer on these pages comes from the contract's mocks. No API is being called."
      className="rounded-pill bg-amber-soft px-2.5 py-1 text-caption font-bold text-ink"
    >
      Mock data
    </span>
  );
}
