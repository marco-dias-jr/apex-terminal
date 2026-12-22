import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

export const loginBodySchema = z.object({
  email: z.email('Please provide a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export type LoginBody = z.infer<typeof loginBodySchema>;

export class LoginSwaggerDto {
  @ApiProperty({ example: 'agent@apexterminal.com' })
  email!: string;

  @ApiProperty({ example: 'Apex@Agent2026' })
  password!: string;
}
