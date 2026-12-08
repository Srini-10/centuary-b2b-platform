import {
  activeInputSchema,
  credentialsSchema,
  salespersonInputSchema,
  salespersonSchema,
  salespersonUpdateSchema,
  staffCreatedSchema,
  staffInputSchema,
  staffListSchema,
  staffUserSchema,
} from '@cz/contracts';
import { Body, Controller, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import { StaffService } from './staff.service.js';

class StaffListDto extends createZodDto(staffListSchema) {}
class StaffUserDto extends createZodDto(staffUserSchema) {}
class StaffCreatedDto extends createZodDto(staffCreatedSchema) {}
class StaffInputDto extends createZodDto(staffInputSchema) {}
class CredentialsDto extends createZodDto(credentialsSchema) {}
class ActiveInputDto extends createZodDto(activeInputSchema) {}
class SalespersonDto extends createZodDto(salespersonSchema) {}
class SalespersonInputDto extends createZodDto(salespersonInputSchema) {}
class SalespersonUpdateDto extends createZodDto(salespersonUpdateSchema) {}

@ApiTags('staff')
@Access({ nav: ['staff'] })
@Controller('staff')
export class StaffController {
  constructor(private readonly staff: StaffService) {}

  @Get()
  @ZodResponse({ status: 200, type: StaffListDto })
  listStaff() {
    return this.staff.list();
  }

  @Post()
  @ZodResponse({ status: 201, type: StaffCreatedDto })
  createStaff(@CurrentUser() user: AuthUser, @Body() body: StaffInputDto) {
    return this.staff.create(user, body);
  }

  @Put(':id')
  @ZodResponse({ status: 200, type: StaffUserDto })
  updateStaff(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: StaffInputDto) {
    return this.staff.update(user, id, body);
  }

  @Post(':id/password-reset')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: CredentialsDto })
  resetStaffPassword(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.staff.resetPassword(user, id);
  }

  @Put(':id/active')
  @ZodResponse({ status: 200, type: StaffUserDto })
  setStaffActive(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: ActiveInputDto) {
    return this.staff.setActive(user, id, body.active);
  }

  @Post('salespersons')
  @ZodResponse({ status: 201, type: SalespersonDto })
  createSalesperson(@CurrentUser() user: AuthUser, @Body() body: SalespersonInputDto) {
    return this.staff.createSalesperson(user, body);
  }

  @Put('salespersons/:id')
  @ZodResponse({ status: 200, type: SalespersonDto })
  updateSalesperson(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: SalespersonUpdateDto) {
    return this.staff.updateSalesperson(user, id, body);
  }
}
