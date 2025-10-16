import { Entity, Column, OneToMany } from 'typeorm';
import { WorkflowInstance } from './workflow-instance.entity';
import { BaseEntity } from 'src/common/entities/base.entity';
import { StepDefinition } from 'src/modules/steps/entities/step-definition.entity';

@Entity('workflow_definitions')
export class WorkflowDefinition extends BaseEntity {
  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @OneToMany(() => StepDefinition, step => step.workflowDefinition, { cascade: true })
  steps: StepDefinition[];

  @OneToMany(() => WorkflowInstance, instance => instance.workflowDefinition)
  instances: WorkflowInstance[];
}
