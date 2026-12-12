import { createContext, useContext } from 'react';
import type { Catalog } from '../../services';
import type { Branch } from '../../workflows';

export interface EditorContextValue {
  catalog: Catalog;
  /** Number of problems per node id; empty until the user tries to save. */
  issueCounts: Map<string, number>;
  /** Nodes with nothing left to fill in, checked live as the user edits. */
  readyIds: Set<string>;
  /** Whether a new node can hang from `nodeId` (on `branch`, for a condition). */
  canAppend: (nodeId: string, branch?: Branch) => boolean;
  /** Adds a reaction after `nodeId` and selects it. */
  append: (nodeId: string, branch?: Branch) => void;
}

export const EditorContext = createContext<EditorContextValue | null>(null);

/** The builder state that canvas nodes need. Only valid inside the editor. */
export function useEditor(): EditorContextValue {
  const value = useContext(EditorContext);
  if (!value) throw new Error('useEditor outside of the workflow editor');
  return value;
}
