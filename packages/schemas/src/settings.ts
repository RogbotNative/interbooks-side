import { z } from 'zod';
import {
  EmailSchema,
  IndianMobileSchema,
  IsoDateTimeSchema,
  textSchema,
  TimeOfDaySchema,
  UuidSchema,
} from './common.js';

/**
 * Settings (BKZ-20/29): support contacts, the weekly pickup/delivery slot pattern and the reasons
 * an agent can pick when a task fails. Super Admin only.
 * TODO(DECISION-06): if the client changes the swap rule, its limit becomes a setting here.
 */

export const SupportContactsSchema = z
  .strictObject({
    phone: IndianMobileSchema,
    email: EmailSchema,
    whatsapp: IndianMobileSchema.nullable(),
    /** Shown as typed, e.g. "Mon–Sat, 10 am – 7 pm". */
    hours: z.string().trim().min(1).max(100),
  })
  .meta({ id: 'SupportContacts' });
export type SupportContacts = z.infer<typeof SupportContactsSchema>;

const slotTemplateFields = {
  /** 1 = Monday … 7 = Sunday (ISO). */
  weekday: z.int().min(1).max(7),
  startTime: TimeOfDaySchema,
  endTime: TimeOfDaySchema,
  /** How many tasks the slot takes. 0 closes it. */
  capacity: z.int().min(0).max(500),
};

const endsAfterStart = {
  check: (slot: { startTime: string; endTime: string }) => slot.endTime > slot.startTime,
  params: { path: ['endTime'], message: 'The slot must end after it starts' },
};

/** One weekly slot: every `weekday`, from start to end, IST. */
export const SlotTemplateSchema = z
  .strictObject({ id: UuidSchema, ...slotTemplateFields })
  .refine(endsAfterStart.check, endsAfterStart.params)
  .meta({ id: 'SlotTemplate' });
export type SlotTemplate = z.infer<typeof SlotTemplateSchema>;

/** A slot template in an update; new ones have no id yet. */
export const SlotTemplateInputSchema = z
  .strictObject({ id: UuidSchema.optional(), ...slotTemplateFields })
  .refine(endsAfterStart.check, endsAfterStart.params)
  .meta({ id: 'SlotTemplateInput' });
export type SlotTemplateInput = z.infer<typeof SlotTemplateInputSchema>;

export const FailureReasonSchema = z
  .strictObject({
    code: z.string().regex(/^[A-Z][A-Z0-9_]{1,39}$/),
    label: textSchema(80),
    /** Inactive reasons stay on old tasks but can't be picked any more. */
    active: z.boolean(),
  })
  .meta({ id: 'FailureReason' });
export type FailureReason = z.infer<typeof FailureReasonSchema>;

const uniqueBy =
  <T>(key: (item: T) => string, message: string) =>
  (items: T[], ctx: z.RefinementCtx) => {
    const seen = new Set<string>();
    items.forEach((item, index) => {
      const value = key(item);
      if (seen.has(value)) ctx.addIssue({ code: 'custom', path: [index], message });
      seen.add(value);
    });
  };

export const SettingsSchema = z
  .strictObject({
    support: SupportContactsSchema,
    slotTemplates: z.array(SlotTemplateSchema),
    failureReasons: z.array(FailureReasonSchema),
    updatedAt: IsoDateTimeSchema,
    updatedByName: z.string().nullable(),
  })
  .meta({ id: 'Settings' });
export type Settings = z.infer<typeof SettingsSchema>;

/** Replaces the whole settings document. New slot templates have no id yet. */
export const SettingsUpdateSchema = z
  .strictObject({
    support: SupportContactsSchema,
    slotTemplates: z.array(SlotTemplateInputSchema).max(100),
    failureReasons: z
      .array(FailureReasonSchema)
      .min(1)
      .max(50)
      .superRefine(uniqueBy((reason) => reason.code, 'Each reason code must be unique')),
  })
  .meta({ id: 'SettingsUpdate' });
export type SettingsUpdate = z.infer<typeof SettingsUpdateSchema>;
