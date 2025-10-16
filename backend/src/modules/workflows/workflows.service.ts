import {
    Injectable,
    Logger,
    NotFoundException,
    InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkflowDefinition } from './entities/workflow-definition.entity';
import { CreateWorkflowDefinitionDto } from './dto/create-workflow.dto';
import { WorkflowInstance } from './entities/workflow-instance.entity';
import { CreateWorkflowInstanceDto } from './dto/create-workflow-instance.dto';
import { StepsService } from '../steps/steps.service';
import { WorkflowStatus } from 'src/common/enums/workflow-status.enum';
import { EventsService } from '../events/events.service';
import { EventEntityType } from 'src/common/enums/event-entity-type.enum';
import { EventAction } from 'src/common/enums/event-action.enum';
import { StepExecution } from '../steps/entities/step-execution.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationEvent } from 'src/common/enums/notification-events.enum';
import { UpdateWorkflowDefinitionDto } from './dto/update-workflow-definition.dto';
import { UpdateWorkflowInstanceDto } from './dto/update-workflow-instance.dto';

@Injectable()
export class WorkflowsService {
    private readonly logger = new Logger(WorkflowsService.name);

    constructor(
        @InjectRepository(WorkflowDefinition)
        private readonly workflowRepo: Repository<WorkflowDefinition>,

        @InjectRepository(WorkflowInstance)
        private readonly instanceRepo: Repository<WorkflowInstance>,
        private readonly stepsService: StepsService,
        private readonly eventsService: EventsService,
        private readonly notificationsService: NotificationsService,
    ) { }

    async create(dto: CreateWorkflowDefinitionDto): Promise<WorkflowDefinition> {
        try {
            const workflow = this.workflowRepo.create({
                ...dto,
                updatedBy: dto.updatedBy || dto.createdBy,
            });
            const savedWorkflow = await this.workflowRepo.save(workflow);

            this.logger.log(`[${new Date().toISOString()}] Created workflow: ${savedWorkflow.name}`);

            // ✅ Log event
            await this.eventsService.logEvent({
                entityType: EventEntityType.WORKFLOW_DEFINITION,
                entityId: savedWorkflow.id,
                action: EventAction.CREATED,
                details: { name: savedWorkflow.name, description: savedWorkflow.description },
            }, dto.createdBy);

            return savedWorkflow;
        } catch (error) {
            this.logger.error(`❌ Failed to create workflow: ${error.message}`, error.stack);
            throw new InternalServerErrorException('Failed to create workflow');
        }
    }


    async findAll(limit = 20, offset = 0): Promise<WorkflowDefinition[]> {
        try {
            const workflows = await this.workflowRepo.find({
                order: { createdAt: 'DESC' },
            });
            this.logger.log(`📦 Retrieved ${workflows.length} workflows`);
            return workflows;
        } catch (error) {
            this.logger.error(`❌ Failed to fetch workflows: ${error.message}`);
            throw new InternalServerErrorException('Failed to fetch workflows');
        }
    }

    async findOne(id: string): Promise<WorkflowDefinition> {
        try {
            const workflow = await this.workflowRepo.findOne({
                where: { id },
                relations: ['steps'],
            }).catch(() => null);

            if (!workflow) {
                this.logger.warn(`⚠️ Workflow not found: ${id}`);
                throw new NotFoundException(`Workflow with id ${id} not found`);
            }

            this.logger.log(
                `📄 Retrieved workflow: ${workflow.name}, created by ${workflow.createdBy}`,
            );
            return workflow;
        } catch (error) {
            if (error instanceof NotFoundException) throw error;
            this.logger.error(`❌ Failed to fetch workflow ${id}: ${error.message}`);
            throw new InternalServerErrorException('Failed to fetch workflow details');
        }
    }

    async update(id: string, dto: UpdateWorkflowDefinitionDto, updatedBy: string): Promise<WorkflowDefinition | null> {
        const workflow = await this.findOne(id);
        if (!workflow) return null;

        Object.assign(workflow, dto);
        workflow.updatedBy = updatedBy;

        const savedWorkflow = await this.workflowRepo.save(workflow);

        // Log the update event
        this.logger.log(`✅ Updated workflow definition ${savedWorkflow.id} (${savedWorkflow.name}) by ${updatedBy}`);
        await this.eventsService.logEvent(
            {
                entityType: EventEntityType.WORKFLOW_DEFINITION,
                entityId: savedWorkflow.id,
                action: EventAction.UPDATED,
                details: { updatedFields: Object.keys(dto) },
            },
            updatedBy,
        );

        return savedWorkflow;
    }

