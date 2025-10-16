import { IsString, IsOptional, IsEnum, IsBoolean } from 'class-validator';
import { StepType } from '../../../common/enums/step-type.enum';

export class CreateStepDefinitionDto {
  @IsString()
  workflowDefinitionId: string;

  @IsString()
  name: string;

  @IsEnum(StepType)
  type: StepType;

  @IsOptional()
  @IsString()
  nextStepId?: string;

  @IsOptional()
  @IsBoolean()
  isStart?: boolean;

  @IsOptional()
  @IsBoolean()
  isEnd?: boolean;

  @IsString()
  createdBy: string; // honor system

  @IsOptional()
  @IsBoolean()
  isLibraryStep?: boolean;
}

export class UpdateStepDefinitionDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(StepType)
  type?: StepType;

  @IsOptional()
  @IsString()
  nextStepId?: string;

  @IsOptional()
  @IsBoolean()
  isStart?: boolean;

  @IsOptional()
  @IsBoolean()
  isEnd?: boolean;

  @IsString()
  updatedBy: string;
}
