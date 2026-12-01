import {
  type AgentTask,
  type AgentTaskPage,
  AgentTaskPageSchema,
  AgentTaskSchema,
  CompleteTaskSchema,
  FailTaskSchema,
  type FailureReasonList,
  FailureReasonListSchema,
  ListMyTasksQuerySchema,
  ProofUploadRequestSchema,
  type UploadTicket,
  UploadTicketSchema,
} from '@bookz/schemas';
import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import {
  AGENT_ONLY,
  ApiErrors,
  ApiIdempotencyKey,
  ApiRoles,
  IdParam,
  notImplemented,
} from '../../common/route.contract';

class ListMyTasksQueryDto extends createZodDto(ListMyTasksQuerySchema) {}
class AgentTaskPageDto extends createZodDto(AgentTaskPageSchema, { codec: true }) {}
class AgentTaskDto extends createZodDto(AgentTaskSchema, { codec: true }) {}
class CompleteTaskDto extends createZodDto(CompleteTaskSchema) {}
class FailTaskDto extends createZodDto(FailTaskSchema) {}
class ProofUploadRequestDto extends createZodDto(ProofUploadRequestSchema) {}
class AgentUploadTicketDto extends createZodDto(UploadTicketSchema, { codec: true }) {}
class FailureReasonListDto extends createZodDto(FailureReasonListSchema, { codec: true }) {}

/**
 * The Delivery persona (BKZ-29; hard rule 8: AGENT only). An agent sees and changes only their own
 * tasks: anyone else's answers 404. Writes need an Idempotency-Key for the offline queue (BKZ-32).
 */
@ApiTags('agent')
@Controller('agent')
export class AgentContract {
  @Get('tasks')
  @ApiRoles(...AGENT_ONLY)
  @ApiOperation({
    summary: 'My tasks: Today (by slot), Upcoming or Completed; updatedSince for sync',
  })
  @ZodResponse({ status: 200, description: 'One page of tasks', type: AgentTaskPageDto })
  @ApiErrors(400)
  listMyTasks(@Query() _query: ListMyTasksQueryDto): AgentTaskPage {
    return notImplemented('BKZ-29');
  }

  @Get('tasks/:taskId')
  @ApiRoles(...AGENT_ONLY)
  @ApiOperation({ summary: 'One of my tasks: address, copies, proofs' })
  @ZodResponse({ status: 200, description: 'The task', type: AgentTaskDto })
  @ApiErrors(400, 404)
  getMyTask(@IdParam('taskId') _taskId: string): AgentTask {
    return notImplemented('BKZ-29');
  }

  @Post('tasks/:taskId/start')
  @HttpCode(200)
  @ApiRoles(...AGENT_ONLY)
  @ApiOperation({
    summary: 'Start a task; its batch is dispatched and staff can no longer cancel it',
  })
  @ZodResponse({ status: 200, description: 'The task', type: AgentTaskDto })
  @ApiErrors(404, 409)
  startMyTask(@IdParam('taskId') _taskId: string): AgentTask {
    return notImplemented('BKZ-29');
  }

  @Post('tasks/:taskId/complete')
  @HttpCode(200)
  @ApiRoles(...AGENT_ONLY)
  @ApiIdempotencyKey()
  @ApiOperation({
    summary:
      'Complete a task with its proofs (and the pickup checklist); a swap records both legs separately',
  })
  @ZodResponse({ status: 200, description: 'The completed task', type: AgentTaskDto })
  @ApiErrors(400, 404)
  completeMyTask(@IdParam('taskId') _taskId: string, @Body() _body: CompleteTaskDto): AgentTask {
    return notImplemented('BKZ-29');
  }

  @Post('tasks/:taskId/fail')
  @HttpCode(200)
  @ApiRoles(...AGENT_ONLY)
  @ApiIdempotencyKey()
  @ApiOperation({ summary: 'ASSIGNED → FAILED with a reason from settings' })
  @ZodResponse({ status: 200, description: 'The failed task', type: AgentTaskDto })
  @ApiErrors(400, 404)
  failMyTask(@IdParam('taskId') _taskId: string, @Body() _body: FailTaskDto): AgentTask {
    return notImplemented('BKZ-29');
  }

  @Post('uploads')
  @ApiRoles(...AGENT_ONLY)
  @ApiIdempotencyKey()
  @ApiOperation({ summary: 'A signed URL for one proof photo (private bucket, valid 10 minutes)' })
  @ZodResponse({ status: 201, description: 'Where to upload', type: AgentUploadTicketDto })
  @ApiErrors(400, 404)
  createProofUpload(@Body() _body: ProofUploadRequestDto): UploadTicket {
    return notImplemented('BKZ-29');
  }

  @Get('failure-reasons')
  @ApiRoles(...AGENT_ONLY)
  @ApiOperation({ summary: 'The reasons I can pick when a task fails' })
  @ZodResponse({ status: 200, description: 'Active reasons', type: FailureReasonListDto })
  listFailureReasons(): FailureReasonList {
    return notImplemented('BKZ-29');
  }
}
