import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class DeleteWorkflowDefinitionDto {
  @ApiProperty({ description: 'User performing the deletion', example: 'devdatta@vit.edu' })
  @IsString()
  removedBy: string;
}