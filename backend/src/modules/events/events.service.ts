import { Injectable, Logger, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventLog } from './entities/event-log.entity';
import { CreateEventDto } from './dto/create-event.dto';

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(
    @InjectRepository(EventLog)
    private readonly eventRepo: Repository<EventLog>,
  ) {}

  async logEvent(dto: CreateEventDto, createdBy?: string): Promise<EventLog> {
    try {
      const event = this.eventRepo.create({
        ...dto,
        createdBy: createdBy || 'system',
      });
      await this.eventRepo.save(event);
      this.logger.log(`✅ Event logged: ${dto.entityType} ${dto.action} (ID: ${dto.entityId})`);
      return event;
    } catch (err) {
      this.logger.error(`❌ Failed to log event: ${err.message}`, err.stack);
      throw new InternalServerErrorException('Failed to log event');
    }
  }

  async findAll(filters?: { entityType?: string; entityId?: string; startDate?: Date; endDate?: Date }): Promise<EventLog[]> {
    try {
      const qb = this.eventRepo.createQueryBuilder('event');

      if (filters?.entityType) qb.andWhere('event.entityType = :entityType', { entityType: filters.entityType });
      if (filters?.entityId) qb.andWhere('event.entityId = :entityId', { entityId: filters.entityId });
      if (filters?.startDate) qb.andWhere('event.createdAt >= :startDate', { startDate: filters.startDate });
      if (filters?.endDate) qb.andWhere('event.createdAt <= :endDate', { endDate: filters.endDate });

      return qb.orderBy('event.createdAt', 'DESC').getMany();
    } catch (err) {
      this.logger.error(`❌ Failed to fetch events: ${err.message}`, err.stack);
      throw new InternalServerErrorException('Failed to fetch events');
    }
  }

  async findById(id: string): Promise<EventLog> {
    try {
      const event = await this.eventRepo.findOne({ where: { id } });
      if (!event) throw new NotFoundException(`Event not found: ${id}`);
      return event;
    } catch (err) {
      if (err instanceof NotFoundException) throw err;
      this.logger.error(`❌ Failed to fetch event ${id}: ${err.message}`, err.stack);
      throw new InternalServerErrorException('Failed to fetch event');
    }
  }

  async findByWorkflowInstance(workflowInstanceId: string): Promise<EventLog[]> {
    return this.findAll({ entityType: 'WORKFLOW_INSTANCE', entityId: workflowInstanceId });
  }

  async findByStepExecution(stepExecutionId: string): Promise<EventLog[]> {
    return this.findAll({ entityType: 'STEP_EXECUTION', entityId: stepExecutionId });
  }
}
