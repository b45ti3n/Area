import { FlowNodeView } from './FlowNodeView';

/** The canvas draws every kind of workflow node with the same tile. */
export const nodeTypes = {
  trigger: FlowNodeView,
  reaction: FlowNodeView,
  condition: FlowNodeView,
};
