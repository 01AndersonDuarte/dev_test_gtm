import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';

import { PaymentStatus } from '../../../generated/prisma/enums.js';

export class PaymentFiltersDto {
  @ApiPropertyOptional({ enum: PaymentStatus })
  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;

  @ApiPropertyOptional({ format: 'uuid', description: 'UUID v4 do filme' })
  @IsOptional()
  @IsUUID('4')
  movieId?: string;
}
