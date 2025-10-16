import { Entity, Column, ManyToOne, OneToMany } from 'typeorm';
import { WorkflowDefinition } from './workflow-definition.entity';
import { WorkflowStatus } from 'src/common/enums/workflow-status.enum';
import { StepExecution } from 'src/modules/steps/entities/step-execution.entity';
import { BaseEntity } from 'src/common/entities/base.entity';


@Entity('workflow_instances')
export class WorkflowInstance extends BaseEntity {
  @ManyToOne(() => WorkflowDefinition, definition => definition.instances, { onDelete: 'CASCADE' })
  workflowDefinition: WorkflowDefinition;

  @Column({ type: 'varchar', nullable: true })
  name?: string; // ✅ Optional display name for instance

  @Column({ type: 'enum', enum: WorkflowStatus, default: WorkflowStatus.PENDING })
  status: WorkflowStatus;

  @Column({ type: 'varchar', nullable: true })
  initiatedBy: string | null;

  @OneToMany(() => StepExecution, stepExec => stepExec.workflowInstance)
  steps: StepExecution[];
}
