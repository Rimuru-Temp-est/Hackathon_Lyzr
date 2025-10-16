import { forwardRef, Module } from '@nestjs/common';
import { StepExecutionsController, StepsController } from './steps.controller';
import { StepsService } from './steps.service';
import { StepDefinition } from './entities/step-definition.entity';
import { StepExecution } from './entities/step-execution.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkflowsModule } from '../workflows/workflows.module';
import { WorkflowDefinition } from '../workflows/entities/workflow-definition.entity';
import { WorkflowInstance } from '../workflows/entities/workflow-instance.entity';
import { EventsModule } from '../events/events.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [TypeOrmModule.forFeature([StepDefinition, StepExecution, WorkflowDefinition, WorkflowInstance]),forwardRef(() => WorkflowsModule), EventsModule, NotificationsModule],
  controllers: [StepsController, StepExecutionsController],
  providers: [StepsService],
  exports:[StepsService]
})
export class StepsModule {}
