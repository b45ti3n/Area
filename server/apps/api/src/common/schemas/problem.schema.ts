import { z } from 'zod';

/** One entry of `errors`, as `FieldError` (see `ApiError`). */
const fieldErrorSchema = z.object({
  path: z.string().describe('JSON Pointer to the field'),
  nodeId: z.string().optional().describe('Workflow node the problem is in'),
  code: z.string(),
  params: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Body of every error: `application/problem+json` (RFC 9457), as `ProblemDetailsFilter`
 * writes it. Route-specific members (`version`, `services`…) come on top: the object is open.
 */
export const problemSchema = z.looseObject({
  status: z.int(),
  code: z.string().describe('Stable code the clients translate'),
  title: z.string().describe('For developers, in English'),
  detail: z.string().optional(),
  errors: z.array(fieldErrorSchema).optional(),
  traceId: z
    .string()
    .optional()
    .describe('On 500 errors: the id of the request in the logs'),
});

/** Name of the problem schema in `components.schemas`. */
export const PROBLEM_SCHEMA_NAME = 'Problem';
