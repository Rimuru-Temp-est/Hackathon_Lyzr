import { IsOptional, IsString, IsEnum } from 'class-validator';
import { WorkflowStatus } from '../../../common/enums/workflow-status.enum';

export class UpdateWorkflowInstanceDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(WorkflowStatus)
  status?: WorkflowStatus;

  @IsString()
  updatedBy: string; // required
}
