import { notificationListSchema } from '@cz/contracts';
import { Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import { type AuthUser, companyOf } from '../../common/auth/tokens.service.js';
import { NotificationsService } from './notifications.service.js';

class NotificationListDto extends createZodDto(notificationListSchema) {}

// Only the admin role has the notifications menu.
@ApiTags('notifications')
@Access({ nav: ['notifications'] })
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @ZodResponse({ status: 200, type: NotificationListDto })
  listNotifications(@CurrentUser() user: AuthUser) {
    return this.notifications.list(companyOf(user), user.id);
  }

  @Post('mark-read')
  @HttpCode(204)
  async markNotificationsRead(@CurrentUser() user: AuthUser) {
    await this.notifications.markAsRead(companyOf(user), user.id);
  }
}
