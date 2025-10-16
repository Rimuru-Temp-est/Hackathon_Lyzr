import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Logger,
  HttpCode,
  HttpStatus,
  Headers,
  Delete,
  NotFoundException,
  Put,
} from '@nestjs/common';
import { WorkflowsService } from './workflows.service';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
  ApiHeader,
} from '@nestjs/swagger';
import { WorkflowDefinition } from './entities/workflow-definition.entity';
import { CreateWorkflowDefinitionDto } from './dto/create-workflow.dto';
import { WorkflowInstance } from './entities/workflow-instance.entity';
import { CreateWorkflowInstanceDto } from './dto/create-workflow-instance.dto';
import { RollbackInstanceDto } from './dto/rollback-instance.dto';
import { UpdateWorkflowDefinitionDto } from './dto/update-workflow-definition.dto';
import { DeleteWorkflowDefinitionDto } from './dto/delete-workflow-definition.dto';
import { UpdateWorkflowInstanceDto } from './dto/update-workflow-instance.dto';

@ApiTags('Workflows')
@Controller('workflows')
export class WorkflowsController {
  private readonly logger = new Logger(WorkflowsController.name);

  constructor(private readonly workflowsService: WorkflowsService) { }

  // ────────────────────────────────────────────────
  // POST /workflows
  // ────────────────────────────────────────────────
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new workflow definition',
    description:
      'Creates a new workflow definition. Each workflow represents a reusable automation blueprint (like Leave Approval, Content Publishing, etc.).',
  })
  @ApiHeader({
    name: 'x-user-id',
    description:
      'User identifier or email of the person creating this workflow (used to populate createdBy)',
    example: 'john.doe@company.com',
    required: false,
  })
  @ApiBody({
    type: CreateWorkflowDefinitionDto,
    examples: {
      default: {
        summary: 'Example workflow creation body',
        value: {
          name: 'Leave Approval Workflow',
          description:
            'Handles employee leave approval with multi-level manager and HR approvals.',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Workflow created successfully',
    schema: {
      example: {
        id: 'b59c88b3-8c2a-42db-a9b2-b948ed82cf03',
        name: 'Leave Approval Workflow',
        description:
          'Handles employee leave approval with multi-level manager and HR approvals.',
        createdBy: 'john.doe@company.com',
        updatedBy: null,
        createdAt: '2025-10-12T11:32:00.000Z',
        updatedAt: '2025-10-12T11:32:00.000Z',
      },
    },
  })
  @ApiResponse({
    status: 500,
    description: 'Failed to create workflow',
  })
  async create(
    @Body() dto: CreateWorkflowDefinitionDto,
    @Headers('x-user-id') userId?: string,
  ): Promise<WorkflowDefinition> {
    const createdBy = userId ?? 'system';
    this.logger.log(
      `POST /workflows → creating new workflow: ${dto.name} by ${createdBy}`,
    );
    return this.workflowsService.create({ ...dto, createdBy });
  }

  // ────────────────────────────────────────────────
  // GET /workflows
  // ────────────────────────────────────────────────
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Fetch all workflow definitions',
    description:
      'Retrieves all workflow definitions in the system, sorted by creation date (latest first).',
  })
  @ApiResponse({
    status: 200,
    description: 'List of all workflow definitions',
    schema: {
      example: [
        {
          id: 'b59c88b3-8c2a-42db-a9b2-b948ed82cf03',
          name: 'Leave Approval Workflow',
          description:
            'Handles employee leave approval with multi-level manager and HR approvals.',
          createdBy: 'john.doe@company.com',
          createdAt: '2025-10-12T11:32:00.000Z',
          updatedAt: '2025-10-12T11:32:00.000Z',
        },
      ],
    },
  })
  @ApiResponse({
    status: 500,
    description: 'Failed to fetch workflows',
  })
  async findAll(): Promise<WorkflowDefinition[]> {
    this.logger.log('GET /workflows → fetching all workflows');
    return this.workflowsService.findAll();
  }

  // ────────────────────────────────────────────────
  // GET /workflows/:id
  // ────────────────────────────────────────────────
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Fetch workflow definition by ID',
    description:
      'Retrieves a specific workflow along with its steps and metadata (if any).',
  })
  @ApiParam({
    name: 'id',
    required: true,
    description: 'UUID of the workflow definition',
    example: 'b59c88b3-8c2a-42db-a9b2-b948ed82cf03',
  })
  @ApiResponse({
    status: 200,
    description: 'Workflow definition with steps (if available)',
    schema: {
      example: {
        id: 'b59c88b3-8c2a-42db-a9b2-b948ed82cf03',
        name: 'Leave Approval Workflow',
        description:
          'Handles employee leave approval with multi-level manager and HR approvals.',
        createdBy: 'john.doe@company.com',
        updatedBy: null,
        createdAt: '2025-10-12T11:32:00.000Z',
        updatedAt: '2025-10-12T11:32:00.000Z',
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Workflow not found',
  })
  @ApiResponse({
    status: 500,
    description: 'Failed to fetch workflow details',
  })
  async findOne(@Param('id') id: string): Promise<WorkflowDefinition> {
    this.logger.log(`GET /workflows/${id} → fetching workflow`);
    return this.workflowsService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a workflow definition by ID' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateWorkflowDefinitionDto,
    @Body('updatedBy') updatedBy?: string, // optional if coming from request body
  ) {
    const user = updatedBy ?? 'system'; // or get from auth context
    const updated = await this.workflowsService.update(id, dto, user);
    if (!updated) throw new NotFoundException('Workflow definition not found');
    return updated;
  }


  @Delete(':id')
  @ApiOperation({ summary: 'Delete a workflow definition by ID' })
  async remove(
    @Param('id') id: string,
    @Body() dto: DeleteWorkflowDefinitionDto,
  ) {
    const deleted = await this.workflowsService.remove(id, dto.removedBy);
    if (!deleted) throw new NotFoundException('Workflow definition not found');
    return { message: 'Workflow definition deleted successfully' };
  }

  // ───────────────────────────────
  // CREATE WORKFLOW INSTANCE
  // ───────────────────────────────
  @Post(':workflowId/instances')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new workflow instance',
    description: 'Triggers a new instance of the specified workflow definition',
  })
  @ApiParam({
    name: 'workflowId',
    description: 'UUID of the workflow definition to instantiate',
    example: 'b59c88b3-8c2a-42db-a9b2-b948ed82cf03',
  })
  @ApiBody({
    type: CreateWorkflowInstanceDto,
    examples: {
      default: {
        summary: 'Example workflow instance creation',
        value: {
          initiatedBy: 'user@example.com',
          createdBy: 'admin@example.com',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Workflow instance created successfully',
  })
  async createInstance(
    @Param('workflowId') workflowId: string,
    @Body() dto: CreateWorkflowInstanceDto,
  ): Promise<WorkflowInstance> {
    this.logger.log(`POST /workflows/${workflowId}/instances → creating instance`);
    // now matches service signature
    return this.workflowsService.createInstance(workflowId, dto);
  }
  // ───────────────────────────────
  // GET ALL INSTANCES OF WORKFLOW
  // ───────────────────────────────
  @Get(':workflowId/instances')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Fetch all workflow instances of a workflow',
    description: 'Lists all instances triggered for a specific workflow definition',
  })
  @ApiParam({
    name: 'workflowId',
    description: 'UUID of the workflow definition',
    example: 'b59c88b3-8c2a-42db-a9b2-b948ed82cf03',
  })
  @ApiResponse({
    status: 200,
    description: 'List of workflow instances',
  })
  async findInstances(@Param('workflowId') workflowId: string): Promise<WorkflowInstance[]> {
    this.logger.log(`GET /workflows/${workflowId}/instances → fetching instances`);
    return this.workflowsService.findInstancesByWorkflow(workflowId);
  }

  // ───────────────────────────────
  // GET SINGLE INSTANCE
  // ───────────────────────────────
  @Get('instances/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Fetch a single workflow instance by ID',
    description: 'Retrieves a workflow instance with steps and metadata',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID of the workflow instance',
    example: 'instance-uuid-1234',
  })
  @ApiResponse({
    status: 200,
    description: 'Workflow instance details',
  })
  async findOneInstance(@Param('id') id: string): Promise<WorkflowInstance> {
    this.logger.log(`GET /workflows/instances/${id} → fetching instance`);
    return this.workflowsService.findInstanceById(id);
  }

  @Post('instances/:id/rollback')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rollback a workflow instance' })
  @ApiParam({ name: 'id', description: 'UUID of workflow instance' })
  @ApiBody({ type: RollbackInstanceDto })
  @ApiResponse({ status: 200, description: 'Workflow instance rolled back successfully', type: WorkflowInstance })
  @ApiResponse({ status: 404, description: 'Workflow instance not found' })
  @ApiResponse({ status: 500, description: 'Failed to rollback instance' })
  async rollbackInstance(
    @Param('id') id: string,
    @Body() dto: RollbackInstanceDto,
  ): Promise<WorkflowInstance> {
    this.logger.log(`POST /workflows/instances/${id}/rollback → requested by ${dto.performedBy}`);
    return this.workflowsService.rollbackInstance(id, dto);
  }

   @Put('instances/:id')
  @ApiOperation({ summary: 'Update a workflow instance by ID' })
  async updateInstance(
    @Param('id') id: string,
    @Body() dto: UpdateWorkflowInstanceDto
  ) {
    const updated = await this.workflowsService.updateInstance(id, dto);
    if (!updated) throw new NotFoundException('Workflow instance not found');
    return updated;
  }

  @Delete('instances/:id')
  @ApiOperation({ summary: 'Delete a workflow instance by ID' })
  async removeInstance(
    @Param('id') id: string,
    @Body('removedBy') removedBy: string // Can also get from JWT if auth is used
  ) {
    const deleted = await this.workflowsService.removeInstance(id, removedBy);
    if (!deleted) throw new NotFoundException('Workflow instance not found');
    return { message: 'Workflow instance deleted successfully' };
  }


}
