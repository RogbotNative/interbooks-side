/**
 * Seeds a database with the demo world (see seed-data.ts): 50 titles, 200 copies, 4 plans and
 * users for every role. Safe to re-run: it only adds rows that aren't there yet.
 *
 *   DIRECT_URL=<local stack URL> pnpm --filter @bookz/db seed
 *   pnpm --filter @bookz/db seed -- --allow-dev-project   # shared dev project, with Mohith's OK
 *
 * Refuses anything but the local stack or the shared dev project (seed-guard.ts), and never prints
 * the URL.
 */
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/client/client.ts';
import { buildSeedRows } from './seed-data.ts';
import { checkSeedTarget } from './seed-guard.ts';

async function main(): Promise<void> {
  const url = process.env['DIRECT_URL'] ?? process.env['DATABASE_URL'];
  const target = checkSeedTarget(url, process.argv.includes('--allow-dev-project'));
  if (!target.ok) {
    console.error(`Seed refused: ${target.reason}`);
    process.exitCode = 1;
    return;
  }

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url! }) });
  const rows = buildSeedRows();
  try {
    // Parents before children, in one transaction: a failure leaves the database as it was.
    await prisma.$transaction(
      async (tx) => {
        const skip = { skipDuplicates: true } as const;
        await tx.user.createMany({ data: rows.users, ...skip });
        await tx.plan.createMany({ data: rows.plans, ...skip });
        await tx.subscriberProfile.createMany({ data: rows.subscriberProfiles, ...skip });
        await tx.address.createMany({ data: rows.addresses, ...skip });
        await tx.consent.createMany({ data: rows.consents, ...skip });
        await tx.subscription.createMany({ data: rows.subscriptions, ...skip });
        await tx.category.createMany({ data: rows.categories, ...skip });
        await tx.tag.createMany({ data: rows.tags, ...skip });
        await tx.title.createMany({ data: rows.titles, ...skip });
        await tx.titleCategory.createMany({ data: rows.titleCategories, ...skip });
        await tx.titleTag.createMany({ data: rows.titleTags, ...skip });
        await tx.titleImage.createMany({ data: rows.titleImages, ...skip });
        await tx.copy.createMany({ data: rows.copies, ...skip });
        await tx.slotTemplate.createMany({ data: rows.slotTemplates, ...skip });
        await tx.failureReason.createMany({ data: rows.failureReasons, ...skip });
        await tx.setting.createMany({ data: rows.settings, ...skip });
        await tx.appVersion.createMany({ data: rows.appVersions, ...skip });
        await tx.adBanner.createMany({ data: rows.adBanners, ...skip });
      },
      { timeout: 60_000 },
    );
    console.warn(
      `Seeded the ${target.target} database: ${rows.titles.length} titles, ${rows.copies.length} copies, ${rows.users.length} users.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  // The message only: never a stack or anything that could echo the connection string.
  console.error(`Seed failed: ${error instanceof Error ? error.message : 'unknown error'}`);
  process.exitCode = 1;
});
