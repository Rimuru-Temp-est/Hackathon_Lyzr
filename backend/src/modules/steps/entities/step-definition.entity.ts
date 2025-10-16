import { StepType } from 'src/common/enums/step-type.enum';
import { WorkflowDefinition } from 'src/modules/workflows/entities/workflow-definition.entity';
import { Entity, Column, ManyToOne, OneToMany } from 'typeorm';
import { StepExecution } from './step-execution.entity';
import { BaseEntity } from 'src/common/entities/base.entity';


@Entity('step_definitions')
export class StepDefinition extends BaseEntity {
  @ManyToOne(() => WorkflowDefinition, workflow => workflow.steps, { onDelete: 'CASCADE', nullable: true })
  workflowDefinition?: WorkflowDefinition;

  @Column()
  name: string;

  @Column({ type: 'enum', enum: StepType })
  type: StepType;

  @Column({ nullable: true })
  nextStepId?: string;

  @Column({ default: false })
  isStart: boolean;

  @Column({ default: false })
  isEnd: boolean;

  @OneToMany(() => StepExecution, exec => exec.stepDefinition)
  executions: StepExecution[];

  @Column({ default: false })
  isLibraryStep: boolean;
}
