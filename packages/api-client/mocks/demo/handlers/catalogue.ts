import {
  ADMIN_ROLES,
  AddCopiesSchema,
  CatalogueImportCreateSchema,
  CategoryInputSchema,
  canTransition,
  CopyStatusChangeSchema,
  CopyUpdateSchema,
  ListCopiesQuerySchema,
  ListImportsQuerySchema,
  ListTitlesQuerySchema,
  MANUAL_COPY_TRANSITIONS,
  TagInputSchema,
  TitleCreateSchema,
  TitleUpdateSchema,
  UploadRequestSchema,
} from '@bookz/schemas';
import { http } from 'msw';
import { actorName, recordAudit } from '../audit';
import {
  apiError,
  fail,
  found,
  handle,
  illegal,
  json,
  matches,
  noContent,
  page,
  readBody,
  readQuery,
  requireRole,
} from '../respond';
import { copyCode, coverUrl, type DemoStore, slugify, type TitleRec } from '../store';
import { category, copy, copyCounts, copyDetail, tag, title, titleSummary } from '../views';

const API = '*/v1/admin';

function imagesFrom(
  db: DemoStore,
  name: string,
  images: { fileKey: string; alt?: string }[] | undefined,
  current: TitleRec['images'],
) {
  if (images === undefined) return current;
  return images.map((image) => ({
    fileKey: image.fileKey,
    // Mock mode has no storage: keep a known cover, or draw one.
    url: current.find((c) => c.fileKey === image.fileKey)?.url ?? coverUrl(name, '#2f5d50'),
    alt: image.alt ?? `Cover of ${name}`,
  }));
}

function checkRefs(db: DemoStore, categoryIds?: string[], tagIds?: string[]) {
  const unknown = [
    ...(categoryIds ?? []).filter((id) => !db.categories.some((c) => c.id === id)),
    ...(tagIds ?? []).filter((id) => !db.tags.some((t) => t.id === id)),
  ];
  if (unknown.length > 0)
    fail(apiError(404, 'NOT_FOUND', 'Unknown category or tag.', { ids: unknown }));
}

