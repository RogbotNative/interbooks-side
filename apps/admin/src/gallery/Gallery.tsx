/**
 * InterBooks Café UI gallery (admin, dev only): every token and component in the Designer's cut look.
 * Open http://localhost:5173/gallery.html while `pnpm dev` runs.
 *
 * To add a component: import it from '@bookz/ui' and add one <GallerySection> block below.
 */
import {
  BRAND_NAME,
  Button,
  colors,
  contrastRatio,
  fontFamilies,
  statusTones,
  textStyles,
  type ColorToken,
} from '@bookz/ui';
import type { ReactNode } from 'react';

export function GallerySection({ title, children }: { title: string; children: ReactNode }) {
  const id = `section-${title.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className="font-serif text-heading text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function Gallery() {
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-12 px-6 py-10">
      <header className="flex flex-col gap-2">
        <p className="text-label uppercase text-muted">Dev only · BKZ-49</p>
        <h1 className="font-serif text-display text-forest">{BRAND_NAME} UI gallery</h1>
        <p className="text-body text-muted">
          Tokens and components in the Designer&apos;s cut look (DECISION-16).
        </p>
      </header>

      <GallerySection title="Colours">
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {(Object.keys(colors) as ColorToken[]).map((name) => (
            <li key={name} className="flex flex-col gap-2">
              <span
                aria-hidden="true"
                className="h-16 rounded-md border border-sand"
                style={{ backgroundColor: colors[name] }}
              />
              <span className="text-body-small font-bold text-ink">{name}</span>
              <span className="text-caption text-muted">
                {colors[name]} · ink {contrastRatio(colors.ink, colors[name]).toFixed(1)}:1
              </span>
            </li>
          ))}
        </ul>
      </GallerySection>

      <GallerySection title="Status tones">
        <ul className="flex flex-wrap gap-3">
          {Object.entries(statusTones).map(([tone, { fg, bg }]) => (
            <li
              key={tone}
              className="rounded-md px-2.5 py-1 text-caption font-bold"
              style={{ color: colors[fg], backgroundColor: colors[bg] }}
            >
              {tone} · {contrastRatio(colors[fg], colors[bg]).toFixed(2)}:1
            </li>
          ))}
        </ul>
      </GallerySection>

      <GallerySection title="Type">
        <ul className="flex flex-col gap-3">
          {Object.entries(textStyles).map(([name, style]) => (
            <li key={name} className="flex flex-wrap items-baseline gap-4">
              <span className="w-28 text-caption text-muted">{name}</span>
              <span
                style={{
                  fontFamily: fontFamilies[style.family],
                  fontSize: style.size,
                  lineHeight: `${style.lineHeight}px`,
                  fontWeight: style.weight,
                  letterSpacing: `${style.letterSpacing}em`,
                  textTransform: 'uppercase' in style ? 'uppercase' : undefined,
                }}
              >
                What are we reading?
              </span>
            </li>
          ))}
        </ul>
      </GallerySection>

      <GallerySection title="Button">
        <div className="flex flex-wrap items-center gap-4 rounded-xl bg-surface p-6">
          <Button label="Get started" size="lg" />
          <Button label="Return" />
          <Button label="Extend 7 days" variant="secondary" />
          <Button label="Change plan" variant="secondary" size="lg" />
        </div>
        <div className="flex flex-wrap items-center gap-4 rounded-xl bg-surface p-6">
          <Button label="Disabled" disabled />
          <Button label="Disabled" variant="secondary" disabled />
          <Button label="Saving" loading />
          <Button label="Saving" variant="secondary" loading />
        </div>
        <div className="max-w-sm rounded-xl bg-surface p-6">
          <Button label="Place order" size="lg" fullWidth />
        </div>
      </GallerySection>
    </main>
  );
}
