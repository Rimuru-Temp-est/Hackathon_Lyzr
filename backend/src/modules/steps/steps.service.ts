// steps.service.ts
import {
  Injectable,
  Logger,
  NotFoundException,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StepDefinition } from './entities/step-definition.entity';
import { StepExecution } from './entities/step-execution.entity';
import { WorkflowDefinition } from '../workflows/entities/workflow-definition.entity';
import { WorkflowInstance } from '../workflows/entities/workflow-instance.entity';
import { CreateStepDefinitionDto, UpdateStepDefinitionDto } from './dto/create-step-definition.dto';
import { CreateStepExecutionDto } from './dto/create-step-execution.dto';
import { UpdateStepExecutionDto } from './dto/update-step-execution.dto';
import { ApprovalStatus } from 'src/common/enums/approval-status.enum';
import { EventsService } from '../events/events.service';
import { EventAction } from 'src/common/enums/event-action.enum';
import { EventEntityType } from 'src/common/enums/event-entity-type.enum';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationEvent } from 'src/common/enums/notification-events.enum';
import { WorkflowStatus } from 'src/common/enums/workflow-status.enum';

@Injectable()
export class StepsService {
  private readonly logger = new Logger(StepsService.name);

  constructor(
    @InjectRepository(StepDefinition)
    private readonly stepRepo: Repository<StepDefinition>,

    @InjectRepository(StepExecution)
    private readonly stepExecRepo: Repository<StepExecution>,

    @InjectRepository(WorkflowDefinition)
    private readonly workflowRepo: Repository<WorkflowDefinition>,

    @InjectRepository(WorkflowInstance)
    private readonly workflowInstanceRepo: Repository<WorkflowInstance>,

    private readonly eventsService: EventsService,
    private readonly notificationsService: NotificationsService,
  ) { }

