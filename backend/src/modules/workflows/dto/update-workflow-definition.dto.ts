import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UpdateWorkflowDefinitionDto {
  @ApiPropertyOptional({ example: 'Updated Workflow Name', description: 'Updated name of the workflow' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 'Updated description', description: 'Updated description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
      example: 'devdatta.a.wagh@gmail.com',
      description: 'Email or identifier of the user performing the action',
    })
    @IsOptional()
    @IsString()
    updatedBy: string;


}