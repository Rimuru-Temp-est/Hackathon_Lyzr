import { Controller, Post, Get, Body, Param, Query, Headers, HttpCode, HttpStatus, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiParam, ApiQuery, ApiHeader } from '@nestjs/swagger';
import { EventsService } from './events.service';
import { CreateEventDto, EventResponseDto } from './dto/create-event.dto';

@ApiTags('Events')
@Controller('events')
export class EventsController {
  private readonly logger = new Logger(EventsController.name);

  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Log an event (internal use)' })
  @ApiBody({ type: CreateEventDto, examples: {
    default: {
      summary: 'Example event',
      value: { entityType: 'WORKFLOW_INSTANCE', entityId: 'abc-123', action: 'CREATED', details: { name: 'Leave Approval' } }
    }
  }})
  @ApiHeader({ name: 'x-user-id', required: false, description: 'User who triggered the event', example: 'john.doe@company.com' })
  @ApiResponse({ status: 201, description: 'Event logged successfully', type: EventResponseDto })
  @ApiResponse({ status: 500, description: 'Failed to log event' })
  async create(@Body() dto: CreateEventDto, @Headers('x-user-id') userId?: string) {
    this.logger.log(`POST /events → logging event ${dto.action} for ${dto.entityType} ${dto.entityId}`);
    return this.eventsService.logEvent(dto, userId);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Fetch all events with optional filters' })
  @ApiQuery({ name: 'entityType', required: false, enum: ['WORKFLOW_DEFINITION', 'WORKFLOW_INSTANCE', 'STEP_DEFINITION', 'STEP_EXECUTION'] })
  @ApiQuery({ name: 'entityId', required: false, type: String })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  @ApiResponse({ status: 200, description: 'List of events', type: [EventResponseDto] })
  @ApiResponse({ status: 500, description: 'Failed to fetch events' })
  async findAll(@Query() query) {
    return this.eventsService.findAll(query);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Fetch a single event by ID' })
  @ApiParam({ name: 'id', description: 'Event ID', example: 'event-uuid-123' })
  @ApiResponse({ status: 200, description: 'Event details', type: EventResponseDto })
  @ApiResponse({ status: 404, description: 'Event not found' })
  @ApiResponse({ status: 500, description: 'Failed to fetch event' })
  async findOne(@Param('id') id: string) {
    return this.eventsService.findById(id);
  }

  @Get('workflows/:workflowId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Fetch all events for a workflow instance' })
  @ApiParam({ name: 'workflowId', description: 'Workflow instance ID', example: 'abc-123' })
  @ApiResponse({ status: 200, description: 'List of events', type: [EventResponseDto] })
  async findByWorkflow(@Param('workflowId') workflowId: string) {
    return this.eventsService.findByWorkflowInstance(workflowId);
  }

  @Get('steps/:stepId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Fetch all events for a step execution' })
  @ApiParam({ name: 'stepId', description: 'Step execution ID', example: 'step-uuid-123' })
  @ApiResponse({ status: 200, description: 'List of events', type: [EventResponseDto] })
  async findByStep(@Param('stepId') stepId: string) {
    return this.eventsService.findByStepExecution(stepId);
  }
}
