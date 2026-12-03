import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  MinLength,
  registerDecorator,
  type ValidationOptions,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

function MaxUtf8Bytes(
  max: number,
  options?: ValidationOptions,
): PropertyDecorator {
  return (target, propertyKey) =>
    registerDecorator({
      name: 'maxUtf8Bytes',
      target: target.constructor,
      propertyName: String(propertyKey),
      options,
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && Buffer.byteLength(value, 'utf8') <= max,
        defaultMessage: () => `password must not exceed ${max} UTF-8 bytes`,
      },
    });
}

export class CredentialsDto {
  @ApiProperty({ example: 'cliente@example.com' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'senha-segura', minLength: 8, maxLength: 72 })
  @IsString()
  @MinLength(8)
  @MaxUtf8Bytes(72)
  password: string;
}
