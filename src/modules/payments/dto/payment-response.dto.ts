import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class PaymentResponseDto {
  @Expose()
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @Expose()
  @ApiProperty({ format: 'uuid' })
  rentalId!: string;

  @Expose()
  @ApiProperty({ format: 'uuid' })
  movieId!: string;

  @Expose()
  @ApiProperty({ example: 1200 })
  amountCents!: number;

  @Expose()
  @ApiProperty({ enum: ['PENDING', 'PAID', 'FAILED'] })
  status!: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true })
  pixCode!: string | null;

  @Expose()
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  startsAt!: Date | null;

  @Expose()
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  endsAt!: Date | null;
}
