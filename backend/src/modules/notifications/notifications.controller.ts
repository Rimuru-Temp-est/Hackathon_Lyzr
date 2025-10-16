// src/modules/notifications/notifications.controller.ts
import { Controller, Post, Body, HttpCode, HttpStatus, Logger } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { SendNotificationDto } from './dto/send-notification.dto';
import { NotificationResponseDto } from './dto/notification-response.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';

@ApiTags('Notifications')
@Controller('notifications')
export class NotificationsController {
  private readonly logger = new Logger(NotificationsController.name);

  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('send')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send a notification email' })
  @ApiBody({ type: SendNotificationDto })
  @ApiResponse({ status: 200, description: 'Notification sent successfully', type: NotificationResponseDto })
  @ApiResponse({ status: 500, description: 'Failed to send notification' })
  async sendNotification(@Body() dto: SendNotificationDto): Promise<NotificationResponseDto> {
    this.logger.log(`POST /notifications/send → sending email to ${dto.to.join(',')}`);
    return this.notificationsService.sendNotification(dto);
  }
}
