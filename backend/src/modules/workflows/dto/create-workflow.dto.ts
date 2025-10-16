import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsEmail } from 'class-validator';

export class CreateWorkflowDefinitionDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: 'john.doe@company.com',
    description:
      'Identifier of the user who created this workflow (usually auto-filled from auth context)',
  })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @IsOptional()
  @IsEmail()
  updatedBy?: string;
}

