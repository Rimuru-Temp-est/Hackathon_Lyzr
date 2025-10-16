// step-execution-action.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class StepExecutionActionDto {
  @ApiProperty({
    example: 'devdatta@vit.edu',
    description: 'Email or identifier of the user performing the action',
    required: false,
  })
  @IsOptional()
  @IsString()
  updatedBy?: string;

  @ApiProperty({
    example: 'Looks good, approve this step',
    description: 'Optional comment when approving the step',
    required: false,
  })
  @IsOptional()
  @IsString()
  comment?: string | null;

  @ApiProperty({
    example: 'Step does not meet requirements',
    description: 'Optional reason when rejecting the step',
    required: false,
  })
  @IsOptional()
  @IsString()
  reason?: string;
}
