import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CreatePaymentDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  paymentId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  movieId!: string;
}
