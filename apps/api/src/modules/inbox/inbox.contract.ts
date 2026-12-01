import {
  type AppVersion,
  AppVersionQuerySchema,
  AppVersionSchema,
  ListNotificationsQuerySchema,
  type Notification,
  type NotificationPage,
  NotificationPageSchema,
  NotificationSchema,
  type SupportContacts,
  SupportContactsSchema,
  type UnreadCount,
  UnreadCountSchema,
} from '@bookz/schemas';
import { Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import {
  ANY_SIGNED_IN,
  ApiErrors,
  ApiPublic,
  ApiRoles,
  IdParam,
  MOBILE_PERSONAS,
  notImplemented,
} from '../../common/route.contract';

class ListNotificationsQueryDto extends createZodDto(ListNotificationsQuerySchema) {}
class NotificationPageDto extends createZodDto(NotificationPageSchema, { codec: true }) {}
class NotificationDto extends createZodDto(NotificationSchema, { codec: true }) {}
class UnreadCountDto extends createZodDto(UnreadCountSchema, { codec: true }) {}
class SupportContactsDto extends createZodDto(SupportContactsSchema, { codec: true }) {}
class AppVersionQueryDto extends createZodDto(AppVersionQuerySchema) {}
class AppVersionDto extends createZodDto(AppVersionSchema, { codec: true }) {}

/** The in-app inbox for subscribers and agents (BKZ-34). In-app only (hard rule 7). */
@ApiTags('inbox')
@Controller('inbox')
export class InboxContract {
  @Get()
  @ApiRoles(...MOBILE_PERSONAS)
  @ApiOperation({ summary: 'My inbox, newest first; updatedSince returns only what changed' })
  @ZodResponse({ status: 200, description: 'One page of items', type: NotificationPageDto })
  @ApiErrors(400)
  listMyNotifications(@Query() _query: ListNotificationsQueryDto): NotificationPage {
    return notImplemented('BKZ-34');
  }

  @Get('unread-count')
  @ApiRoles(...MOBILE_PERSONAS)
  @ApiOperation({ summary: 'The number on the bell badge' })
  @ZodResponse({ status: 200, description: 'Unread items', type: UnreadCountDto })
  getMyUnreadCount(): UnreadCount {
    return notImplemented('BKZ-34');
  }

  @Post('read-all')
  @HttpCode(200)
  @ApiRoles(...MOBILE_PERSONAS)
  @ApiOperation({ summary: 'Mark everything read' })
  @ZodResponse({ status: 200, description: 'Unread items (0)', type: UnreadCountDto })
  markAllNotificationsRead(): UnreadCount {
    return notImplemented('BKZ-34');
  }

  @Post(':notificationId/read')
  @HttpCode(200)
  @ApiRoles(...MOBILE_PERSONAS)
  @ApiOperation({ summary: 'Mark one item read (only my own: 404 otherwise)' })
  @ZodResponse({ status: 200, description: 'The item', type: NotificationDto })
  @ApiErrors(400, 404)
  markNotificationRead(@IdParam('notificationId') _notificationId: string): Notification {
    return notImplemented('BKZ-34');
  }
}

/** Support contacts and the app-version check, shared by every app. */
@ApiTags('app')
@Controller()
export class AppInfoContract {
  @Get('support-contacts')
  @ApiRoles(...ANY_SIGNED_IN)
  @ApiOperation({ summary: 'How to reach support (from settings)' })
  @ZodResponse({ status: 200, description: 'Support contacts', type: SupportContactsDto })
  getSupportContacts(): SupportContacts {
    return notImplemented('BKZ-20');
  }

  @Get('app-version')
  @ApiPublic()
  @ApiOperation({ summary: 'Latest and minimum supported app version for a platform (BR-12)' })
  @ZodResponse({ status: 200, description: 'Versions', type: AppVersionDto })
  @ApiErrors(400)
  getAppVersion(@Query() _query: AppVersionQueryDto): AppVersion {
    return notImplemented('BKZ-40');
  }
}
