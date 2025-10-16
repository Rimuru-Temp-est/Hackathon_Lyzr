import {
    Controller,
    Get,
    Post,
    Patch,
    Body,
    Param,
    Query,
    Logger,
    HttpCode,
    HttpStatus,
    BadRequestException,
    Delete,
    NotFoundException,
    Put,
} from '@nestjs/common';
import { StepsService } from './steps.service';
import { CreateStepDefinitionDto, UpdateStepDefinitionDto } from './dto/create-step-definition.dto';
import { CreateStepExecutionDto } from './dto/create-step-execution.dto';
import { UpdateStepExecutionDto } from './dto/update-step-execution.dto';
import { StepDefinition } from './entities/step-definition.entity';
import { StepExecution } from './entities/step-execution.entity';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiBody,
    ApiParam,
    ApiQuery,
} from '@nestjs/swagger';
import { StepExecutionActionDto } from './dto/step-execution-action.dto';

@ApiTags('Step Definitions')
@Controller('steps')
export class StepsController {
    private readonly logger = new Logger(StepsController.name);

    constructor(private readonly stepsService: StepsService) { }

    @Post()
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({
        summary: 'Create a new step definition',
        description: 'Creates a step which can either be workflow-specific or reusable library step.',
    })
    @ApiBody({
        type: CreateStepDefinitionDto,
        examples: {
            default: {
                summary: 'Create step example',
                value: {
                    name: 'Manager Approval',
                    type: 'HUMAN_APPROVAL',
                    workflowDefinitionId: 'workflow-uuid-123',
                    isStart: true,
                    isEnd: false,
                    isLibraryStep: false,
                },
            },
            libraryStep: {
                summary: 'Reusable library step example',
                value: {
                    name: 'Interview Scheduling',
                    type: 'AUTOMATED',
                    isLibraryStep: true,
                },
            },
        },
    })
    @ApiResponse({ status: 201, description: 'Step created successfully' })
    @ApiResponse({ status: 500, description: 'Failed to create step' })
    async createStepDefinition(@Body() dto: CreateStepDefinitionDto): Promise<StepDefinition> {
        this.logger.log(`POST /steps → creating step definition: ${dto.name}`);
        return this.stepsService.createStepDefinition(dto);
    }

    @Get()
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Fetch step definitions', description: 'Fetch all steps or filter by workflow/library' })
    @ApiQuery({ name: 'workflowDefinitionId', required: false })
    @ApiQuery({ name: 'libraryOnly', required: false })
    @ApiResponse({ status: 200, description: 'List of step definitions' })
    async getStepDefinitions(
        @Query('workflowDefinitionId') workflowDefinitionId?: string,
        @Query('libraryOnly') libraryOnly?: boolean,
    ): Promise<StepDefinition[]> {
        return this.stepsService.findAllStepDefinitions(workflowDefinitionId, libraryOnly);
    }

