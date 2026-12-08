import { companyInputSchema, companyListSchema, companySchema } from '@cz/contracts';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export class CompanyDto extends createZodDto(companySchema) {}
export class CompanyListDto extends createZodDto(companyListSchema) {}
export class CompanyInputDto extends createZodDto(companyInputSchema) {}

export class SetOfflineSyncV2Dto extends createZodDto(
  z.object({
    enabled: z.boolean(),
  }),
) {}
