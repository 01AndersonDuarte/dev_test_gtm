import { ApiProperty } from '@nestjs/swagger';

export class MovieResponseDto {
  @ApiProperty({ example: '00000000-0000-4000-8000-000000000001' })
  id!: string;

  @ApiProperty({ example: 'Maré Alta' })
  title!: string;

  @ApiProperty({ example: 1200, description: 'Preço em centavos de real' })
  priceCents!: number;

  @ApiProperty({ example: 2 })
  totalCopies!: number;

  @ApiProperty({ example: 2 })
  availableCopies!: number;
}
