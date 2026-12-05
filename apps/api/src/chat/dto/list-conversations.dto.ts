import { IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class ListConversationsDto {
  @ApiPropertyOptional({ example: 'grace', description: 'Filter by name or username' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  query?: string;
}
