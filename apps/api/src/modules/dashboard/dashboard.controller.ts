import { dashboardSchema, navBadgesSchema } from '@cz/contracts';
import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { DashboardService } from './dashboard.service.js';

class DashboardDto extends createZodDto(dashboardSchema) {}
class NavBadgesDto extends createZodDto(navBadgesSchema) {}

@ApiTags('dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Access({ nav: ['dashboard'] })
  @Get()
  @ZodResponse({ status: 200, type: DashboardDto })
  getDashboard(@CurrentUser() user: AuthUser) {
    return this.dashboard.get(user);
  }

  // Every office role has the dashboard, so this rule admits all staff and no app user.
  @Access({ nav: ['dashboard'] })
  @Get('badges')
  @ZodResponse({ status: 200, type: NavBadgesDto })
  getNavBadges(@CurrentUser() user: AuthUser) {
    return this.dashboard.badges(user);
  }
}
