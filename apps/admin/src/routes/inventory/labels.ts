/**
 * How inventory statuses read on screen and which badge tone each gets. Tones follow
 * packages/ui/README.md ("Status tones"); every value comes from the shared enums.
 */
import {
  CopyConditionSchema,
  CopyStatusSchema,
  TitleAvailabilitySchema,
  TitleStatusSchema,
  type CopyCondition,
  type CopyStatus,
  type TitleStatus,
} from '@bookz/schemas';
import type { StatusTone } from '@bookz/ui';

export const copyStatusLabels: Record<CopyStatus, string> = {
  AVAILABLE: 'Available',
  RESERVED: 'Reserved',
  OUT_WITH_SUBSCRIBER: 'Out with subscriber',
  IN_INSPECTION: 'In inspection',
  DAMAGED: 'Damaged',
  RETIRED: 'Retired',
};

export const copyStatusTones: Record<CopyStatus, StatusTone> = {
  AVAILABLE: 'success',
  RESERVED: 'pending',
  OUT_WITH_SUBSCRIBER: 'info',
  IN_INSPECTION: 'neutral',
  DAMAGED: 'danger',
  RETIRED: 'neutral',
};

export const conditionLabels: Record<CopyCondition, string> = {
  LIKE_NEW: 'Like new',
  GOOD: 'Good',
  FAIR: 'Fair',
};

export const titleStatusLabels: Record<TitleStatus, string> = {
  ACTIVE: 'Active',
  ARCHIVED: 'Archived',
};

export const titleStatusTones: Record<TitleStatus, StatusTone> = {
  ACTIVE: 'success',
  ARCHIVED: 'neutral',
};

export const copyStatuses = CopyStatusSchema.options;
export const copyConditions = CopyConditionSchema.options;
export const titleStatuses = TitleStatusSchema.options;
export const titleAvailabilities = TitleAvailabilitySchema.options;

/** The schema exports no type for it, so it comes from the enum itself. */
type TitleAvailability = (typeof titleAvailabilities)[number];

export const availabilityLabels: Record<TitleAvailability, string> = {
  IN_STOCK: 'In stock',
  OUT_OF_STOCK: 'Out of stock',
};
