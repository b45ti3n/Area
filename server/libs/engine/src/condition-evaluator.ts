import { isDeepStrictEqual } from 'node:util';
import {
  findTemplates,
  MissingValueError,
  renderValue,
  resolveReference,
  type TemplateContext,
} from '@app/templating';
import type { ConditionNode } from './workflow-definition.js';

/** The operators of the catalogue (`conditionOperators`), by number of operands. */
const UNARY = ['is_empty', 'is_not_empty'] as const;
const BINARY = [
  'equals',
  'not_equals',
  'contains',
  'not_contains',
  'starts_with',
  'greater_than',
  'less_than',
] as const;

export const CONDITION_OPERATORS: readonly string[] = [...BINARY, ...UNARY];

export interface ConditionOutcome {
  /** The operands as the operator saw them, for `node_runs.input`. */
  operands: { left: unknown; right?: unknown };
  result: boolean;
}

/** A missing operand: `undefined` for a lone template, the error for a longer string. */
type Operand =
  | { missing: false; value: unknown }
  | { missing: true; error: MissingValueError };

/**
 * Evaluates a condition node against the values of the run (docs/api.md, section 8).
 *
 * - An operand that is exactly one `{{ … }}` keeps the type of its value; any other string
 *   is rendered as text; numbers and booleans stay as they are.
 * - `is_empty` is true for a missing value, `""`, `[]` and `{}`; `is_not_empty` is its
 *   opposite. Every other operator fails on a missing operand, as a reaction's params do.
 * - `equals` and `not_equals` compare strictly; `contains`, `not_contains` and
 *   `starts_with` compare text; `greater_than` and `less_than` need two finite numbers
 *   (a numeric string counts).
 *
 * Throws, with a message fit for `node_runs.error`, when the condition can't be evaluated.
 */
export function evaluateCondition(
  node: ConditionNode,
  context: TemplateContext,
): ConditionOutcome {
  const { operator } = node;
  const left = resolveOperand(node.left, context);

  if (operator === 'is_empty' || operator === 'is_not_empty') {
    const empty = left.missing || isEmpty(left.value);
    return {
      operands: { left: left.missing ? null : left.value },
      result: operator === 'is_empty' ? empty : !empty,
    };
  }
  if (!(BINARY as readonly string[]).includes(operator)) {
    throw new Error(`Unknown operator ${operator}`);
  }
  if (node.right === undefined) {
    throw new Error(`The operator ${operator} needs a right operand`);
  }

  const right = resolveOperand(node.right, context);
  const missing = [left, right].flatMap((operand) =>
    operand.missing ? operand.error.missing : [],
  );
  if (missing.length > 0) throw new MissingValueError(missing);
  const a = (left as { value: unknown }).value;
  const b = (right as { value: unknown }).value;
  return { operands: { left: a, right: b }, result: compare(operator, a, b) };
}

function compare(operator: string, a: unknown, b: unknown): boolean {
  switch (operator) {
    case 'equals':
      return equals(a, b);
    case 'not_equals':
      return !equals(a, b);
    case 'contains':
      return toText(a).includes(toText(b));
    case 'not_contains':
      return !toText(a).includes(toText(b));
    case 'starts_with':
      return toText(a).startsWith(toText(b));
    case 'greater_than':
      return toNumber(a) > toNumber(b);
    case 'less_than':
      return toNumber(a) < toNumber(b);
    default:
      throw new Error(`Unknown operator ${operator}`);
  }
}

function resolveOperand(
  operand: string | number | boolean,
  context: TemplateContext,
): Operand {
  if (typeof operand !== 'string') return { missing: false, value: operand };

  const templates = findTemplates(operand);
  const lone = templates.length === 1 && templates[0].template === operand;
  if (lone && templates[0].reference) {
    const reference = templates[0].reference;
    const value = resolveReference(reference.text, context);
    return value === undefined
      ? {
          missing: true,
          error: new MissingValueError([
            { reference: reference.text, path: [] },
          ]),
        }
      : { missing: false, value };
  }

  try {
    return { missing: false, value: renderValue(operand, context) };
  } catch (error) {
    if (error instanceof MissingValueError) return { missing: true, error };
    throw error;
  }
}

function isEmpty(value: unknown): boolean {
  if (value === '' || value === null || value === undefined) return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}

/**
 * Strict equality, and the same content for objects and arrays: keys in any order (jsonb
 * doesn't keep it), items in the same order.
 */
function equals(a: unknown, b: unknown): boolean {
  return typeof a === 'object' && a !== null
    ? isDeepStrictEqual(a, b)
    : a === b;
}

function toText(value: unknown): string {
  return typeof value === 'object' && value !== null
    ? JSON.stringify(value)
    : String(value);
}

function toNumber(value: unknown): number {
  const number =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim() !== ''
        ? Number(value)
        : Number.NaN;
  if (!Number.isFinite(number)) {
    throw new Error(`${JSON.stringify(value)} is not a number`);
  }
  return number;
}
