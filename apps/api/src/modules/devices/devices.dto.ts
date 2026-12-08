import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const registerDeviceSchema = z.object({
  companyId: z.uuid(),
  deviceCode: z.string().min(1).max(32),
  name: z.string().min(1).max(100),
});

export const deviceCounterQuerySchema = z.object({
  fy: z.string().min(1),
});

export class RegisterDeviceInputDto extends createZodDto(registerDeviceSchema) {}
export class DeviceCounterQueryDto extends createZodDto(deviceCounterQuerySchema) {}
