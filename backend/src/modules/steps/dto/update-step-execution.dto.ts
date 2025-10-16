import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApprovalStatus } from '../../../common/enums/approval-status.enum';

export class UpdateStepExecutionDto {
  @IsOptional()
  @IsEnum(ApprovalStatus)
  approvalStatus?: ApprovalStatus;

  @IsOptional()
  metadata?: Record<string, any>;

  @IsString()
  updatedBy: string;
}
