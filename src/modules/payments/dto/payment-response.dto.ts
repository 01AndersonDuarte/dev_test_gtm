import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

export class PaymentResponseDto {
  @Expose()
  @ApiProperty({
    format: 'uuid',
    example: '00000000-0000-4000-8000-000000000003',
  })
  id!: string;

  @Expose()
  @ApiProperty({
    format: 'uuid',
    example: '00000000-0000-4000-8000-000000000004',
  })
  rentalId!: string;

  @Expose()
  @ApiProperty({
    format: 'uuid',
    example: '00000000-0000-4000-8000-000000000001',
  })
  movieId!: string;

  @Expose()
  @ApiProperty({ example: 1200 })
  amountCents!: number;

  @Expose()
  @ApiProperty({ enum: ['PENDING', 'PAID', 'FAILED'], example: 'PENDING' })
  status!: string;

  @Expose()
  @ApiProperty({ type: String, nullable: true, example: 'pix-code-example' })
  pixCode!: string | null;

  @Expose()
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  startsAt!: Date | null;

  @Expose()
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  endsAt!: Date | null;
}
