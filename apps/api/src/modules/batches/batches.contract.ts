import {
  type AllocationProposal,
  AllocationProposalSchema,
  type Batch,
  type BatchPage,
  BatchPageSchema,
  BatchSchema,
  type BucketList,
  type BucketListPage,
  BucketListPageSchema,
  BucketListSchema,
  CancelBatchSchema,
  ConfirmAllocationSchema,
  type InspectionBatch,
  type InspectionQueuePage,
  InspectionBatchSchema,
  InspectionQueuePageSchema,
  ListBatchesQuerySchema,
  ListBucketListsQuerySchema,
  ListInspectionQueueQuerySchema,
  ListReplenishmentsQuerySchema,
  RecordInspectionSchema,
  type ReplenishmentPage,
  type ReplenishmentRequest,
  ReplenishmentPageSchema,
  ReplenishmentRequestSchema,
  ReturnBucketListSchema,
} from '@bookz/schemas';
import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import {
  ADMIN_STAFF,
  ApiErrors,
  ApiRoles,
  IdParam,
  notImplemented,
} from '../../common/route.contract';

class ListBucketListsQueryDto extends createZodDto(ListBucketListsQuerySchema) {}
class BucketListPageDto extends createZodDto(BucketListPageSchema, { codec: true }) {}
class BucketListDto extends createZodDto(BucketListSchema, { codec: true }) {}
class ReturnBucketListDto extends createZodDto(ReturnBucketListSchema) {}
class AllocationProposalDto extends createZodDto(AllocationProposalSchema, { codec: true }) {}
class ConfirmAllocationDto extends createZodDto(ConfirmAllocationSchema) {}
class ListBatchesQueryDto extends createZodDto(ListBatchesQuerySchema) {}
class BatchPageDto extends createZodDto(BatchPageSchema, { codec: true }) {}
class BatchDto extends createZodDto(BatchSchema, { codec: true }) {}
class CancelBatchDto extends createZodDto(CancelBatchSchema) {}
class ListReplenishmentsQueryDto extends createZodDto(ListReplenishmentsQuerySchema) {}
class ReplenishmentPageDto extends createZodDto(ReplenishmentPageSchema, { codec: true }) {}
class ReplenishmentRequestDto extends createZodDto(ReplenishmentRequestSchema, { codec: true }) {}
class ListInspectionQueueQueryDto extends createZodDto(ListInspectionQueueQuerySchema) {}
class InspectionQueuePageDto extends createZodDto(InspectionQueuePageSchema, { codec: true }) {}
class InspectionBatchDto extends createZodDto(InspectionBatchSchema, { codec: true }) {}
class RecordInspectionDto extends createZodDto(RecordInspectionSchema) {}

/** Submitted bucket lists and allocation proposals (BKZ-24/26). Super Admin and Staff. */
@ApiTags('bucket-lists')
@Controller('admin/bucket-lists')
export class BucketListsContract {
  @Get()
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Bucket lists, oldest submission first (default: SUBMITTED)' })
  @ZodResponse({ status: 200, description: 'One page of bucket lists', type: BucketListPageDto })
  @ApiErrors(400)
  listBucketLists(@Query() _query: ListBucketListsQueryDto): BucketListPage {
    return notImplemented('BKZ-24');
  }

  @Get(':bucketListId')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'One bucket list in priority order, with availability per title' })
  @ZodResponse({ status: 200, description: 'The bucket list', type: BucketListDto })
  @ApiErrors(400, 404)
  getBucketList(@IdParam('bucketListId') _bucketListId: string): BucketList {
    return notImplemented('BKZ-24');
  }

  @Post(':bucketListId/return')
  @HttpCode(200)
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'SUBMITTED → RETURNED_TO_SUBSCRIBER with a note (unlocks it)' })
  @ZodResponse({ status: 200, description: 'The returned bucket list', type: BucketListDto })
  @ApiErrors(400, 404, 409)
  returnBucketList(
    @IdParam('bucketListId') _bucketListId: string,
    @Body() _body: ReturnBucketListDto,
  ): BucketList {
    return notImplemented('BKZ-24');
  }

  @Get(':bucketListId/allocation-proposal')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({
    summary:
      'Suggest copies by priority and condition, skipping titles with none (reserves nothing)',
  })
  @ZodResponse({ status: 200, description: 'The proposal', type: AllocationProposalDto })
  @ApiErrors(400, 404, 409)
  getAllocationProposal(@IdParam('bucketListId') _bucketListId: string): AllocationProposal {
    return notImplemented('BKZ-26');
  }
}

