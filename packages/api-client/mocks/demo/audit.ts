import type { AuditEntityType } from '../../src/generated/model';
import { roleOf } from './respond';
import type { DemoStore } from './store';

/** Appends an audit entry for a demo action, as the real API does in the same transaction. */
export function recordAudit(
  db: DemoStore,
  request: Request,
  entry: {
    action: string;
    entityType: AuditEntityType;
    entityId: string;
    summary: string;
    before?: Record<string, unknown> | null;
    after?: Record<string, unknown> | null;
  },
): void {
  const role = roleOf(request);
  const actor = db.staff.find((s) => s.role === role && s.active) ?? db.staff[0]!;
  db.audit.unshift({
    id: db.rng.string.uuid(),
    at: new Date().toISOString(),
    actor: { id: actor.id, name: actor.name, role: actor.role },
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    summary: entry.summary,
    before: entry.before ?? null,
    after: entry.after ?? null,
    ip: '127.0.0.1',
  });
}

/** The display name of whoever the demo is acting as. */
export function actorName(db: DemoStore, request: Request): string {
  const role = roleOf(request);
  return (db.staff.find((s) => s.role === role && s.active) ?? db.staff[0]!).name;
}
