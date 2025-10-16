import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { WorkflowDefinition } from '../modules/workflows/entities/workflow-definition.entity';
import { WorkflowInstance } from '../modules/workflows/entities/workflow-instance.entity';
import { EventLog } from 'src/modules/events/entities/event-log.entity';
import { StepDefinition } from 'src/modules/steps/entities/step-definition.entity';
import { StepExecution } from 'src/modules/steps/entities/step-execution.entity';


export const ormConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: 5432,//+process.env.DB_PORT || 
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASS || 'password',
  database: process.env.DB_NAME || 'lyzr_hackathon',
  entities: [ WorkflowDefinition, WorkflowInstance, StepDefinition, StepExecution, EventLog],
  synchronize: true, // For hackathon okay; disable in prod
};

