import { Module, OnModuleInit, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm'; // from 'typeorm', not @nestjs/typeorm
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from './modules/users/users.module';
import { WorkflowsModule } from './modules/workflows/workflows.module';
import { StepsModule } from './modules/steps/steps.module';
import { EventsModule } from './modules/events/events.module';
import { NotificationsModule } from './modules/notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'devuser',
      password: 'devpass',
      database: 'hackathon_db',
      autoLoadEntities: true,
      synchronize: true,
    }),
    UsersModule,
    WorkflowsModule,
    StepsModule,
    EventsModule,
    NotificationsModule,
  ],
})
export class AppModule implements OnModuleInit {
  private readonly logger = new Logger(AppModule.name);

  constructor(private dataSource: DataSource) {}

  onModuleInit() {
    if (this.dataSource.isInitialized) {
      this.logger.log('✅ Database connection is already initialized.');
      const tables = this.dataSource.entityMetadatas.map(meta => meta.tableName);
      this.logger.log(`Tables initialized: ${tables.join(', ')}`);
    } else {
      this.logger.warn('⚠️ Database connection not initialized yet.');
    }
  }
}
