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
import { AgentContract } from './agent/agent.contract';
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
import { CustomerContract } from './customer/customer.contract';
import { AgentsContract, DeliveriesContract } from './deliveries/deliveries.contract';
import { AppInfoContract, InboxContract } from './inbox/inbox.contract';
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
  // Mobile personas (hard rule 8) and shared app info.
  CustomerContract,
  AgentContract,
  InboxContract,
  AppInfoContract,
];

@Module({ controllers: CONTRACT_CONTROLLERS })
export class ContractsModule {}
