import { z } from 'zod';

/**
 * The shape of a workflow definition (docs/api.md, section 8). Ids are any string here:
 * their format, and everything else about the graph, is checked by the rules in
 * the API's `workflow-validator.ts`, which only run once the shape is right.
 */

/** Canvas position of the builder: stored and returned as is, ignored by the engine. */
const ui = z.unknown().optional();
const params = z.record(z.string(), z.unknown()).default({});
const operand = z.union([z.string(), z.number(), z.boolean()]);

const triggerNode = z.strictObject({
  id: z.string(),
  type: z.literal('trigger'),
  service: z.string(),
  action: z.string(),
  params,
  ui,
});

const reactionNode = z.strictObject({
  id: z.string(),
  type: z.literal('reaction'),
  service: z.string(),
  reaction: z.string(),
  params,
  ui,
});

const conditionNode = z.strictObject({
  id: z.string(),
  type: z.literal('condition'),
  left: operand,
  operator: z.string(),
  right: operand.optional(),
  ui,
});

export const NODE_TYPES = ['trigger', 'reaction', 'condition'] as const;

const node = z.discriminatedUnion('type', [
  triggerNode,
  reactionNode,
  conditionNode,
]);

const edge = z.strictObject({
  from: z.string(),
  to: z.string(),
  branch: z.enum(['then', 'else']).optional(),
});

export const definitionSchema = z.strictObject({
  nodes: z.array(node),
  edges: z.array(edge),
});

export type WorkflowDefinition = z.infer<typeof definitionSchema>;
export type WorkflowNode = WorkflowDefinition['nodes'][number];
export type TriggerNode = z.infer<typeof triggerNode>;
export type ReactionNode = z.infer<typeof reactionNode>;
export type ConditionNode = z.infer<typeof conditionNode>;
export type WorkflowEdge = WorkflowDefinition['edges'][number];
