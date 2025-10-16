import { BaseEntity } from 'src/common/entities/base.entity';
import { EventAction } from 'src/common/enums/event-action.enum';
import { EventEntityType } from 'src/common/enums/event-entity-type.enum';
import { Entity, Column } from 'typeorm';

@Entity('event_logs')
export class EventLog extends BaseEntity {
  @Column({ type: 'enum', enum: EventEntityType })
  entityType: EventEntityType;

  @Column()
  entityId: string;

  @Column({ type: 'enum', enum: EventAction })
  action: EventAction;

  @Column({ type: 'jsonb', nullable: true })
  details?: Record<string, any>;
}