    @Get(':id')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Fetch step definition by ID' })
    @ApiParam({ name: 'id' })
    @ApiResponse({ status: 200, description: 'Step definition details' })
    @ApiResponse({ status: 404, description: 'Step definition not found' })
    async getStepDefinition(@Param('id') id: string): Promise<StepDefinition> {
        return this.stepsService.findOneStepDefinition(id);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Update an existing step by ID' })
    async update(
        @Param('id') id: string,
        @Body() dto: UpdateStepDefinitionDto
    ) {
        const updated = await this.stepsService.updateStep(id, dto);
        if (!updated) throw new NotFoundException('Step not found');
        return updated;
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete a step by ID' })
    async remove(
        @Param('id') id: string,
        @Query('performedBy') performedBy: string
    ) {
        if (!performedBy) throw new BadRequestException('performedBy is required');
        const deleted = await this.stepsService.removeStep(id, performedBy);
        if (!deleted) throw new NotFoundException('Step not found');
        return { message: 'Step deleted successfully' };
    }

}

@ApiTags('Step Executions')
@Controller('step-executions')
export class StepExecutionsController {
    private readonly logger = new Logger(StepExecutionsController.name);

    constructor(private readonly stepsService: StepsService) { }

    @Post()
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({ summary: 'Create a new step execution manually' })
    @ApiBody({
        type: CreateStepExecutionDto,
        examples: {
            default: {
                summary: 'Step execution creation example',
                value: {
                    workflowInstanceId: 'instance-uuid-123',
                    stepDefinitionId: 'step-uuid-123',
                    createdBy: 'user@example.com',
                },
            },
        },
    })
    @ApiResponse({ status: 201, description: 'Step execution created successfully' })
    @ApiResponse({ status: 500, description: 'Failed to create step execution' })
    async createStepExecution(@Body() dto: CreateStepExecutionDto): Promise<StepExecution> {
        this.logger.log(`POST /step-executions → creating step execution`);
        return this.stepsService.createStepExecution(dto);
    }

    @Get()
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Fetch all step executions, optionally filtered by workflow instance' })
    @ApiQuery({ name: 'workflowInstanceId', required: false })
    @ApiResponse({ status: 200, description: 'List of step executions' })
    async getStepExecutions(@Query('workflowInstanceId') workflowInstanceId?: string): Promise<StepExecution[]> {
        return this.stepsService.findAllStepExecutions(workflowInstanceId);
    }

    @Get(':id')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Fetch step execution by ID' })
    @ApiParam({ name: 'id' })
    @ApiResponse({ status: 200, description: 'Step execution details' })
    @ApiResponse({ status: 404, description: 'Step execution not found' })
    async getStepExecution(@Param('id') id: string): Promise<StepExecution> {
        return this.stepsService.findOneStepExecution(id);
    }

    @Patch(':id')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Update step execution approval status' })
    @ApiParam({ name: 'id' })
    @ApiBody({ type: UpdateStepExecutionDto })
    @ApiResponse({ status: 200, description: 'Step execution updated successfully' })
    @ApiResponse({ status: 404, description: 'Step execution not found' })
    @ApiResponse({ status: 500, description: 'Failed to update step execution' })
    async updateStepExecution(@Param('id') id: string, @Body() dto: UpdateStepExecutionDto): Promise<StepExecution> {
        return this.stepsService.updateStepExecution(id, dto);
    }

    @Post(':id/approve')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Approve a step execution' })
    @ApiParam({ name: 'id' })
    @ApiResponse({ status: 200, description: 'Step approved successfully' })
    @ApiResponse({ status: 404, description: 'Step not found' })
    @ApiResponse({ status: 500, description: 'Failed to approve step' })
    async approveStep(
        @Param('id') id: string,
        @Body() body: StepExecutionActionDto,
    ): Promise<StepExecution> {
        const updatedBy = body.updatedBy || 'system@auto';
        const comment = body.comment || undefined;
        this.logger.log(`POST /step-executions/${id}/approve → approved by ${updatedBy}`);
        return this.stepsService.approveStep(id, updatedBy, comment);
    }

    @Post(':id/reject')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Reject a step execution and rollback workflow' })
    @ApiParam({ name: 'id' })
    @ApiResponse({ status: 200, description: 'Step rejected and workflow rolled back' })
    @ApiResponse({ status: 404, description: 'Step not found' })
    @ApiResponse({ status: 500, description: 'Failed to reject step' })
    async rejectStep(
        @Param('id') id: string,
        @Body() body: StepExecutionActionDto,
    ): Promise<{ rejectedStep: StepExecution; rolledBackSteps: StepExecution[] }> {
        const updatedBy = body.updatedBy || 'system@auto';
        const reason = body.reason || undefined;
        this.logger.log(`POST /step-executions/${id}/reject → rejected by ${updatedBy}`);
        return this.stepsService.rejectStep(id, updatedBy, reason);
    }

    @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a step execution by ID' })
  @ApiParam({ name: 'id' })
  async removeStepExecution(
    @Param('id') id: string,
    @Query('performedBy') performedBy: string
  ): Promise<{ message: string }> {
    if (!performedBy) throw new BadRequestException('performedBy is required');
    const deleted = await this.stepsService.removeStepExecution(id, performedBy);
    if (!deleted) throw new NotFoundException('Step execution not found');
    return { message: 'Step execution deleted successfully' };
  }


}
