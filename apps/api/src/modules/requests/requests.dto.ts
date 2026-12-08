import {
  myRequestsSchema,
  pricelistInputSchema,
  pricelistPageSchema,
  pricelistQuerySchema,
  pricelistRequestSchema,
  pricelistStatusInputSchema,
  sampleInputSchema,
  samplePageSchema,
  sampleQuerySchema,
  sampleRequestSchema,
  sampleStatusInputSchema,
} from '@cz/contracts';
import { createZodDto } from 'nestjs-zod';

// Response roots carry no schema id; the shared SampleRequest and PricelistRequest ids stay on the nested lists.
export class SampleRequestDto extends createZodDto(sampleRequestSchema.extend({})) {}
export class SamplePageDto extends createZodDto(samplePageSchema) {}
export class SampleQueryDto extends createZodDto(sampleQuerySchema) {}
export class SampleStatusInputDto extends createZodDto(sampleStatusInputSchema) {}
export class SampleInputDto extends createZodDto(sampleInputSchema) {}
export class PricelistRequestDto extends createZodDto(pricelistRequestSchema.extend({})) {}
export class PricelistPageDto extends createZodDto(pricelistPageSchema) {}
export class PricelistQueryDto extends createZodDto(pricelistQuerySchema) {}
export class PricelistStatusInputDto extends createZodDto(pricelistStatusInputSchema) {}
export class PricelistInputDto extends createZodDto(pricelistInputSchema) {}
export class MyRequestsDto extends createZodDto(myRequestsSchema) {}
