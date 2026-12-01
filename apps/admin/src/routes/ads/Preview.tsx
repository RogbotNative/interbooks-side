import { useGetAdBanner } from '@bookz/api-client';
import { formatDateTime, QueryPreview } from '../../components/preview';

/** BKZ-56 preview of the Customer app's home banner. */
export function AdBannerPreview() {
  const query = useGetAdBanner();

  return (
    <QueryPreview query={query} label="the ad banner" isEmpty={(state) => state.banner === null}>
      {({ banner }) =>
        banner ? (
          <div className="flex max-w-2xl flex-col gap-4 rounded-lg border border-sand bg-surface p-4">
            <img
              src={banner.imageUrl}
              alt={banner.altText}
              className="max-h-48 w-full rounded-md bg-background object-cover"
            />
            <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-body-small text-ink">
              <dt className="text-label uppercase text-muted">Status</dt>
              <dd>{banner.live ? 'Live now' : 'Not live'}</dd>
              <dt className="text-label uppercase text-muted">Shows</dt>
              <dd>
                {formatDateTime(banner.startsAt)} to {formatDateTime(banner.endsAt)}
              </dd>
              <dt className="text-label uppercase text-muted">Links to</dt>
              <dd className="break-all">{banner.linkUrl ?? 'Nowhere'}</dd>
              <dt className="text-label uppercase text-muted">Updated</dt>
              <dd>
                {formatDateTime(banner.updatedAt)} by {banner.updatedByName}
              </dd>
            </dl>
          </div>
        ) : null
      }
    </QueryPreview>
  );
}
