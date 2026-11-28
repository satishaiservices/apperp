import { BadRequestException, PipeTransform } from '@nestjs/common';
import { Matches, ValidationOptions } from 'class-validator';

/**
 * Record IDs are UUIDs, except rows created by seed.sql, which use readable ids
 * such as "proj-0001-0000-0000-000000000001". Accept both: letters, digits and
 * dashes, at most 36 characters (the VARCHAR(36) column size).
 */
export const ENTITY_ID_PATTERN = /^[A-Za-z0-9-]{1,36}$/;

export function IsEntityId(options?: ValidationOptions) {
  return Matches(ENTITY_ID_PATTERN, {
    message: '$property must be a valid id',
    ...options,
  });
}

export class ParseEntityIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (typeof value !== 'string' || !ENTITY_ID_PATTERN.test(value)) {
      throw new BadRequestException('Validation failed (valid id is expected)');
    }
    return value;
  }
}
