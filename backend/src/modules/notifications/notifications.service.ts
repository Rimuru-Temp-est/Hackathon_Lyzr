// src/modules/notifications/notifications.service.ts
import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { SendNotificationDto } from './dto/send-notification.dto';
import { NotificationResponseDto } from './dto/notification-response.dto';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT),
      secure: true, // Gmail requires SSL on port 465
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }

  private buildEmailTemplate(dto: SendNotificationDto): string {
    const actionsHtml =
      dto.actions?.length
        ? `<div style="margin-top:20px;">
            ${dto.actions
              .map(
                (a) => `
              <a href="${a.url}" 
                 style="background-color:#007bff;color:white;padding:10px 15px;margin-right:10px;text-decoration:none;border-radius:5px;">
                 ${a.label}
              </a>
            `
              )
              .join('')}
          </div>`
        : '';

    return `
      <div style="font-family:Arial, sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;padding:20px;">
        <h2 style="color:#333;">${dto.subject ?? 'Workflow Notification'}</h2>
        <p>${dto.body ?? 'You have a new workflow update.'}</p>
        ${actionsHtml}
        <hr/>
        <p style="font-size:12px;color:#888;">This is an automated message from Workflow System.</p>
      </div>
    `;
  }

  async sendNotification(dto: SendNotificationDto): Promise<NotificationResponseDto> {
    try {
      const html = this.buildEmailTemplate(dto);
      const info = await this.transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to: dto.to.join(','),
        subject: dto.subject ?? 'Workflow Notification',
        html,
      });

      this.logger.log(`✅ Email sent to ${dto.to.join(', ')} | Message ID: ${info.messageId}`);
      return { messageId: info.messageId, status: 'sent' };
    } catch (error) {
      this.logger.error(`❌ Failed to send email: ${error.message}`);
      return { messageId: null, status: 'failed' };
    }
  }
}