export const catalogueHandlers = [
  /* Titles --------------------------------------------------------------------------------- */
  http.get(
    `${API}/titles`,
    handle(({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const q = readQuery(request, ListTitlesQuerySchema);
      const items = db.titles
        .filter((t) => matches(q.q, t.name, t.publisher, t.isbn13, ...t.authors))
        .filter((t) => !q.categoryId || t.categoryIds.includes(q.categoryId))
        .filter((t) => !q.tagId || t.tagIds.includes(q.tagId))
        .filter((t) => !q.status || t.status === q.status)
        .filter((t) => {
          if (!q.availability) return true;
          const inStock = copyCounts(db, t.id).available > 0;
          return q.availability === 'IN_STOCK' ? inStock : !inStock;
        })
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((t) => titleSummary(db, t));
      return json(page(items, q));
    }),
  ),

  http.post(
    `${API}/titles`,
    handle(async ({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const body = await readBody(request, TitleCreateSchema);
      checkRefs(db, body.categoryIds, body.tagIds);
      if (
        body.isbn13 &&
        db.titles.some((t) => t.isbn13 === body.isbn13 && t.edition === (body.edition ?? null))
      ) {
        return apiError(409, 'DUPLICATE_ISBN', 'A title with this ISBN and edition exists.');
      }
      const now = new Date().toISOString();
      const record: TitleRec = {
        id: db.rng.string.uuid(),
        name: body.name,
        subtitle: body.subtitle ?? null,
        authors: body.authors,
        publisher: body.publisher,
        isbn13: body.isbn13 ?? null,
        edition: body.edition ?? null,
        publishedYear: body.publishedYear ?? null,
        pageCount: body.pageCount ?? null,
        description: body.description ?? null,
        status: 'ACTIVE',
        categoryIds: body.categoryIds ?? [],
        tagIds: body.tagIds ?? [],
        images: imagesFrom(db, body.name, body.images, []),
        createdAt: now,
        updatedAt: now,
      };
      db.titles.push(record);
      recordAudit(db, request, {
        action: 'title.create',
        entityType: 'TITLE',
        entityId: record.id,
        summary: `Added ${record.name}`,
      });
      return json(title(db, record), 201);
    }),
  ),

  http.get(
    `${API}/titles/:titleId`,
    handle<{ titleId: string }>(({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      return json(
        title(
          db,
          found(
            db.titles.find((t) => t.id === params.titleId),
            'title',
          ),
        ),
      );
    }),
  ),

  http.patch(
    `${API}/titles/:titleId`,
    handle<{ titleId: string }>(async ({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const record = found(
        db.titles.find((t) => t.id === params.titleId),
        'title',
      );
      const body = await readBody(request, TitleUpdateSchema);
      checkRefs(db, body.categoryIds, body.tagIds);
      const before = { name: record.name, publisher: record.publisher };
      Object.assign(record, {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.subtitle !== undefined && { subtitle: body.subtitle || null }),
        ...(body.authors !== undefined && { authors: body.authors }),
        ...(body.publisher !== undefined && { publisher: body.publisher }),
        ...(body.isbn13 !== undefined && { isbn13: body.isbn13 }),
        ...(body.edition !== undefined && { edition: body.edition || null }),
        ...(body.publishedYear !== undefined && { publishedYear: body.publishedYear }),
        ...(body.pageCount !== undefined && { pageCount: body.pageCount }),
        ...(body.description !== undefined && { description: body.description || null }),
        ...(body.categoryIds !== undefined && { categoryIds: body.categoryIds }),
        ...(body.tagIds !== undefined && { tagIds: body.tagIds }),
      });
      record.images = imagesFrom(db, record.name, body.images, record.images);
      record.updatedAt = new Date().toISOString();
      recordAudit(db, request, {
        action: 'title.update',
        entityType: 'TITLE',
        entityId: record.id,
        summary: `Edited ${record.name}`,
        before,
        after: { name: record.name, publisher: record.publisher },
      });
      return json(title(db, record));
    }),
  ),

  http.post(
    `${API}/titles/:titleId/archive`,
    handle<{ titleId: string }>(({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const record = found(
        db.titles.find((t) => t.id === params.titleId),
        'title',
      );
      if (record.status === 'ARCHIVED') return illegal('This title is already archived.');
      const counts = copyCounts(db, record.id);
      if (counts.reserved + counts.outWithSubscriber + counts.inInspection > 0) {
        return apiError(
          409,
          'TITLE_HAS_COPIES_OUT',
          'Copies of this title are still reserved or out.',
          { ...counts },
        );
      }
      record.status = 'ARCHIVED';
      record.updatedAt = new Date().toISOString();
      recordAudit(db, request, {
        action: 'title.archive',
        entityType: 'TITLE',
        entityId: record.id,
        summary: `Archived ${record.name}`,
      });
      return json(title(db, record));
    }),
  ),

  http.post(
    `${API}/titles/:titleId/restore`,
    handle<{ titleId: string }>(({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const record = found(
        db.titles.find((t) => t.id === params.titleId),
        'title',
      );
      if (record.status === 'ACTIVE') return illegal('This title is not archived.');
      record.status = 'ACTIVE';
      record.updatedAt = new Date().toISOString();
      recordAudit(db, request, {
        action: 'title.restore',
        entityType: 'TITLE',
        entityId: record.id,
        summary: `Restored ${record.name}`,
      });
      return json(title(db, record));
    }),
  ),

  http.post(
    `${API}/titles/:titleId/copies`,
    handle<{ titleId: string }>(async ({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const record = found(
        db.titles.find((t) => t.id === params.titleId),
        'title',
      );
      if (record.status === 'ARCHIVED') return illegal('Restore the title before adding copies.');
      const body = await readBody(request, AddCopiesSchema);
      const now = new Date().toISOString();
      const by = actorName(db, request);
      const added = Array.from({ length: body.count }, () => {
        const c = {
          id: db.rng.string.uuid(),
          code: copyCode(db.nextCopyNumber++),
          titleId: record.id,
          status: 'AVAILABLE' as const,
          condition: body.condition,
          acquiredOn: body.acquiredOn ?? db.today,
          notes: body.notes ?? null,
          batchId: null,
          updatedAt: now,
          history: [
            {
              at: now,
              from: null,
              to: 'AVAILABLE' as const,
              note: 'Added to stock',
              actorName: by,
            },
          ],
        };
        db.copies.push(c);
        return c;
      });
      recordAudit(db, request, {
        action: 'copy.create',
        entityType: 'TITLE',
        entityId: record.id,
        summary: `Added ${added.length} copies of ${record.name} (${added[0]!.code}…)`,
      });
      return json({ items: added.map((c) => copy(db, c)) }, 201);
    }),
  ),

  /* Copies --------------------------------------------------------------------------------- */
  http.get(
    `${API}/copies`,
    handle(({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const q = readQuery(request, ListCopiesQuerySchema);
      const items = db.copies
        .filter((c) => matches(q.q, c.code, db.titles.find((t) => t.id === c.titleId)?.name))
        .filter((c) => !q.titleId || c.titleId === q.titleId)
        .filter((c) => !q.status || c.status === q.status)
        .filter((c) => !q.condition || c.condition === q.condition)
        .sort((a, b) => a.code.localeCompare(b.code))
        .map((c) => copy(db, c));
      return json(page(items, q));
    }),
  ),

  http.get(
    `${API}/copies/:copyId`,
    handle<{ copyId: string }>(({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      return json(
        copyDetail(
          db,
          found(
            db.copies.find((c) => c.id === params.copyId),
            'copy',
          ),
        ),
      );
    }),
  ),

  http.patch(
    `${API}/copies/:copyId`,
    handle<{ copyId: string }>(async ({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const record = found(
        db.copies.find((c) => c.id === params.copyId),
        'copy',
      );
      const body = await readBody(request, CopyUpdateSchema);
      if (body.condition !== undefined) record.condition = body.condition;
      if (body.notes !== undefined) record.notes = body.notes;
      record.updatedAt = new Date().toISOString();
      recordAudit(db, request, {
        action: 'copy.update',
        entityType: 'COPY',
        entityId: record.id,
        summary: `Updated ${record.code}`,
        after: { ...body },
      });
      return json(copy(db, record));
    }),
  ),

  http.post(
    `${API}/copies/:copyId/status`,
    handle<{ copyId: string }>(async ({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const record = found(
        db.copies.find((c) => c.id === params.copyId),
        'copy',
      );
      const body = await readBody(request, CopyStatusChangeSchema);
      if (!canTransition(MANUAL_COPY_TRANSITIONS, record.status, body.to)) {
        return illegal(`A ${record.status} copy can't be moved to ${body.to} by hand.`, {
          from: record.status,
          to: body.to,
        });
      }
      const now = new Date().toISOString();
      record.history.push({
        at: now,
        from: record.status,
        to: body.to,
        note: body.note,
        actorName: actorName(db, request),
      });
      recordAudit(db, request, {
        action: body.to === 'RETIRED' ? 'copy.retire' : 'copy.repair',
        entityType: 'COPY',
        entityId: record.id,
        summary: `${record.code}: ${body.note}`,
        before: { status: record.status },
        after: { status: body.to },
      });
      record.status = body.to;
      record.updatedAt = now;
      return json(copy(db, record));
    }),
  ),

  /* Categories and tags -------------------------------------------------------------------- */
  http.get(
    `${API}/categories`,
    handle(({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      return json({
        items: [...db.categories]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((c) => category(db, c)),
      });
    }),
  ),

  http.post(
    `${API}/categories`,
    handle(async ({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const body = await readBody(request, CategoryInputSchema);
      if (db.categories.some((c) => c.name.toLowerCase() === body.name.toLowerCase())) {
        return apiError(409, 'CONFLICT', 'A category with this name exists.');
      }
      const record = { id: db.rng.string.uuid(), name: body.name, slug: slugify(body.name) };
      db.categories.push(record);
      recordAudit(db, request, {
        action: 'category.create',
        entityType: 'CATEGORY',
        entityId: record.id,
        summary: `Added category ${record.name}`,
      });
      return json(category(db, record), 201);
    }),
  ),

  http.patch(
    `${API}/categories/:categoryId`,
    handle<{ categoryId: string }>(async ({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const record = found(
        db.categories.find((c) => c.id === params.categoryId),
        'category',
      );
      const body = await readBody(request, CategoryInputSchema);
      record.name = body.name;
      record.slug = slugify(body.name);
      return json(category(db, record));
    }),
  ),

  http.delete(
    `${API}/categories/:categoryId`,
    handle<{ categoryId: string }>(({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const record = found(
        db.categories.find((c) => c.id === params.categoryId),
        'category',
      );
      if (db.titles.some((t) => t.categoryIds.includes(record.id))) {
        return apiError(409, 'CONFLICT', 'Titles still use this category.');
      }
      db.categories.splice(db.categories.indexOf(record), 1);
      return noContent();
    }),
  ),

  http.get(
    `${API}/tags`,
    handle(({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      return json({
        items: [...db.tags].sort((a, b) => a.name.localeCompare(b.name)).map((t) => tag(db, t)),
      });
    }),
  ),

  http.post(
    `${API}/tags`,
    handle(async ({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const body = await readBody(request, TagInputSchema);
      if (db.tags.some((t) => t.name.toLowerCase() === body.name.toLowerCase())) {
        return apiError(409, 'CONFLICT', 'A tag with this name exists.');
      }
      const record = { id: db.rng.string.uuid(), name: body.name };
      db.tags.push(record);
      return json(tag(db, record), 201);
    }),
  ),

  http.delete(
    `${API}/tags/:tagId`,
    handle<{ tagId: string }>(({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const record = found(
        db.tags.find((t) => t.id === params.tagId),
        'tag',
      );
      db.tags.splice(db.tags.indexOf(record), 1);
      db.titles.forEach((t) => (t.tagIds = t.tagIds.filter((id) => id !== record.id)));
      return noContent();
    }),
  ),

  /* CSV import ----------------------------------------------------------------------------- */
  http.get(
    `${API}/catalogue-imports`,
    handle(({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const q = readQuery(request, ListImportsQuerySchema);
      return json(
        page(
          [...db.imports].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
          q,
        ),
      );
    }),
  ),

  http.get(
    `${API}/catalogue-imports/template`,
    handle(({ request }) => {
      requireRole(request, ADMIN_ROLES);
      const csv =
        'name,subtitle,authors,publisher,isbn13,edition,published_year,page_count,categories,tags,description,image\n' +
        'Monsoon Palaces,The Water Architecture of Rajasthan,Aditi Rathore,Marigold Press,9781234567897,First edition,2021,312,Architecture;History & Heritage,Bestseller,,cover.jpg\n';
      return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8' } });
    }),
  ),

  http.post(
    `${API}/catalogue-imports`,
    handle(async ({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const body = await readBody(request, CatalogueImportCreateSchema);
      // Mock mode can't read the file: it reports a believable dry run with one bad row.
      const record = {
        id: db.rng.string.uuid(),
        fileName: body.fileName,
        status: 'HAS_ERRORS' as const,
        totalRows: 15,
        validRows: 14,
        errorRows: 1,
        newTitles: 11,
        updatedTitles: 3,
        errors: [{ row: 9, column: 'page_count', message: 'Use a whole number of pages' }],
        createdAt: new Date().toISOString(),
        createdByName: actorName(db, request),
        committedAt: null,
      };
      db.imports.unshift(record);
      return json(record, 201);
    }),
  ),

  http.get(
    `${API}/catalogue-imports/:importId`,
    handle<{ importId: string }>(({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      return json(
        found(
          db.imports.find((i) => i.id === params.importId),
          'import',
        ),
      );
    }),
  ),

  http.post(
    `${API}/catalogue-imports/:importId/commit`,
    handle<{ importId: string }>(({ request, params, db }) => {
      requireRole(request, ADMIN_ROLES);
      const record = found(
        db.imports.find((i) => i.id === params.importId),
        'import',
      );
      if (record.status === 'COMMITTED') return json(record); // idempotent
      if (record.status !== 'READY' && record.status !== 'HAS_ERRORS') {
        return illegal(`An import that is ${record.status} can't be committed.`);
      }
      record.status = 'COMMITTED';
      record.committedAt = new Date().toISOString();
      recordAudit(db, request, {
        action: 'import.commit',
        entityType: 'CATALOGUE_IMPORT',
        entityId: record.id,
        summary: `Imported ${record.validRows} rows from ${record.fileName}`,
      });
      return json(record);
    }),
  ),

  /* Uploads -------------------------------------------------------------------------------- */
  http.post(
    `${API}/uploads`,
    handle(async ({ request, db }) => {
      requireRole(request, ADMIN_ROLES);
      const body = await readBody(request, UploadRequestSchema);
      const folder = body.purpose.toLowerCase().replace(/_/g, '-');
      const key = `${folder}/${db.rng.string.alphanumeric({ length: 12, casing: 'lower' })}/${slugify(body.fileName) || 'file'}`;
      return json(
        {
          fileKey: key,
          // Mock mode: the PUT goes to a demo URL that the demo answers with 200.
          uploadUrl: `https://uploads.interbooks.test/${key}`,
          method: 'PUT' as const,
          headers: { 'content-type': body.contentType },
          expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        },
        201,
      );
    }),
  ),
  http.put('https://uploads.interbooks.test/*', () => new Response(null, { status: 200 })),
];
