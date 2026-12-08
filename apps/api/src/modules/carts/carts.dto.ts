import { cartLineInputSchema, cartLineQuantitySchema, cartLineStepSchema, cartSchema, checkoutInputSchema } from '@cz/contracts';
import { createZodDto } from 'nestjs-zod';

export class CartDto extends createZodDto(cartSchema) {}
export class CartLineInputDto extends createZodDto(cartLineInputSchema) {}
export class CartLineQuantityDto extends createZodDto(cartLineQuantitySchema) {}
export class CartLineStepDto extends createZodDto(cartLineStepSchema) {}
export class CheckoutInputDto extends createZodDto(checkoutInputSchema) {}
