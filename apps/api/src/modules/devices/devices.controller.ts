import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { DeviceCounterQueryDto, RegisterDeviceInputDto } from './devices.dto.js';
import { DevicesService } from './devices.service.js';

@ApiTags('devices')
@Controller('devices')
export class DevicesController {
  constructor(private readonly devices: DevicesService) {}

  // Startup endpoint for mobile app: fetch highest counter for this device & financial year
  @Access({ app: ['agent', 'customer'], nav: ['orders', 'dashboard'] })
  @Get(':deviceCode/counter')
  getHighestCounter(@Param('deviceCode') deviceCode: string, @Query() query: DeviceCounterQueryDto) {
    return this.devices.getHighestCounter(deviceCode, query.fy);
  }

  // Register device during initial online pairing
  @Access({ app: ['agent', 'customer'], nav: ['orders', 'dashboard'] })
  @Post('register')
  registerDevice(@CurrentUser() user: AuthUser, @Body() body: RegisterDeviceInputDto) {
    return this.devices.register(user, body);
  }
}