    async remove(id: string, removedBy: string): Promise<boolean> {
        const workflow = await this.findOne(id);
        if (!workflow) return false;

        const result = await this.workflowRepo.delete(id);
        const deleted = (result.affected ?? 0) > 0;

        if (deleted) {
            this.logger.log(`🗑️ Deleted workflow definition ${id} by ${removedBy}`);

            await this.eventsService.logEvent(
                {
                    entityType: EventEntityType.WORKFLOW_DEFINITION,
                    entityId: id,
                    action: EventAction.DELETED,
                    details: { name: workflow.name },
                },
                removedBy,
            );
        }
        // Notification
    await this.notificationsService.sendNotification({
      to: [removedBy, process.env.NOTIFY_TO ?? 'devdatta.a.wagh@gmail.com'],
      event: NotificationEvent.WORKFLOW_DEF_DELETED,
      subject: `Workflow Definition Deleted: ${workflow.name}`,
      body: `Workflow definition "${workflow.name}" was deleted by ${removedBy}.`,
      actions: [
        {
          label: 'View Workflows',
          url: `${process.env.APP_URL}/workflows`,
        },
      ],
    });

        return deleted;
    }



    // ───────────────────────────────
    // CREATE INSTANCE
    // ───────────────────────────────
    /**
     * Create a workflow instance and auto-initialize its start step (if any).
     * Accepts workflowId and DTO containing initiatedBy/createdBy.
     */
    async createInstance(
        workflowId: string,
        dto: CreateWorkflowInstanceDto,
    ): Promise<WorkflowInstance> {
        const workflow = await this.workflowRepo.findOne({
            where: { id: workflowId },
            relations: ['steps'],
        });

        if (!workflow)
            throw new NotFoundException(`Workflow definition not found: ${workflowId}`);

        const instance = this.instanceRepo.create({
            workflowDefinition: workflow as any,
            name: dto.name ?? workflow.name, // ✅ auto-inherit workflow name
            status: WorkflowStatus.PENDING,
            initiatedBy: dto.initiatedBy ?? undefined,
            createdBy: dto.createdBy ?? dto.initiatedBy ?? 'system',
            updatedBy: dto.createdBy ?? dto.initiatedBy ?? 'system',
        });

        const savedInstance = await this.instanceRepo.save(instance);

        this.logger.log(
            `✅ Created workflow instance ${savedInstance.id} (${savedInstance.name}) by ${savedInstance.createdBy}`,
        );

        await this.eventsService.logEvent(
            {
                entityType: EventEntityType.WORKFLOW_INSTANCE,
                entityId: savedInstance.id,
                action: EventAction.CREATED,
                details: { workflowName: workflow.name },
            },
            savedInstance.createdBy,
        );

        // Initialize start step if exists
        const startStep = workflow.steps?.find(s => s.isStart);
        if (startStep) {
            await this.stepsService.initializeStartStep(savedInstance.id, savedInstance.createdBy);
            this.logger.log(`Initialized start step "${startStep.name}" for instance ${savedInstance.id}`);
        }

        return savedInstance;
    }



    // ───────────────────────────────
    // GET ALL INSTANCES OF WORKFLOW
    // ───────────────────────────────
    async findInstancesByWorkflow(workflowId: string): Promise<WorkflowInstance[]> {
        try {
            const workflow = await this.workflowRepo.findOne({ where: { id: workflowId } });
            if (!workflow) {
                this.logger.warn(`⚠️ Workflow not found: ${workflowId}`);
                throw new NotFoundException(`Workflow with id ${workflowId} not found`);
            }

            const instances = await this.instanceRepo.find({
                where: { workflowDefinition: { id: workflowId } },
                relations: ['workflowDefinition', 'steps'],
                order: { createdAt: 'DESC' },
            });

            this.logger.log(`📦 Retrieved ${instances.length} instances for workflow ${workflow.name}`);
            return instances;
        } catch (error) {
            this.logger.error(
                `❌ Failed to fetch workflow instances for workflow ${workflowId}: ${error.message}`,
            );
            throw new InternalServerErrorException('Failed to fetch workflow instances');
        }
    }

    // ───────────────────────────────
    // GET SINGLE INSTANCE
    // ───────────────────────────────
    async findInstanceById(id: string): Promise<WorkflowInstance> {
        try {
            const instance = await this.instanceRepo.findOne({
                where: { id },
                relations: ['workflowDefinition', 'steps'],
            });

            if (!instance) {
                this.logger.warn(`⚠️ Workflow instance not found: ${id}`);
                throw new NotFoundException(`Workflow instance with id ${id} not found`);
            }

            this.logger.log(
                `📄 Retrieved workflow instance ${instance.id} of workflow ${instance.workflowDefinition.name}`,
            );

            return instance;
        } catch (error) {
            if (error instanceof NotFoundException) throw error;
            this.logger.error(
                `❌ Failed to fetch workflow instance ${id}: ${error.message}`,
            );
            throw new InternalServerErrorException('Failed to fetch workflow instance details');
        }
    }

