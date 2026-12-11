import { ApiResponse, getSchemaPath } from '@nestjs/swagger';
import { PROBLEM_SCHEMA_NAME } from '../schemas/problem.schema.js';

/**
 * Documents an error response: `application/problem+json` with the `Problem` schema
 * (added to the document by `createOpenApiDocument`). `description` names the `code`s.
 */
export function ApiProblem(status: number, description: string) {
  return ApiResponse({
    status,
    description,
    content: {
      'application/problem+json': {
        schema: { $ref: getSchemaPath(PROBLEM_SCHEMA_NAME) },
      },
    },
  });
}
