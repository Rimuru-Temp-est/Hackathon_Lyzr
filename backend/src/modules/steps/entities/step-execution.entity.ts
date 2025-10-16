import { Entity, Column, ManyToOne } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { StepDefinition } from './step-definition.entity';
import { ApprovalStatus } from 'src/common/enums/approval-status.enum';
import { WorkflowInstance } from 'src/modules/workflows/entities/workflow-instance.entity';

@Entity('step_executions')
export class StepExecution extends BaseEntity {
  @ManyToOne(() => WorkflowInstance, instance => instance.steps, { onDelete: 'CASCADE' })
  workflowInstance: WorkflowInstance;

  @ManyToOne(() => StepDefinition, definition => definition.executions, { onDelete: 'CASCADE' })
  stepDefinition: StepDefinition;

  @Column({ type: 'enum', enum: ApprovalStatus, default: ApprovalStatus.PENDING })
  approvalStatus: ApprovalStatus;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @Column({ type: 'text', nullable: true })
  approvalComment?: string;

  @Column({ type: 'text', nullable: true })
  rejectionReason?: string;
}
