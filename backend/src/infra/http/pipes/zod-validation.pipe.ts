import {
  ArgumentMetadata,
  BadRequestException,
  PipeTransform,
} from '@nestjs/common';
import { ZodType } from 'zod';

export class ZodValidationPipe<T = unknown> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown, metadata: ArgumentMetadata): T {
    const parsed = this.schema.safeParse(value);

    if (!parsed.success) {
      const fallbackField = metadata.data ?? metadata.type;
      const errors = parsed.error.issues.map((issue) => ({
        field: issue.path.length > 0 ? issue.path.join('.') : fallbackField,
        message: issue.message,
      }));

      throw new BadRequestException({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        errors,
      });
    }

    return parsed.data;
  }
}
