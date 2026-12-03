import {
  type AdBanner,
  AdBannerInputSchema,
  AdBannerSchema,
  type AdBannerState,
  AdBannerStateSchema,
  type Announcement,
  AnnouncementCreateSchema,
  type AnnouncementPage,
  AnnouncementPageSchema,
  AnnouncementSchema,
  type AuditPage,
  AuditPageSchema,
  type Dashboard,
  DashboardSchema,
  ExportInventoryQuerySchema,
  ExportPaymentsQuerySchema,
  ExportSubscribersQuerySchema,
  ListAnnouncementsQuerySchema,
  ListAuditQuerySchema,
  ListPaymentsQuerySchema,
  type PaymentDetail,
  PaymentDetailSchema,
  type PaymentPage,
  PaymentPageSchema,
  type Settings,
  SettingsSchema,
  SettingsUpdateSchema,
  type StaffAccount,
  StaffAccountSchema,
  StaffCreateSchema,
  type StaffList,
  StaffListSchema,
  StaffUpdateSchema,
} from '@bookz/schemas';
import { Body, Controller, Delete, Get, HttpCode, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import {
  ADMIN_STAFF,
  ApiCsvResponse,
  ApiErrors,
  ApiRoles,
  IdParam,
  notImplemented,
  SUPER_ADMIN_ONLY,
} from '../../common/route.contract';

class DashboardDto extends createZodDto(DashboardSchema, { codec: true }) {}
class ListPaymentsQueryDto extends createZodDto(ListPaymentsQuerySchema) {}
class PaymentPageDto extends createZodDto(PaymentPageSchema, { codec: true }) {}
class PaymentDetailDto extends createZodDto(PaymentDetailSchema, { codec: true }) {}
class ListAnnouncementsQueryDto extends createZodDto(ListAnnouncementsQuerySchema) {}
class AnnouncementPageDto extends createZodDto(AnnouncementPageSchema, { codec: true }) {}
class AnnouncementDto extends createZodDto(AnnouncementSchema, { codec: true }) {}
class AnnouncementCreateDto extends createZodDto(AnnouncementCreateSchema) {}
class AdBannerStateDto extends createZodDto(AdBannerStateSchema, { codec: true }) {}
class AdBannerDto extends createZodDto(AdBannerSchema, { codec: true }) {}
class AdBannerInputDto extends createZodDto(AdBannerInputSchema) {}
class ExportSubscribersQueryDto extends createZodDto(ExportSubscribersQuerySchema) {}
class ExportInventoryQueryDto extends createZodDto(ExportInventoryQuerySchema) {}
class ExportPaymentsQueryDto extends createZodDto(ExportPaymentsQuerySchema) {}
class StaffListDto extends createZodDto(StaffListSchema, { codec: true }) {}
class StaffAccountDto extends createZodDto(StaffAccountSchema, { codec: true }) {}
class StaffCreateDto extends createZodDto(StaffCreateSchema) {}
class StaffUpdateDto extends createZodDto(StaffUpdateSchema) {}
class SettingsDto extends createZodDto(SettingsSchema, { codec: true }) {}
class SettingsUpdateDto extends createZodDto(SettingsUpdateSchema) {}
class ListAuditQueryDto extends createZodDto(ListAuditQuerySchema) {}
class AuditPageDto extends createZodDto(AuditPageSchema, { codec: true }) {}

/** Dashboard counts (BKZ-37). Revenue is null for Staff: the API leaves it out, not the UI. */
@ApiTags('dashboard')
@Controller('admin/dashboard')
export class DashboardContract {
  @Get()
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Counts for the dashboard tiles (revenue: Super Admin only)' })
  @ZodResponse({ status: 200, description: 'The counts', type: DashboardDto })
  getDashboard(): Dashboard {
    return notImplemented('BKZ-37');
  }
}

/** The payments view (BKZ-22). Super Admin only; read-only, filled by webhooks. */
@ApiTags('payments')
@Controller('admin/payments')
export class PaymentsContract {
  @Get()
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Payments, newest first' })
  @ZodResponse({ status: 200, description: 'One page of payments', type: PaymentPageDto })
  @ApiErrors(400)
  listPayments(@Query() _query: ListPaymentsQueryDto): PaymentPage {
    return notImplemented('BKZ-22');
  }

  @Get(':paymentId')
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'One payment with its refunds and a link to refund in the gateway' })
  @ZodResponse({ status: 200, description: 'The payment', type: PaymentDetailDto })
  @ApiErrors(400, 404)
  getPayment(@IdParam('paymentId') _paymentId: string): PaymentDetail {
    return notImplemented('BKZ-22');
  }
}

