// src/modules/notifications/entities/notification.entity.ts
import { NotificationEvent } from 'src/common/enums/notification-events.enum';
import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('simple-array')
  to: string[]; // comma-separated emails in DB

  @Column({ type: 'enum', enum: NotificationEvent })
  event: NotificationEvent;

  @Column()
  subject: string;

  @Column('text')
  body: string;

  @Column({ type: 'jsonb', nullable: true })
  actions?: { label: string; url: string }[];

  @Column({ default: false })
  sent: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
