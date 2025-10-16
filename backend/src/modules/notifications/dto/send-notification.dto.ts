// src/modules/notifications/dto/send-notification.dto.ts
import { IsString, IsEnum, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NotificationEvent } from 'src/common/enums/notification-events.enum';

class NotificationActionDto {
  @ApiProperty({ example: 'Approve', description: 'Label shown on the action button' })
  @IsString()
  label: string;

  @ApiProperty({ example: 'https://app.example.com/approve?stepId=abc', description: 'URL the button points to' })
  @IsString()
  url: string;
}

export class SendNotificationDto {
  @ApiProperty({ 
    example: ['user1@example.com', 'user2@example.com'], 
    description: 'Recipient email(s) for this notification' 
  })
  @IsArray()
  @IsString({ each: true })
  to: string[];

  @ApiProperty({ enum: NotificationEvent, example: NotificationEvent.STEP_EXECUTION_CREATED })
  @IsEnum(NotificationEvent)
  event: NotificationEvent;

  @ApiPropertyOptional({ example: 'Step Approval Required', description: 'Email subject' })
  @IsOptional()
  @IsString()
  subject?: string;

  @ApiPropertyOptional({ 
    example: 'Step "Manager Approval" requires your approval.', 
    description: 'Email body in HTML or plain text' 
  })
  @IsOptional()
  @IsString()
  body?: string;

  @ApiPropertyOptional({
    type: [NotificationActionDto],
    description: 'Optional action buttons displayed in the email',
    examples: {
      approveReject: {
        summary: 'Approve/Reject actions for a human approval step',
        value: [
          { label: 'Approve', url: 'https://app.example.com/approve?stepId=abc' },
          { label: 'Reject', url: 'https://app.example.com/reject?stepId=abc' },
        ],
      },
      rollback: {
        summary: 'Rollback action for a failed step',
        value: [
          { label: 'Rollback', url: 'https://app.example.com/rollback?stepId=abc' },
        ],
      },
    },
  })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => NotificationActionDto)
  actions?: NotificationActionDto[];
}
 