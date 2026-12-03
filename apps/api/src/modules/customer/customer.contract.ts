import {
  AcceptConsentsSchema,
  AddressInputSchema,
  type AvailablePlanList,
  AvailablePlanListSchema,
  BrowseCatalogueQuerySchema,
  BucketListDraftSchema,
  type CatalogueTitleDetail,
  CatalogueTitleDetailSchema,
  type CatalogueTitlePage,
  CatalogueTitlePageSchema,
  CheckoutRequestSchema,
  type CheckoutSession,
  CheckoutSessionSchema,
  type CustomerHome,
  CustomerHomeSchema,
  type CustomerProfile,
  CustomerProfileSchema,
  CustomerProfileUpdateSchema,
  type CustomerSlotList,
  CustomerSlotListSchema,
  DeletionRequestInputSchema,
  ListCustomerSlotsQuerySchema,
  type MyBatchPage,
  MyBatchPageSchema,
  type MyBooks,
  MyBooksSchema,
  type MyBucketList,
  MyBucketListSchema,
  type MyPaymentPage,
  MyPaymentPageSchema,
  type MyReplenishment,
  MyReplenishmentSchema,
  type MySubscriptionState,
  MySubscriptionStateSchema,
  PageQuerySchema,
  ReplenishmentCreateSchema,
} from '@bookz/schemas';
import { Body, Controller, Get, HttpCode, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import {
  ApiErrors,
  ApiIdempotencyKey,
  ApiRoles,
  IdParam,
  notImplemented,
  SUBSCRIBER_ONLY,
} from '../../common/route.contract';

class CustomerProfileDto extends createZodDto(CustomerProfileSchema, { codec: true }) {}
class CustomerProfileUpdateDto extends createZodDto(CustomerProfileUpdateSchema) {}
class AddressInputDto extends createZodDto(AddressInputSchema) {}
class AcceptConsentsDto extends createZodDto(AcceptConsentsSchema) {}
class DeletionRequestInputDto extends createZodDto(DeletionRequestInputSchema) {}
class CustomerHomeDto extends createZodDto(CustomerHomeSchema, { codec: true }) {}
class BrowseCatalogueQueryDto extends createZodDto(BrowseCatalogueQuerySchema) {}
class CatalogueTitlePageDto extends createZodDto(CatalogueTitlePageSchema, { codec: true }) {}
class CatalogueTitleDetailDto extends createZodDto(CatalogueTitleDetailSchema, { codec: true }) {}
class AvailablePlanListDto extends createZodDto(AvailablePlanListSchema, { codec: true }) {}
class CheckoutRequestDto extends createZodDto(CheckoutRequestSchema) {}
class CheckoutSessionDto extends createZodDto(CheckoutSessionSchema, { codec: true }) {}
class MySubscriptionStateDto extends createZodDto(MySubscriptionStateSchema, { codec: true }) {}
class PageQueryDto extends createZodDto(PageQuerySchema) {}
class MyPaymentPageDto extends createZodDto(MyPaymentPageSchema, { codec: true }) {}
class MyBucketListDto extends createZodDto(MyBucketListSchema, { codec: true }) {}
class BucketListDraftDto extends createZodDto(BucketListDraftSchema) {}
class MyBooksDto extends createZodDto(MyBooksSchema, { codec: true }) {}
class MyBatchPageDto extends createZodDto(MyBatchPageSchema, { codec: true }) {}
class ListCustomerSlotsQueryDto extends createZodDto(ListCustomerSlotsQuerySchema) {}
class CustomerSlotListDto extends createZodDto(CustomerSlotListSchema, { codec: true }) {}
class ReplenishmentCreateDto extends createZodDto(ReplenishmentCreateSchema) {}
class MyReplenishmentDto extends createZodDto(MyReplenishmentSchema, { codec: true }) {}

/**
 * The Customer persona (hard rule 8: SUBSCRIBER only). The subscriber always comes from the access
 * token; no route takes a subscriber id.
 */
@ApiTags('customer')
@Controller('customer')
export class CustomerContract {
  /* Profile and onboarding (BKZ-18, BKZ-20, BKZ-39) ---------------------------------------- */

  @Get('profile')
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({
    summary: 'My account, with the onboarding step to show and the consents still needed',
  })
  @ZodResponse({ status: 200, description: 'My profile', type: CustomerProfileDto })
  getMyProfile(): CustomerProfile {
    return notImplemented('BKZ-20');
  }

  @Patch('profile')
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({ summary: 'Change my name or email' })
  @ZodResponse({ status: 200, description: 'My profile', type: CustomerProfileDto })
  @ApiErrors(400, 409)
  updateMyProfile(@Body() _body: CustomerProfileUpdateDto): CustomerProfile {
    return notImplemented('BKZ-20');
  }

  @Put('address')
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({ summary: 'Set my delivery address (VISIT_SCHEDULED while a visit is booked)' })
  @ZodResponse({ status: 200, description: 'My profile', type: CustomerProfileDto })
  @ApiErrors(400, 409)
  saveMyAddress(@Body() _body: AddressInputDto): CustomerProfile {
    return notImplemented('BKZ-20');
  }

  @Post('consents')
  @HttpCode(200)
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({ summary: 'Accept the current terms, privacy and damage policies' })
  @ZodResponse({ status: 200, description: 'My profile', type: CustomerProfileDto })
  @ApiErrors(400, 409)
  acceptConsents(@Body() _body: AcceptConsentsDto): CustomerProfile {
    return notImplemented('BKZ-20');
  }

  @Post('deletion-request')
  @HttpCode(200)
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({ summary: 'Ask for my account to be deleted (completed once no books are out)' })
  @ZodResponse({ status: 200, description: 'My profile', type: CustomerProfileDto })
  @ApiErrors(400, 409)
  requestAccountDeletion(@Body() _body: DeletionRequestInputDto): CustomerProfile {
    return notImplemented('BKZ-20');
  }

  /* Catalogue (BKZ-12, BKZ-19) -------------------------------------------------------------- */

  @Get('home')
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({ summary: 'Home: the live banner, categories and new arrivals' })
  @ZodResponse({ status: 200, description: 'Home', type: CustomerHomeDto })
  getCustomerHome(): CustomerHome {
    return notImplemented('BKZ-12');
  }

  @Get('titles')
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({ summary: 'Search and filter the catalogue (archived titles never appear)' })
  @ZodResponse({ status: 200, description: 'One page of titles', type: CatalogueTitlePageDto })
  @ApiErrors(400)
  browseCatalogue(@Query() _query: BrowseCatalogueQueryDto): CatalogueTitlePage {
    return notImplemented('BKZ-12');
  }

  @Get('titles/:titleId')
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({ summary: 'One title with its gallery and availability' })
  @ZodResponse({ status: 200, description: 'The title', type: CatalogueTitleDetailDto })
  @ApiErrors(400, 404)
  getCatalogueTitle(@IdParam('titleId') _titleId: string): CatalogueTitleDetail {
    return notImplemented('BKZ-12');
  }

  /* Plans, subscription and payments (BKZ-22). Hard rule 4: no route here changes state. ---- */

  @Get('plans')
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({ summary: 'The plans I can choose' })
  @ZodResponse({ status: 200, description: 'Active plans', type: AvailablePlanListDto })
  listAvailablePlans(): AvailablePlanList {
    return notImplemented('BKZ-22');
  }

  @Post('subscription/checkout')
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiIdempotencyKey()
  @ApiOperation({
    summary:
      'Start the gateway checkout for a plan (NOT_APPROVED, ALREADY_SUBSCRIBED). Changes no state: the webhook does',
  })
  @ZodResponse({
    status: 201,
    description: 'What the checkout sheet needs',
    type: CheckoutSessionDto,
  })
  @ApiErrors(400, 404)
  startCheckout(@Body() _body: CheckoutRequestDto): CheckoutSession {
    return notImplemented('BKZ-22');
  }

  @Get('subscription')
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({ summary: 'My subscription, or null (poll after checkout)' })
  @ZodResponse({ status: 200, description: 'My subscription', type: MySubscriptionStateDto })
  getMySubscription(): MySubscriptionState {
    return notImplemented('BKZ-22');
  }

  @Post('subscription/cancel')
  @HttpCode(202)
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({
    summary:
      'Ask the gateway to cancel at the end of this cycle (BR-07). The status changes when its webhook arrives',
  })
  @ZodResponse({ status: 202, description: 'Requested', type: MySubscriptionStateDto })
  @ApiErrors(409)
  cancelMySubscription(): MySubscriptionState {
    return notImplemented('BKZ-22');
  }

  @Post('subscription/resume')
  @HttpCode(202)
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({
    summary: 'Undo a scheduled cancellation. The status changes when the gateway’s webhook arrives',
  })
  @ZodResponse({ status: 202, description: 'Requested', type: MySubscriptionStateDto })
  @ApiErrors(409)
  resumeMySubscription(): MySubscriptionState {
    return notImplemented('BKZ-22');
  }

  @Get('payments')
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({ summary: 'My billing history, newest first' })
  @ZodResponse({ status: 200, description: 'One page of payments', type: MyPaymentPageDto })
  @ApiErrors(400)
  listMyPayments(@Query() _query: PageQueryDto): MyPaymentPage {
    return notImplemented('BKZ-22');
  }

  /* Bucket list (BKZ-24) -------------------------------------------------------------------- */

  @Get('bucket-list')
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({ summary: 'My bucket list, in priority order, and whether I can submit it' })
  @ZodResponse({ status: 200, description: 'My bucket list', type: MyBucketListDto })
  getMyBucketList(): MyBucketList {
    return notImplemented('BKZ-24');
  }

  @Put('bucket-list')
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({ summary: 'Save my list: add, remove and reorder in one go (BUCKET_LIST_LOCKED)' })
  @ZodResponse({ status: 200, description: 'My bucket list', type: MyBucketListDto })
  @ApiErrors(400, 404, 409)
  saveMyBucketList(@Body() _body: BucketListDraftDto): MyBucketList {
    return notImplemented('BKZ-24');
  }

  @Post('bucket-list/submit')
  @HttpCode(200)
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({
    summary: 'Submit and lock my list: 6–10 titles, active subscription (BR-02, BR-04, BR-06)',
  })
  @ZodResponse({ status: 200, description: 'My bucket list, locked', type: MyBucketListDto })
  @ApiErrors(400, 409)
  submitMyBucketList(): MyBucketList {
    return notImplemented('BKZ-24');
  }

  /* My books (BKZ-26, BKZ-29) --------------------------------------------------------------- */

  @Get('my-books')
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({ summary: 'My batch at home or on its way, any batch coming back, and my swap' })
  @ZodResponse({ status: 200, description: 'My books', type: MyBooksDto })
  getMyBooks(): MyBooks {
    return notImplemented('BKZ-26');
  }

  @Get('batches')
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({ summary: 'My past batches, newest first' })
  @ZodResponse({ status: 200, description: 'One page of batches', type: MyBatchPageDto })
  @ApiErrors(400)
  listMyBatches(@Query() _query: PageQueryDto): MyBatchPage {
    return notImplemented('BKZ-26');
  }

  @Get('slots')
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({ summary: 'Pickup and delivery windows between two days, and which are free' })
  @ZodResponse({ status: 200, description: 'The slots', type: CustomerSlotListDto })
  @ApiErrors(400)
  listMySlots(@Query() _query: ListCustomerSlotsQueryDto): CustomerSlotList {
    return notImplemented('BKZ-29');
  }

  @Post('replenishment-requests')
  @ApiRoles(...SUBSCRIBER_ONLY)
  @ApiOperation({
    summary:
      'Ask for a full-batch swap in a slot (REPLENISHMENT_LIMIT: once per billing period, BR-05; SLOT_FULL)',
  })
  @ZodResponse({ status: 201, description: 'The request', type: MyReplenishmentDto })
  @ApiErrors(400, 404, 409)
  requestReplenishment(@Body() _body: ReplenishmentCreateDto): MyReplenishment {
    return notImplemented('BKZ-26');
  }
}
