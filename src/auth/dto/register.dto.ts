import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength, Validate, ValidateIf, ValidatorConstraint, type ValidatorConstraintInterface } from 'class-validator';

@ValidatorConstraint({ name: 'passwordByteLength', async: false })
class PasswordByteLength implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && Buffer.byteLength(value.normalize('NFKC'), 'utf8') <= 4096;
  }

  defaultMessage(): string {
    return 'Mật khẩu quá dài';
  }
}

export class RegisterDto {
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsEmail({}, { message: 'Email không hợp lệ' })
  @MaxLength(254, { message: 'Email quá dài' })
  email!: string;

  @IsString({ message: 'Mật khẩu phải là chuỗi' })
  @MinLength(8, { message: 'Mật khẩu phải có ít nhất 8 ký tự' })
  @MaxLength(128, { message: 'Mật khẩu không được vượt quá 128 ký tự' })
  @Validate(PasswordByteLength)
  password!: string;

  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsString({ message: 'Họ tên phải là chuỗi' })
  @MinLength(1, { message: 'Họ tên không được để trống' })
  @MaxLength(120, { message: 'Họ tên không được vượt quá 120 ký tự' })
  fullName?: string;
}