/** Announcements (BKZ-34). In-app only. Super Admin only. */
@ApiTags('announcements')
@Controller('admin/announcements')
export class AnnouncementsContract {
  @Get()
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Sent announcements, newest first, with read counts' })
  @ZodResponse({ status: 200, description: 'One page of announcements', type: AnnouncementPageDto })
  @ApiErrors(400)
  listAnnouncements(@Query() _query: ListAnnouncementsQueryDto): AnnouncementPage {
    return notImplemented('BKZ-34');
  }

  @Post()
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Send an in-app announcement to everyone, a group or one person' })
  @ZodResponse({ status: 201, description: 'The announcement', type: AnnouncementDto })
  @ApiErrors(400, 404)
  createAnnouncement(@Body() _body: AnnouncementCreateDto): Announcement {
    return notImplemented('BKZ-34');
  }
}

/** The ad banner (BKZ-36). Super Admin only. */
@ApiTags('ad-banner')
@Controller('admin/ad-banner')
export class AdBannerContract {
  @Get()
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'The current banner, or null' })
  @ZodResponse({ status: 200, description: 'The banner', type: AdBannerStateDto })
  getAdBanner(): AdBannerState {
    return notImplemented('BKZ-36');
  }

  @Put()
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Set the banner: image, link and the window it shows in' })
  @ZodResponse({ status: 200, description: 'The banner', type: AdBannerDto })
  @ApiErrors(400)
  saveAdBanner(@Body() _body: AdBannerInputDto): AdBanner {
    return notImplemented('BKZ-36');
  }

  @Delete()
  @HttpCode(204)
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Remove the banner' })
  @ApiNoContentResponse({ description: 'Removed' })
  deleteAdBanner(): void {
    return notImplemented('BKZ-36');
  }
}

/** CSV exports (BKZ-37). Payments are Super Admin only. */
@ApiTags('exports')
@Controller('admin/exports')
export class ExportsContract {
  @Get('subscribers.csv')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Subscribers matching the list filters, as CSV' })
  @ApiCsvResponse('Subscribers CSV')
  @ApiErrors(400)
  exportSubscribers(@Query() _query: ExportSubscribersQueryDto): string {
    return notImplemented('BKZ-37');
  }

  @Get('inventory.csv')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Copies matching the inventory filters, as CSV' })
  @ApiCsvResponse('Inventory CSV')
  @ApiErrors(400)
  exportInventory(@Query() _query: ExportInventoryQueryDto): string {
    return notImplemented('BKZ-37');
  }

  @Get('payments.csv')
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Payments matching the list filters, as CSV' })
  @ApiCsvResponse('Payments CSV')
  @ApiErrors(400)
  exportPayments(@Query() _query: ExportPaymentsQueryDto): string {
    return notImplemented('BKZ-37');
  }
}

/** Staff accounts (BKZ-11). Super Admin only. */
@ApiTags('staff')
@Controller('admin/staff')
export class StaffContract {
  @Get()
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Every Super Admin and Staff account' })
  @ZodResponse({ status: 200, description: 'All admin accounts', type: StaffListDto })
  listStaff(): StaffList {
    return notImplemented('BKZ-11');
  }

  @Post()
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Add an admin account; it gets a set-password link by email' })
  @ZodResponse({ status: 201, description: 'The new account', type: StaffAccountDto })
  @ApiErrors(400, 409)
  createStaff(@Body() _body: StaffCreateDto): StaffAccount {
    return notImplemented('BKZ-11');
  }

  @Patch(':staffId')
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Rename, change role or deactivate (LAST_SUPER_ADMIN protects one)' })
  @ZodResponse({ status: 200, description: 'The updated account', type: StaffAccountDto })
  @ApiErrors(400, 404, 409)
  updateStaff(@IdParam('staffId') _staffId: string, @Body() _body: StaffUpdateDto): StaffAccount {
    return notImplemented('BKZ-11');
  }
}

/** Settings (BKZ-20/29). Super Admin only. */
@ApiTags('settings')
@Controller('admin/settings')
export class SettingsContract {
  @Get()
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Support contacts, weekly slots and failure reasons' })
  @ZodResponse({ status: 200, description: 'The settings', type: SettingsDto })
  getSettings(): Settings {
    return notImplemented('BKZ-20');
  }

  @Put()
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Replace the settings' })
  @ZodResponse({ status: 200, description: 'The saved settings', type: SettingsDto })
  @ApiErrors(400)
  updateSettings(@Body() _body: SettingsUpdateDto): Settings {
    return notImplemented('BKZ-20');
  }
}

/** The audit log (BKZ-11). Append-only; read by Super Admin and Staff. */
@ApiTags('audit')
@Controller('admin/audit-log')
export class AuditContract {
  @Get()
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Who changed what and when, newest first' })
  @ZodResponse({ status: 200, description: 'One page of entries', type: AuditPageDto })
  @ApiErrors(400)
  listAuditLog(@Query() _query: ListAuditQueryDto): AuditPage {
    return notImplemented('BKZ-11');
  }
}
