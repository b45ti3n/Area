import {
  type ArgumentMetadata,
  Injectable,
  StandardSchemaValidationPipe,
  type StandardSchemaValidationPipeOptions,
} from '@nestjs/common';
import { ApiError, type FieldError } from '../exceptions/api-error.js';

type Issue = Parameters<
  NonNullable<StandardSchemaValidationPipeOptions['exceptionFactory']>
>[0][number];
type PathSegment = NonNullable<Issue['path']>[number];

/** Zod's issues carry these fields next to the Standard Schema ones. */
interface ZodIssueFields {
  code?: string;
  minimum?: number | bigint;
  maximum?: number | bigint;
  format?: string;
  values?: unknown[];
  keys?: string[];
}

/**
 * Turns schema issues into the `errors` of a `422 validation_failed`: a JSON Pointer to the
 * field, and a code the clients translate (see docs/api.md). `input` is the value that was
 * validated: a field with nothing at its path is `required`, whatever the schema expected.
 */
export function toFieldErrors(
  issues: readonly Issue[],
  input: unknown,
): FieldError[] {
  return issues.flatMap((issue): FieldError[] => {
    const keys = (issue.path ?? []).map(keyOf);
    const path = toPointer(keys);
    const zod = issue as Issue & ZodIssueFields;

    if (zod.code === 'unrecognized_keys') {
      return (zod.keys ?? []).map((key) => ({
        path: toPointer([...keys, key]),
        code: 'unknown_field',
      }));
    }
    if (valueAt(input, keys) === undefined) {
      return [{ path, code: 'required' }];
    }
    switch (zod.code) {
      case 'too_small':
        return [
          { path, code: 'too_short', params: { min: Number(zod.minimum) } },
        ];
      case 'too_big':
        return [
          { path, code: 'too_long', params: { max: Number(zod.maximum) } },
        ];
      case 'invalid_format':
        return [
          { path, code: 'invalid_format', params: { format: zod.format } },
        ];
      case 'invalid_value':
        return [
          { path, code: 'invalid_value', params: { allowed: zod.values } },
        ];
      case 'invalid_type':
        return [{ path, code: 'invalid_type' }];
      default:
        return [{ path, code: 'invalid' }];
    }
  });
}

function keyOf(segment: PathSegment): PropertyKey {
  return typeof segment === 'object' ? segment.key : segment;
}

function valueAt(input: unknown, keys: PropertyKey[]): unknown {
  let value = input;
  for (const key of keys) {
    if (typeof value !== 'object' || value === null) return undefined;
    value = (value as Record<PropertyKey, unknown>)[key];
  }
  return value;
}

/** A JSON Pointer (RFC 6901) to the value at `keys`. */
export function toPointer(keys: readonly PropertyKey[]): string {
  return keys
    .map((key) => '/' + String(key).replaceAll('~', '~0').replaceAll('/', '~1'))
    .join('');
}

class SchemaIssues {
  constructor(readonly issues: readonly Issue[]) {}
}

/**
 * Validates every `@Body({ schema })`, `@Query({ schema })` and `@Param({ schema })`, and
 * answers `422 validation_failed` with one entry per problem.
 */
@Injectable()
export class SchemaValidationPipe extends StandardSchemaValidationPipe {
  constructor() {
    super({ exceptionFactory: (issues) => new SchemaIssues(issues) });
  }

  override async transform<T>(
    value: T,
    metadata: ArgumentMetadata,
  ): Promise<T> {
    try {
      return await super.transform(value, metadata);
    } catch (error) {
      if (!(error instanceof SchemaIssues)) throw error;
      throw new ApiError(422, 'validation_failed', 'Request is not valid', {
        errors: toFieldErrors(error.issues, value),
      });
    }
  }
}
