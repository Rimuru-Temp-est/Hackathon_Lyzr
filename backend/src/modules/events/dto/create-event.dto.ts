import { IsEnum, IsString, IsOptional, IsObject } from "class-validator";
import { EventAction } from "src/common/enums/event-action.enum";
import { EventEntityType } from "src/common/enums/event-entity-type.enum";

export class CreateEventDto {
  @IsEnum(EventEntityType)
  entityType: EventEntityType;

  @IsString()
  entityId: string;

  @IsEnum(EventAction)
  action: EventAction;

  @IsOptional()
  @IsObject()
  details?: Record<string, any>;
}

export class EventResponseDto {
  id: string;
  entityType: EventEntityType;
  entityId: string;
  action: EventAction;
  details?: Record<string, any>;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