    async rollbackInstance(
        instanceId: string,
        dto: { performedBy: string; stopAtStepId?: string },
    ): Promise<WorkflowInstance> {
        const { performedBy, stopAtStepId } = dto;

        try {
            const instance = await this.instanceRepo.findOne({
                where: { id: instanceId },
                relations: ['workflowDefinition', 'steps', 'steps.stepDefinition'],
            });

            if (!instance) {
                this.logger.warn(`⚠️ Workflow instance not found: ${instanceId}`);
                throw new NotFoundException(`Workflow instance with id ${instanceId} not found`);
            }

            // 1) Rollback step executions (StepsService handles updating step_executions and per-step events)
            const rolledBackSteps: StepExecution[] = await this.stepsService.rollbackInstanceSteps(
                instanceId,
                performedBy,
                stopAtStepId,
            );

            // 2) Set workflow instance status to ROLLED_BACK (or decide based on partial rollback)
            instance.status = WorkflowStatus.ROLLED_BACK;
            instance.updatedBy = performedBy;
            const saved = await this.instanceRepo.save(instance);

            // 3) Log workflow-level event
            await this.eventsService.logEvent({
                entityType: EventEntityType.WORKFLOW_INSTANCE,
                entityId: saved.id,
                action: EventAction.ROLLED_BACK,
                details: {
                    performedBy,
                    stopAtStepId: stopAtStepId ?? null,
                    rolledBackStepsCount: rolledBackSteps.length,
                },
            }, performedBy);

            this.logger.log(`✅ Rolled back workflow instance ${saved.id} by ${performedBy}. Steps rolled back: ${rolledBackSteps.length}`);

            await this.notificationsService.sendNotification({
                to: [process.env.NOTIFY_TO ?? 'devdatta.a.wagh@gmail.com'],
                event: NotificationEvent.ROLLBACK,
                subject: `Workflow Rolled Back: ${instance.workflowDefinition.name}`,
                body: `Workflow "${instance.workflowDefinition.name}" was rolled back by ${performedBy}. 
         ${rolledBackSteps.length} step(s) were reverted.`,
                actions: [
                    {
                        label: 'View Instance',
                        url: `${process.env.APP_URL}/workflows/${instance.id}`,
                    },
                ],
            });

            // Reload with relations to return fresh data
            return this.instanceRepo.findOne({
                where: { id: saved.id },
                relations: ['workflowDefinition', 'steps', 'steps.stepDefinition'],
            }) as Promise<WorkflowInstance>;
        } catch (error) {
            if (error instanceof NotFoundException) throw error;
            this.logger.error(`❌ Failed to rollback instance ${instanceId}: ${error.message}`, error.stack);
            throw new InternalServerErrorException('Failed to rollback workflow instance');
        }
    }

    async updateInstance(
  id: string,
  dto: UpdateWorkflowInstanceDto
): Promise<WorkflowInstance | null> {
  const instance = await this.instanceRepo.findOne({
    where: { id },
    relations: ['workflowDefinition'],
  });

  if (!instance) return null;

  Object.assign(instance, dto);

  const updatedInstance = await this.instanceRepo.save(instance);

  this.logger.log(
    `✅ Updated workflow instance ${updatedInstance.id} (${updatedInstance.name}) by ${dto.updatedBy}`
  );

  await this.eventsService.logEvent(
    {
      entityType: EventEntityType.WORKFLOW_INSTANCE,
      entityId: updatedInstance.id,
      action: EventAction.UPDATED,
      details: { workflowName: updatedInstance.workflowDefinition.name },
    },
    dto.updatedBy
  );

  return updatedInstance;
}


    async removeInstance(id: string, performedBy: string): Promise<boolean> {
  const instance = await this.instanceRepo.findOne({
    where: { id },
    relations: ['workflowDefinition'],
  });

  if (!instance) return false;

  const result = await this.instanceRepo.delete(id);

  if ((result.affected ?? 0) > 0) {
    this.logger.log(
      `🗑️ Deleted workflow instance ${instance.id} (${instance.name}) by ${performedBy}`
    );

    // Log event
    await this.eventsService.logEvent(
      {
        entityType: EventEntityType.WORKFLOW_INSTANCE,
        entityId: instance.id,
        action: EventAction.DELETED,
        details: { workflowName: instance.workflowDefinition.name },
      },
      performedBy
    );

    // Send notification
    await this.notificationsService.sendNotification({
      to: [process.env.NOTIFY_TO ?? 'devdatta.a.wagh@gmail.com'],
      event: NotificationEvent.WORKFLOW_INSTANCE_DELETED,
      subject: `Workflow Instance Deleted: ${instance.workflowDefinition.name}`,
      body: `Workflow instance "${instance.name}" of workflow "${instance.workflowDefinition.name}" was deleted by ${performedBy}.`,
      actions: [
        {
          label: 'View Workflow',
          url: `${process.env.APP_URL}/workflows/${instance.workflowDefinition.id}`,
        },
      ],
    });

    return true;
  }

  return false;
}



}
