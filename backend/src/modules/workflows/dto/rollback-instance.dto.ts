import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RollbackInstanceDto {
  @ApiProperty({ example: 'admin@example.com', description: 'Who triggered the rollback' })
  @IsString()
  performedBy: string;

  @ApiPropertyOptional({
    example: 'step-uuid-to-stop-at',
    description: 'Optional: stop rollback when reaching this stepDefinition id (inclusive). If omitted, rollback everything.'
  })
  @IsOptional()
  @IsString()
  stopAtStepId?: string;
}
