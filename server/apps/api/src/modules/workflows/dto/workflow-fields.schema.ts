import { z } from 'zod';
import { lengthBetween } from '../../../common/schemas/string-length.js';

/**
 * Fields shared by the request bodies. `definition` only has to be an object here: what is
 * inside is checked by `createDefinitionValidator`, which answers `workflow_invalid` instead
 * of `validation_failed`.
 */
export const workflowNameSchema = z.string().trim().pipe(lengthBetween(1, 100));
export const workflowDefinitionSchema = z.record(z.string(), z.unknown());
