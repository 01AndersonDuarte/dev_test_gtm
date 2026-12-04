import { ApiProperty } from '@nestjs/swagger';

export class PaymentResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  movieId!: string;

  @ApiProperty({ example: 1200 })
  amountCents!: number;

  @ApiProperty({ enum: ['PENDING', 'PAID', 'FAILED'] })
  status!: string;

  @ApiProperty({ type: String, nullable: true })
  pixCode!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  startsAt!: Date | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  endsAt!: Date | null;
}
