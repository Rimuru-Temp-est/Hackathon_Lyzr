// src/modules/notifications/dto/notification-response.dto.ts
import { ApiProperty } from '@nestjs/swagger';

export class NotificationResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  messageId: string | null;

  @ApiProperty({ enum: ['sent', 'failed'], example: 'sent' })
  status: 'sent' | 'failed';
}