  // ─── StepDefinition Methods ────────────────────────────────────────────────
  async createStepDefinition(dto: CreateStepDefinitionDto): Promise<StepDefinition> {
    try {
      let workflowDef: WorkflowDefinition | undefined;

      if (dto.workflowDefinitionId) {
        const found = await this.workflowRepo.findOne({ where: { id: dto.workflowDefinitionId } });
        workflowDef = found ?? undefined;
        if (!workflowDef) throw new NotFoundException(`WorkflowDefinition with id ${dto.workflowDefinitionId} not found`);
      }

      const step = this.stepRepo.create({ ...dto, workflowDefinition: workflowDef });
      await this.stepRepo.save(step);
      this.logger.log(`✅ Created step: ${step.name} (${step.id})`);

      // Log event
      try {
        await this.eventsService.logEvent({
          entityType: EventEntityType.STEP_DEFINITION,
          entityId: step.id,
          action: EventAction.CREATED,
          details: {
            workflowDefinitionId: dto.workflowDefinitionId,
            type: step.type,
            isStart: step.isStart,
            isEnd: step.isEnd,
            createdBy: dto.createdBy,
          },
        });
        this.logger.log(`✅ Event logged: StepDefinition CREATED (ID: ${step.id})`);
      } catch (err) {
        this.logger.warn(`⚠️ Failed to log StepDefinition CREATED event: ${err.message}`);
      }
      return step;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error(`❌ Failed to create step: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to create step');
    }
  }

  async findAllStepDefinitions(workflowDefinitionId?: string, libraryOnly = false): Promise<StepDefinition[]> {
    try {
      const where: any = {};
      if (workflowDefinitionId) where.workflowDefinition = { id: workflowDefinitionId };
      if (libraryOnly) where.isLibraryStep = true;

      const steps = await this.stepRepo.find({ where, order: { createdAt: 'ASC' } });
      return steps;
    } catch (error) {
      throw new InternalServerErrorException('Failed to fetch steps');
    }
  }

  async findOneStepDefinition(id: string): Promise<StepDefinition> {
    const step = await this.stepRepo.findOne({ where: { id } });
    if (!step) throw new NotFoundException(`StepDefinition not found: ${id}`);
    return step;
  }

  // ─── StepExecution Methods ────────────────────────────────────────────────
async createStepExecution(dto: CreateStepExecutionDto): Promise<StepExecution> {
  const workflowInstance = await this.workflowInstanceRepo.findOne({
    where: { id: dto.workflowInstanceId },
    relations: ['steps', 'steps.stepDefinition'], // ✅ include stepDefinition
  });
  if (!workflowInstance) throw new NotFoundException(`WorkflowInstance not found: ${dto.workflowInstanceId}`);

  const stepDefinition = await this.stepRepo.findOne({ where: { id: dto.stepDefinitionId } });
  if (!stepDefinition) throw new NotFoundException(`StepDefinition not found: ${dto.stepDefinitionId}`);

  // Prevent multiple start steps
  if (stepDefinition.isStart) {
    const existingStart = workflowInstance.steps?.find(
      (s) => s.stepDefinition?.isStart // ✅ optional chaining to avoid undefined
    );
    if (existingStart) {
      throw new BadRequestException(
        `WorkflowInstance ${dto.workflowInstanceId} already has a start step "${existingStart.stepDefinition.name}"`
      );
    }
  }

  const stepExec = this.stepExecRepo.create({
    workflowInstance,
    stepDefinition,
    approvalStatus: dto.approvalStatus ?? ApprovalStatus.PENDING,
    createdBy: dto.createdBy,
  });

  await this.stepExecRepo.save(stepExec);

  await this.eventsService.logEvent({
    entityType: EventEntityType.STEP_EXECUTION,
    entityId: stepExec.id,
    action: EventAction.CREATED,
    details: {
      workflowInstanceId: stepExec.workflowInstance.id,
      stepDefinitionId: stepExec.stepDefinition.id,
      approvalStatus: stepExec.approvalStatus,
      createdBy: stepExec.createdBy,
    },
  });

  this.logger.log(`✅ StepExecution CREATED (ID: ${stepExec.id})`);

  return stepExec;
}


 async initializeStartStep(workflowInstanceId: string, createdBy: string): Promise<StepExecution | null> {
  const workflowInstance = await this.workflowInstanceRepo.findOne({
    where: { id: workflowInstanceId },
    relations: ['workflowDefinition', 'workflowDefinition.steps', 'steps'],
  });
  if (!workflowInstance) throw new NotFoundException(`WorkflowInstance not found: ${workflowInstanceId}`);

  // Check if a start step already exists
  const existingStartStep = workflowInstance.steps?.find(
    (s) => s.stepDefinition.isStart
  );
  if (existingStartStep) {
    this.logger.log(
      `⚠️ Start step "${existingStartStep.stepDefinition.name}" already exists for instance ${workflowInstanceId}`
    );
    return null; // do not create a duplicate
  }

  const startStep = workflowInstance.workflowDefinition.steps.find((s) => s.isStart);
  if (!startStep) throw new NotFoundException(`No start step defined for workflow ${workflowInstance.workflowDefinition.id}`);

  const stepExec = this.stepExecRepo.create({
    workflowInstance,
    stepDefinition: startStep,
    approvalStatus: ApprovalStatus.PENDING,
    createdBy,
  });

  await this.stepExecRepo.save(stepExec);
  this.logger.log(`✅ Initialized start step "${startStep.name}" for instance ${workflowInstanceId}`);

  return stepExec;
}
async updateStep(id: string, dto: UpdateStepDefinitionDto): Promise<StepDefinition | null> {
  const step = await this.stepRepo.findOne({
    where: { id },
    relations: ['workflowDefinition'],
  });
  if (!step) return null;

  Object.assign(step, dto);
  const updatedStep = await this.stepRepo.save(step);

  this.logger.log(`✏️ Updated step "${updatedStep.name}" by ${dto.updatedBy}`);

  await this.eventsService.logEvent(
    {
      entityType: EventEntityType.STEP_DEFINITION,
      entityId: updatedStep.id,
      action: EventAction.UPDATED,
      details: { stepName: updatedStep.name, workflowName: step.workflowDefinition?.name },
    },
    dto.updatedBy
  );

  return updatedStep;
}

async removeStep(id: string, performedBy: string): Promise<boolean> {
  const step = await this.stepRepo.findOne({
    where: { id },
    relations: ['workflowDefinition'],
  });
  if (!step) return false;

  const result = await this.stepRepo.delete(id);

  if ((result.affected ?? 0) > 0) {
    this.logger.log(`🗑️ Deleted step "${step.name}" by ${performedBy}`);

    await this.eventsService.logEvent(
      {
        entityType: EventEntityType.STEP_DEFINITION,
        entityId: step.id,
        action: EventAction.DELETED,
        details: { stepName: step.name, workflowName: step.workflowDefinition?.name },
      },
      performedBy
    );

    return true;
  }
  return false;
}


  async findAllStepExecutions(workflowInstanceId?: string): Promise<StepExecution[]> {
    const where: any = {};
    if (workflowInstanceId) where.workflowInstance = { id: workflowInstanceId };
    return this.stepExecRepo.find({ where, relations: ['stepDefinition', 'workflowInstance'], order: { createdAt: 'ASC' } });
  }

  async findOneStepExecution(id: string, relations?: string[]): Promise<StepExecution> {
    const step = await this.stepExecRepo
      .createQueryBuilder('step')
      .leftJoinAndSelect('step.stepDefinition', 'stepDefinition')
      .leftJoinAndSelect('step.workflowInstance', 'workflowInstance')
      .leftJoinAndSelect('workflowInstance.workflowDefinition', 'workflowDefinition')
      .where('step.id = :id', { id })
      .getOne();

    if (!step) throw new NotFoundException(`StepExecution not found: ${id}`);
    return step;
  }



  async updateStepExecution(id: string, dto: UpdateStepExecutionDto): Promise<StepExecution> {
    const step = await this.stepExecRepo.findOne({
      where: { id },
      relations: ['stepDefinition', 'workflowInstance'],
    });
    if (!step) throw new NotFoundException(`StepExecution not found: ${id}`);

    // Update only if provided
    if (dto.approvalStatus) step.approvalStatus = dto.approvalStatus;
    step.updatedBy = dto.updatedBy;

    await this.stepExecRepo.save(step);
    let action = EventAction.UPDATED;
    if (step.approvalStatus === ApprovalStatus.APPROVED) action = EventAction.APPROVED;
    else if (step.approvalStatus === ApprovalStatus.REJECTED) action = EventAction.REJECTED;

    try {
      await this.eventsService.logEvent({
        entityType: EventEntityType.STEP_EXECUTION,
        entityId: step.id,
        action,
        details: {
          workflowInstanceId: step.workflowInstance.id,
          stepDefinitionId: step.stepDefinition.id,
          approvalStatus: step.approvalStatus,
          updatedBy: step.updatedBy,
        },
      });
      this.logger.log(`✅ Event logged: StepExecution ${action} (ID: ${step.id})`);
    } catch (err) {
      this.logger.warn(`⚠️ Failed to log StepExecution ${action} event: ${err.message}`);
    }
    return step;
  }

  async rollbackInstanceSteps(
    workflowInstanceId: string,
    performedBy: string,
    stopAtStepId?: string,
  ): Promise<StepExecution[]> {
    try {
      // fetch all executions for the instance ordered by createdAt descending (latest first)
      const executions = await this.stepExecRepo.find({
        where: { workflowInstance: { id: workflowInstanceId } },
        relations: ['stepDefinition', 'workflowInstance'],
        order: { createdAt: 'DESC' },
      });

      if (!executions || executions.length === 0) {
        this.logger.warn(`No step executions found for instance ${workflowInstanceId}`);
        return [];
      }

      const toUpdate: StepExecution[] = [];
      for (const exec of executions) {
        // If stopAtStepId is provided and we have reached that step, stop collecting updates.
        if (stopAtStepId && exec.stepDefinition?.id === stopAtStepId) {
          break;
        }
        // Only update steps that are not already rolled back
        if (exec.approvalStatus !== ApprovalStatus.ROLLBACK) {
          exec.approvalStatus = ApprovalStatus.ROLLBACK;
          exec.updatedBy = performedBy;
          toUpdate.push(exec);
        }
      }

      if (toUpdate.length === 0) return [];

      // Save updates (can be a single save() call with array)
      await this.stepExecRepo.save(toUpdate as any);

      // Log events for each updated execution if EventsService available
      if (this.eventsService) {
        for (const updated of toUpdate) {
          await this.eventsService.logEvent({
            entityType: EventEntityType.STEP_EXECUTION,
            entityId: updated.id,
            action: EventAction.ROLLED_BACK,
            details: {
              workflowInstanceId,
              stepDefinitionId: updated.stepDefinition?.id,
              stepName: updated.stepDefinition?.name,
            },
          }, performedBy);
        }
      }

      this.logger.log(`Rolled back ${toUpdate.length} step execution(s) for instance ${workflowInstanceId} by ${performedBy}`);
      return toUpdate;
    } catch (error) {
      this.logger.error(`Failed rollback steps for instance ${workflowInstanceId}: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to rollback step executions');
    }
  }

  async approveStep(
    id: string,
    updatedBy: string,
    comment?: string,
  ): Promise<StepExecution> {
    const step = await this.findOneStepExecution(id, ['workflowInstance', 'workflowInstance.workflowDefinition']);
    if (!step) throw new NotFoundException(`StepExecution not found: ${id}`);

    step.approvalStatus = ApprovalStatus.APPROVED;
    step.updatedBy = updatedBy;

    // Save comment in metadata
    step.metadata = { ...(step.metadata || {}), comment };
    await this.stepExecRepo.save(step);

    // Log step-approved event
    await this.eventsService.logEvent({
      entityType: EventEntityType.STEP_EXECUTION,
      entityId: step.id,
      action: EventAction.APPROVED,
      details: {
        workflowInstanceId: step.workflowInstance.id,
        stepDefinitionId: step.stepDefinition.id,
        updatedBy,
        comment,
      },
    });

    this.logger.log(`✅ StepExecution approved: ${step.id} by ${updatedBy}`);

    // Check if all steps in the instance are approved
    const instanceId = step.workflowInstance.id;
    const allSteps = await this.stepExecRepo.find({
      where: { workflowInstance: { id: instanceId } },
    });

    const allApproved = allSteps.every((s) => s.approvalStatus === ApprovalStatus.APPROVED);

    await this.notificationsService.sendNotification({
      to: [process.env.NOTIFY_TO ?? 'devdatta.a.wagh@gmail.com'],
      event: NotificationEvent.APPROVED,
      subject: `Step Approved: ${step.stepDefinition.name}`,
      body: `Step "${step.stepDefinition.name}" in workflow "${step.workflowInstance.workflowDefinition.name}" was approved by ${updatedBy}.`,
      actions: [
        {
          label: 'View Workflow',
          url: `${process.env.APP_URL}/workflows/${instanceId}`,
        },
      ],
    });
    
    if (allApproved) {
      await this.workflowInstanceRepo.update(instanceId, {
        status: WorkflowStatus.COMPLETED,
        updatedBy,
      });

      this.logger.log(`🎉 Workflow instance ${instanceId} marked COMPLETED`);

      // Notify workflow completion
      await this.notificationsService.sendNotification({
        to: [process.env.NOTIFY_TO ?? 'devdatta.a.wagh@gmail.com'],
        event: NotificationEvent.APPROVED,
        subject: `Workflow Completed: ${step.workflowInstance.workflowDefinition.name}`,
        body: `All steps in workflow "${step.workflowInstance.workflowDefinition.name}" are approved. Workflow marked as COMPLETED.`,
        actions: [
          {
            label: 'View Workflow',
            url: `${process.env.APP_URL}/workflows/${instanceId}`,
          },
        ],
      });

      await this.eventsService.logEvent({
        entityType: EventEntityType.WORKFLOW_INSTANCE,
        entityId: instanceId,
        action: EventAction.COMPLETED,
        details: { workflowName: step.workflowInstance.workflowDefinition.name },
      });
    }

    return step;
  }

  async rejectStep(
    id: string,
    updatedBy: string,
    reason?: string,
  ): Promise<{ rejectedStep: StepExecution; rolledBackSteps: StepExecution[] }> {
    const step = await this.findOneStepExecution(id, ['workflowInstance', 'workflowInstance.workflowDefinition']);
    if (!step) throw new NotFoundException(`StepExecution not found: ${id}`);

    step.approvalStatus = ApprovalStatus.REJECTED;
    step.updatedBy = updatedBy;

    // Save reason in metadata
    step.metadata = { ...(step.metadata || {}), reason };
    await this.stepExecRepo.save(step);

    await this.eventsService.logEvent({
      entityType: EventEntityType.STEP_EXECUTION,
      entityId: step.id,
      action: EventAction.REJECTED,
      details: {
        workflowInstanceId: step.workflowInstance.id,
        stepDefinitionId: step.stepDefinition.id,
        updatedBy,
        reason,
      },
    });

    this.logger.log(`❌ StepExecution rejected: ${step.id} by ${updatedBy}`);

    // Notify rejection
    await this.notificationsService.sendNotification({
      to: [process.env.NOTIFY_TO ?? 'devdatta.a.wagh@gmail.com'],
      event: NotificationEvent.REJECTED,
      subject: `Step Rejected: ${step.stepDefinition.name}`,
      body: `Step "${step.stepDefinition.name}" in workflow "${step.workflowInstance.name ?? step.workflowInstance.workflowDefinition?.name}" was rejected by ${updatedBy}.\nReason: ${reason ?? 'No reason provided'}`,
      actions: [
        {
          label: 'View Workflow',
          url: `${process.env.APP_URL}/workflows/${step.workflowInstance.id}`,
        },
      ],
    });

    // Rollback workflow
    const rolledBackSteps = await this.rollbackInstanceSteps(step.workflowInstance.id, updatedBy);

    return { rejectedStep: step, rolledBackSteps };
  }

  async removeStepExecution(id: string, performedBy: string): Promise<boolean> {
  const stepExec = await this.stepExecRepo.findOne({ where: { id }, relations: ['stepDefinition', 'workflowInstance'] });
  if (!stepExec) return false;

  const result = await this.stepExecRepo.delete(id);
  if ((result.affected ?? 0) > 0) {
    await this.eventsService.logEvent({
      entityType: EventEntityType.STEP_EXECUTION,
      entityId: id,
      action: EventAction.DELETED,
      details: { stepName: stepExec.stepDefinition?.name, workflowInstanceId: stepExec.workflowInstance.id },
    }, performedBy);

    await this.notificationsService.sendNotification({
      to: [process.env.NOTIFY_TO ?? 'devdatta.a.wagh@gmail.com'],
      event: NotificationEvent.ROLLBACK,
      subject: `Step Execution Deleted: ${stepExec.stepDefinition?.name}`,
      body: `Step "${stepExec.stepDefinition?.name}" in workflow instance "${stepExec.workflowInstance.name ?? stepExec.workflowInstance.id}" was deleted by ${performedBy}.`,
      actions: [
        { label: 'View Workflow', url: `${process.env.APP_URL}/workflows/${stepExec.workflowInstance.id}` },
      ],
    });

    return true;
  }
  return false;
}



}