/**
 * Batches (BKZ-26). Allocation runs only in the batch service, in one transaction with row locks
 * (hard rule 5). Super Admin and Staff.
 */
@ApiTags('batches')
@Controller('admin/batches')
export class BatchesContract {
  @Get()
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Search and filter batches' })
  @ZodResponse({ status: 200, description: 'One page of batches', type: BatchPageDto })
  @ApiErrors(400)
  listBatches(@Query() _query: ListBatchesQueryDto): BatchPage {
    return notImplemented('BKZ-26');
  }

  @Post()
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({
    summary:
      'Confirm an allocation: copies → RESERVED, batch CONFIRMED (COPY_NOT_AVAILABLE, OPEN_BATCH_EXISTS, BATCH_TOO_LARGE)',
  })
  @ZodResponse({ status: 201, description: 'The new batch', type: BatchDto })
  @ApiErrors(400, 404, 409)
  confirmAllocation(@Body() _body: ConfirmAllocationDto): Batch {
    return notImplemented('BKZ-26');
  }

  @Get(':batchId')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'One batch with its copies, timeline and delivery tasks' })
  @ZodResponse({ status: 200, description: 'The batch', type: BatchDto })
  @ApiErrors(400, 404)
  getBatch(@IdParam('batchId') _batchId: string): Batch {
    return notImplemented('BKZ-26');
  }

  @Post(':batchId/cancel')
  @HttpCode(200)
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'CONFIRMED → CANCELLED with a reason; copies → AVAILABLE' })
  @ZodResponse({ status: 200, description: 'The cancelled batch', type: BatchDto })
  @ApiErrors(400, 404, 409)
  cancelBatch(@IdParam('batchId') _batchId: string, @Body() _body: CancelBatchDto): Batch {
    return notImplemented('BKZ-26');
  }
}

/** The replenishment queue (BKZ-26, BR-05). Super Admin and Staff. */
@ApiTags('replenishment')
@Controller('admin/replenishment-requests')
export class ReplenishmentContract {
  @Get()
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Replenishment requests, earliest slot first' })
  @ZodResponse({ status: 200, description: 'One page of requests', type: ReplenishmentPageDto })
  @ApiErrors(400)
  listReplenishmentRequests(@Query() _query: ListReplenishmentsQueryDto): ReplenishmentPage {
    return notImplemented('BKZ-26');
  }

  @Get(':requestId')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'One replenishment request' })
  @ZodResponse({ status: 200, description: 'The request', type: ReplenishmentRequestDto })
  @ApiErrors(400, 404)
  getReplenishmentRequest(@IdParam('requestId') _requestId: string): ReplenishmentRequest {
    return notImplemented('BKZ-26');
  }
}

/** Return inspection (BKZ-26). Super Admin and Staff. */
@ApiTags('inspection')
@Controller('admin/inspections')
export class InspectionContract {
  @Get()
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Returned batches with copies still to inspect, oldest first' })
  @ZodResponse({ status: 200, description: 'One page of batches', type: InspectionQueuePageDto })
  @ApiErrors(400)
  listInspectionQueue(@Query() _query: ListInspectionQueueQueryDto): InspectionQueuePage {
    return notImplemented('BKZ-26');
  }

  @Get(':batchId')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'One returned batch and the state of each copy’s inspection' })
  @ZodResponse({ status: 200, description: 'The batch', type: InspectionBatchDto })
  @ApiErrors(400, 404)
  getInspectionBatch(@IdParam('batchId') _batchId: string): InspectionBatch {
    return notImplemented('BKZ-26');
  }

  @Post(':batchId/copies/:copyId')
  @HttpCode(200)
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({
    summary:
      'Record one copy: GOOD → AVAILABLE, DAMAGED → DAMAGED, MISSING → RETIRED; the batch closes when all are done',
  })
  @ZodResponse({ status: 200, description: 'The batch after this copy', type: InspectionBatchDto })
  @ApiErrors(400, 404, 409)
  recordInspection(
    @IdParam('batchId') _batchId: string,
    @IdParam('copyId') _copyId: string,
    @Body() _body: RecordInspectionDto,
  ): InspectionBatch {
    return notImplemented('BKZ-26');
  }
}
