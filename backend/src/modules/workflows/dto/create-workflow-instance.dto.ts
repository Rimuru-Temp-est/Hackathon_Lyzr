import { IsString, IsOptional } from 'class-validator';

export class CreateWorkflowInstanceDto {
  @IsOptional()
  @IsString()
  initiatedBy?: string;

  @IsOptional()
  @IsString()
  createdBy?: string;

  @IsOptional()
  @IsString()
  name?: string; // ✅ Optional instance name
}
