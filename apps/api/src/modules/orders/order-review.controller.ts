import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import { ReviewRedateDto, ReviewResolveDto, ReviewRetryDto } from './order-review.dto.js';
import { OrderReviewService } from './order-review.service.js';

const REVIEW_ACCESS = { nav: ['orders'], can: 'approve' } as const;

@ApiTags('orders-review')
@Controller('orders/:id/review')
export class OrderReviewController {
  constructor(private readonly reviewService: OrderReviewService) {}

  // View blocked outbox events for an order
  @Access(REVIEW_ACCESS)
  @Get('blocked-events')
  getBlockedEvents(@Param() { id }: IdParam) {
    return this.reviewService.getBlockedEvents(id);
  }

  // Retry a needs_review or failed event
  @Access(REVIEW_ACCESS)
  @Post('retry')
  retry(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: ReviewRetryDto) {
    return this.reviewService.retry(user, id, body.reason);
  }

  // Re-date a blocked event (rewrites create payload if never synced, or queues alter event)
  @Access(REVIEW_ACCESS)
  @Post('redate')
  redate(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: ReviewRedateDto) {
    return this.reviewService.redate(user, id, body);
  }

  // Resolve a blocked event: either verify manual entry via connector or abandon order
  @Access(REVIEW_ACCESS)
  @Post('resolve')
  resolve(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: ReviewResolveDto) {
    return this.reviewService.resolve(user, id, body);
  }
}
