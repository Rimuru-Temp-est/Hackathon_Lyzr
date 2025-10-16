import { IsString, IsEnum, IsOptional } from 'class-validator';
import { ApprovalStatus } from '../../../common/enums/approval-status.enum';

export class CreateStepExecutionDto {
  @IsString()
  workflowInstanceId: string;

  @IsString()
  stepDefinitionId: string;

  @IsOptional()
  @IsEnum(ApprovalStatus)
  approvalStatus?: ApprovalStatus;

  @IsOptional()
  metadata?: Record<string, any>;

  @IsString()
  createdBy: string; // honor system
}
