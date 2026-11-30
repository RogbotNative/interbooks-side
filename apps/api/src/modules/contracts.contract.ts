import { Module } from '@nestjs/common';
import {
  AdBannerContract,
  AnnouncementsContract,
  AuditContract,
  DashboardContract,
  ExportsContract,
  PaymentsContract,
  SettingsContract,
  StaffContract,
} from './admin/admin.contract';
import { AuthContract } from './auth/auth.contract';
import {
  BatchesContract,
  BucketListsContract,
  InspectionContract,
  ReplenishmentContract,
} from './batches/batches.contract';
import {
  CatalogueContract,
  CatalogueImportsContract,
  UploadsContract,
} from './catalogue/catalogue.contract';
import { AgentsContract, DeliveriesContract } from './deliveries/deliveries.contract';
import { PlansContract, SubscribersContract } from './subscribers/subscribers.contract';

/**
 * Every route contract, registered so the OpenAPI document (and so the generated client and
 * mocks) covers it. When a task builds a module for real, it moves that module's controller out
 * of this list and into its own *.module.ts, keeping the route decorators unchanged.
 */
export const CONTRACT_CONTROLLERS = [
  AuthContract,
  DashboardContract,
  CatalogueContract,
  CatalogueImportsContract,
  UploadsContract,
  SubscribersContract,
  PlansContract,
  BucketListsContract,
  BatchesContract,
  ReplenishmentContract,
  InspectionContract,
  AgentsContract,
  DeliveriesContract,
  PaymentsContract,
  AnnouncementsContract,
  AdBannerContract,
  ExportsContract,
  StaffContract,
  SettingsContract,
  AuditContract,
];

@Module({ controllers: CONTRACT_CONTROLLERS })
export class ContractsModule {}
