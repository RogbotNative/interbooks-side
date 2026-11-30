import {
  AssignPlanSchema,
  ListSubscribersQuerySchema,
  OptionalNoteSchema,
  type Plan,
  PlanCreateSchema,
  type PlanList,
  PlanListSchema,
  PlanSchema,
  PlanUpdateSchema,
  ReasonInputSchema,
  type Subscriber,
  type SubscriberPage,
  SubscriberPageSchema,
  SubscriberSchema,
} from '@bookz/schemas';
import { Body, Controller, Get, HttpCode, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import {
  ADMIN_STAFF,
  ApiErrors,
  ApiRoles,
  IdParam,
  notImplemented,
  SUPER_ADMIN_ONLY,
} from '../../common/route.contract';

class ListSubscribersQueryDto extends createZodDto(ListSubscribersQuerySchema) {}
class SubscriberPageDto extends createZodDto(SubscriberPageSchema, { codec: true }) {}
class SubscriberDto extends createZodDto(SubscriberSchema, { codec: true }) {}
class OptionalNoteDto extends createZodDto(OptionalNoteSchema) {}
class ReasonInputDto extends createZodDto(ReasonInputSchema) {}
class AssignPlanDto extends createZodDto(AssignPlanSchema) {}
class PlanListDto extends createZodDto(PlanListSchema, { codec: true }) {}
class PlanDto extends createZodDto(PlanSchema, { codec: true }) {}
class PlanCreateDto extends createZodDto(PlanCreateSchema) {}
class PlanUpdateDto extends createZodDto(PlanUpdateSchema) {}

/**
 * Subscribers (BKZ-20). Staff can read; every write is Super Admin only. Each action is refused
 * with ILLEGAL_TRANSITION unless SUBSCRIBER_TRANSITIONS allows it (PRODUCT.md §4.4).
 */
@ApiTags('subscribers')
@Controller('admin/subscribers')
export class SubscribersContract {
  @Get()
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Search and filter subscribers (deletion requests: status filter)' })
  @ZodResponse({ status: 200, description: 'One page of subscribers', type: SubscriberPageDto })
  @ApiErrors(400)
  listSubscribers(@Query() _query: ListSubscribersQueryDto): SubscriberPage {
    return notImplemented('BKZ-20');
  }

  @Get(':subscriberId')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'One subscriber: profile, address, subscription, batch, bucket list' })
  @ZodResponse({ status: 200, description: 'The subscriber', type: SubscriberDto })
  @ApiErrors(400, 404)
  getSubscriber(@IdParam('subscriberId') _subscriberId: string): Subscriber {
    return notImplemented('BKZ-20');
  }

  @Post(':subscriberId/approve')
  @HttpCode(200)
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'PENDING_APPROVAL → APPROVED' })
  @ZodResponse({ status: 200, description: 'The approved subscriber', type: SubscriberDto })
  @ApiErrors(400, 404, 409)
  approveSubscriber(
    @IdParam('subscriberId') _subscriberId: string,
    @Body() _body: OptionalNoteDto,
  ): Subscriber {
    return notImplemented('BKZ-20');
  }

  @Post(':subscriberId/reject')
  @HttpCode(200)
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'PENDING_APPROVAL → REJECTED, with a reason' })
  @ZodResponse({ status: 200, description: 'The rejected subscriber', type: SubscriberDto })
  @ApiErrors(400, 404, 409)
  rejectSubscriber(
    @IdParam('subscriberId') _subscriberId: string,
    @Body() _body: ReasonInputDto,
  ): Subscriber {
    return notImplemented('BKZ-20');
  }

  @Post(':subscriberId/suspend')
  @HttpCode(200)
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'APPROVED → SUSPENDED, with a reason' })
  @ZodResponse({ status: 200, description: 'The suspended subscriber', type: SubscriberDto })
  @ApiErrors(400, 404, 409)
  suspendSubscriber(
    @IdParam('subscriberId') _subscriberId: string,
    @Body() _body: ReasonInputDto,
  ): Subscriber {
    return notImplemented('BKZ-20');
  }

  @Post(':subscriberId/reinstate')
  @HttpCode(200)
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'SUSPENDED → APPROVED' })
  @ZodResponse({ status: 200, description: 'The reinstated subscriber', type: SubscriberDto })
  @ApiErrors(400, 404, 409)
  reinstateSubscriber(
    @IdParam('subscriberId') _subscriberId: string,
    @Body() _body: OptionalNoteDto,
  ): Subscriber {
    return notImplemented('BKZ-20');
  }

  @Post(':subscriberId/plan')
  @HttpCode(200)
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({
    summary: 'Set the plan for the next checkout (never changes subscription state)',
  })
  @ZodResponse({ status: 200, description: 'The subscriber', type: SubscriberDto })
  @ApiErrors(400, 404, 409)
  assignPlan(
    @IdParam('subscriberId') _subscriberId: string,
    @Body() _body: AssignPlanDto,
  ): Subscriber {
    return notImplemented('BKZ-20');
  }

  @Post(':subscriberId/complete-deletion')
  @HttpCode(200)
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({
    summary:
      'DELETION_REQUESTED → DELETED: anonymise personal data, keep payments (BOOKS_STILL_OUT while books are out)',
  })
  @ZodResponse({ status: 200, description: 'The anonymised subscriber', type: SubscriberDto })
  @ApiErrors(404, 409)
  completeSubscriberDeletion(@IdParam('subscriberId') _subscriberId: string): Subscriber {
    return notImplemented('BKZ-20');
  }
}

/** Plans (BKZ-20). Super Admin only. */
@ApiTags('plans')
@Controller('admin/plans')
export class PlansContract {
  @Get()
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Every plan, active and inactive' })
  @ZodResponse({ status: 200, description: 'All plans', type: PlanListDto })
  listPlans(): PlanList {
    return notImplemented('BKZ-20');
  }

  @Post()
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Add a plan (6–10 books per batch; fee and deposit in paise)' })
  @ZodResponse({ status: 201, description: 'The new plan', type: PlanDto })
  @ApiErrors(400, 409)
  createPlan(@Body() _body: PlanCreateDto): Plan {
    return notImplemented('BKZ-20');
  }

  @Get(':planId')
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'One plan' })
  @ZodResponse({ status: 200, description: 'The plan', type: PlanDto })
  @ApiErrors(400, 404)
  getPlan(@IdParam('planId') _planId: string): Plan {
    return notImplemented('BKZ-20');
  }

  @Patch(':planId')
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Change a plan; fields left out stay as they are' })
  @ZodResponse({ status: 200, description: 'The updated plan', type: PlanDto })
  @ApiErrors(400, 404, 409)
  updatePlan(@IdParam('planId') _planId: string, @Body() _body: PlanUpdateDto): Plan {
    return notImplemented('BKZ-20');
  }

  @Post(':planId/deactivate')
  @HttpCode(200)
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Stop offering a plan (existing subscriptions continue)' })
  @ZodResponse({ status: 200, description: 'The plan', type: PlanDto })
  @ApiErrors(404)
  deactivatePlan(@IdParam('planId') _planId: string): Plan {
    return notImplemented('BKZ-20');
  }

  @Post(':planId/activate')
  @HttpCode(200)
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Offer a plan again' })
  @ZodResponse({ status: 200, description: 'The plan', type: PlanDto })
  @ApiErrors(404)
  activatePlan(@IdParam('planId') _planId: string): Plan {
    return notImplemented('BKZ-20');
  }
}
