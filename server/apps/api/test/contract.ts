import { readFileSync } from 'node:fs';
import type { OpenAPIObject } from '@nestjs/swagger';
import { Ajv, type ValidateFunction } from 'ajv';
import { fullFormats } from 'ajv-formats/dist/formats.js';
import type { Response } from 'supertest';

/**
 * The committed OpenAPI description: the contract the clients are generated from.
 * `openapi.spec.ts` keeps it equal to the code; these tests check that the answers match it.
 */
const document = JSON.parse(
  readFileSync(new URL('../../../openapi.json', import.meta.url), 'utf8'),
) as OpenAPIObject;

// `strict: false`: OpenAPI 3.0 keywords (`nullable`, `example`) and the `components`
// added next to each schema are not JSON Schema.
const ajv = new Ajv({ allErrors: true, strict: false });
for (const [name, format] of Object.entries(fullFormats)) {
  ajv.addFormat(name, format);
}
const validators = new Map<string, ValidateFunction>();

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

interface MediaTypes {
  content?: Record<string, { schema?: object }>;
}

/**
 * Checks a response against the contract of `method path`, `path` as written in the
 * description (`/api/v1/workflows/{workflowId}`): its status must be documented, and its
 * body must have the documented content type and match the documented schema.
 */
export function expectToMatchContract(
  response: Response,
  method: Method,
  path: string,
): void {
  const route = `${method.toUpperCase()} ${path}`;
  const operation = document.paths[path]?.[method];
  if (!operation) {
    expect.fail(`${route} is not in openapi.json`);
  }
  const status = String(response.status);
  const documented = operation.responses[status] as MediaTypes | undefined;
  if (!documented) {
    expect.fail(
      `${route} answered ${status}, which openapi.json doesn't document (${Object.keys(operation.responses).join(', ')})`,
    );
  }

  if (!documented.content) {
    expect(response.text ?? '', `${route} ${status} has no body`).toBe('');
    return;
  }
  const media = documented.content[response.type];
  if (!media?.schema) {
    expect.fail(
      `${route} ${status} answered ${response.type}, openapi.json says ${Object.keys(documented.content).join(', ')}`,
    );
  }

  const validate = validator(
    `${route} ${status} ${response.type}`,
    media.schema,
  );
  validate(response.body);
  const problems = (validate.errors ?? []).map((error) =>
    `${error.instancePath || '/'} ${error.message ?? ''}`.trim(),
  );
  expect(
    problems,
    `${route} ${status}: body doesn't match openapi.json`,
  ).toEqual([]);
}

/** The schema with the document's components beside it, so `#/components/...` resolves. */
function validator(key: string, schema: object): ValidateFunction {
  let validate = validators.get(key);
  if (!validate) {
    validate = ajv.compile({ ...schema, components: document.components });
    validators.set(key, validate);
  }
  return validate;
}
