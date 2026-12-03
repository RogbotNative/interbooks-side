import {
  type Agent,
  AgentCreateSchema,
  type AgentList,
  AgentListSchema,
  AgentSchema,
  AgentUpdateSchema,
  CancelTaskSchema,
  type DeliveryTask,
  DeliveryTaskCreateSchema,
  type DeliveryTaskDetail,
  DeliveryTaskDetailSchema,
  type DeliveryTaskPage,
  DeliveryTaskPageSchema,
  DeliveryTaskSchema,
  ListDeliveryTasksQuerySchema,
  ListSlotsQuerySchema,
  ReassignTaskSchema,
  RescheduleTaskSchema,
  type SlotList,
  SlotListSchema,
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

class AgentListDto extends createZodDto(AgentListSchema, { codec: true }) {}
class AgentDto extends createZodDto(AgentSchema, { codec: true }) {}
class AgentCreateDto extends createZodDto(AgentCreateSchema) {}
class AgentUpdateDto extends createZodDto(AgentUpdateSchema) {}
class ListSlotsQueryDto extends createZodDto(ListSlotsQuerySchema) {}
class SlotListDto extends createZodDto(SlotListSchema, { codec: true }) {}
class ListDeliveryTasksQueryDto extends createZodDto(ListDeliveryTasksQuerySchema) {}
class DeliveryTaskPageDto extends createZodDto(DeliveryTaskPageSchema, { codec: true }) {}
class DeliveryTaskDto extends createZodDto(DeliveryTaskSchema, { codec: true }) {}
class DeliveryTaskDetailDto extends createZodDto(DeliveryTaskDetailSchema, { codec: true }) {}
class DeliveryTaskCreateDto extends createZodDto(DeliveryTaskCreateSchema) {}
class ReassignTaskDto extends createZodDto(ReassignTaskSchema) {}
class RescheduleTaskDto extends createZodDto(RescheduleTaskSchema) {}
class CancelTaskDto extends createZodDto(CancelTaskSchema) {}

/** Delivery agents (BKZ-29). Staff reads; only Super Admin creates or deactivates accounts. */
@ApiTags('agents')
@Controller('admin/agents')
export class AgentsContract {
  @Get()
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Every delivery agent, with today’s task count' })
  @ZodResponse({ status: 200, description: 'All agents', type: AgentListDto })
  listAgents(): AgentList {
    return notImplemented('BKZ-29');
  }

  @Post()
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Create an agent account (agents can’t sign up)' })
  @ZodResponse({ status: 201, description: 'The new agent', type: AgentDto })
  @ApiErrors(400, 409)
  createAgent(@Body() _body: AgentCreateDto): Agent {
    return notImplemented('BKZ-29');
  }

  @Patch(':agentId')
  @ApiRoles(...SUPER_ADMIN_ONLY)
  @ApiOperation({ summary: 'Change an agent, or deactivate them (active: false)' })
  @ZodResponse({ status: 200, description: 'The updated agent', type: AgentDto })
  @ApiErrors(400, 404, 409)
  updateAgent(@IdParam('agentId') _agentId: string, @Body() _body: AgentUpdateDto): Agent {
    return notImplemented('BKZ-29');
  }
}

/** Slots and delivery tasks (BKZ-29). Super Admin and Staff. */
@ApiTags('deliveries')
@Controller('admin')
export class DeliveriesContract {
  @Get('slots')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Slots between two days, with capacity and bookings' })
  @ZodResponse({ status: 200, description: 'The slots', type: SlotListDto })
  @ApiErrors(400)
  listSlots(@Query() _query: ListSlotsQueryDto): SlotList {
    return notImplemented('BKZ-29');
  }

  @Get('delivery-tasks')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'The assignment board: tasks by day, agent, status and type' })
  @ZodResponse({ status: 200, description: 'One page of tasks', type: DeliveryTaskPageDto })
  @ApiErrors(400)
  listDeliveryTasks(@Query() _query: ListDeliveryTasksQueryDto): DeliveryTaskPage {
    return notImplemented('BKZ-29');
  }

  @Post('delivery-tasks')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({
    summary: 'Assign a delivery, pickup or swap to an agent in a slot (SLOT_FULL when full)',
  })
  @ZodResponse({ status: 201, description: 'The new task', type: DeliveryTaskDto })
  @ApiErrors(400, 404, 409)
  createDeliveryTask(@Body() _body: DeliveryTaskCreateDto): DeliveryTask {
    return notImplemented('BKZ-29');
  }

  @Get('delivery-tasks/:taskId')
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'One task with its proofs and pickup checklist' })
  @ZodResponse({ status: 200, description: 'The task', type: DeliveryTaskDetailDto })
  @ApiErrors(400, 404)
  getDeliveryTask(@IdParam('taskId') _taskId: string): DeliveryTaskDetail {
    return notImplemented('BKZ-29');
  }

  @Post('delivery-tasks/:taskId/reassign')
  @HttpCode(200)
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'Give an ASSIGNED, not-started task to another agent' })
  @ZodResponse({ status: 200, description: 'The task', type: DeliveryTaskDto })
  @ApiErrors(400, 404, 409)
  reassignDeliveryTask(
    @IdParam('taskId') _taskId: string,
    @Body() _body: ReassignTaskDto,
  ): DeliveryTask {
    return notImplemented('BKZ-29');
  }

  @Post('delivery-tasks/:taskId/reschedule')
  @HttpCode(200)
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'FAILED → ASSIGNED in a new slot' })
  @ZodResponse({ status: 200, description: 'The task', type: DeliveryTaskDto })
  @ApiErrors(400, 404, 409)
  rescheduleDeliveryTask(
    @IdParam('taskId') _taskId: string,
    @Body() _body: RescheduleTaskDto,
  ): DeliveryTask {
    return notImplemented('BKZ-29');
  }

  @Post('delivery-tasks/:taskId/cancel')
  @HttpCode(200)
  @ApiRoles(...ADMIN_STAFF)
  @ApiOperation({ summary: 'ASSIGNED → CANCELLED before it starts (TASK_ALREADY_STARTED)' })
  @ZodResponse({ status: 200, description: 'The cancelled task', type: DeliveryTaskDto })
  @ApiErrors(400, 404, 409)
  cancelDeliveryTask(
    @IdParam('taskId') _taskId: string,
    @Body() _body: CancelTaskDto,
  ): DeliveryTask {
    return notImplemented('BKZ-29');
  }
}
