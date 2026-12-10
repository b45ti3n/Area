/**
 * The template syntax (docs/api.md, section 8), shared by the check that runs when a
 * workflow is saved and the renderer that runs it. `{{ … }}` holds a node id and a key
 * path, nothing else: no expressions, no filters, no code.
 */

/** `{{ … }}`, the only syntax a template has. */
const TEMPLATE = /\{\{(.*?)\}\}/g;
/** What a template may hold: a node id and a key path, nothing else. */
const REFERENCE =
  /^([a-z][a-z0-9_]{0,31})\.([A-Za-z_][A-Za-z0-9_]*)((?:\.[A-Za-z0-9_]+)*)$/;

/** A parsed `node.key.path`: `trigger.attachments.0.name`. */
export type Reference = {
  /** The reference as written, without braces or spaces: `trigger.attachments.0.name`. */
  text: string;
  nodeId: string;
  /** The key the node publishes, then the path inside its value: `['attachments', '0', 'name']`. */
  path: [string, ...string[]];
};

/** One `{{ … }}` of a string. `reference` is `undefined` when its content isn't one. */
export type TemplateMatch = {
  /** The template as written, braces included: `{{ trigger.subject }}`. */
  template: string;
  reference: Reference | undefined;
};

/** Whether `text` holds a template, or what looks like the start of one. */
export function hasTemplate(text: string): boolean {
  return text.includes('{{');
}

/** The templates of `text`, in order. */
export function findTemplates(text: string): TemplateMatch[] {
  return [...text.matchAll(TEMPLATE)].map(([template, content]) => ({
    template,
    reference: parseReference(content),
  }));
}

/** Whether `text` has a `{{` or `}}` that doesn't belong to a template: `{{ unclosed`. */
export function hasStrayBraces(text: string): boolean {
  const leftover = text.replace(TEMPLATE, '');
  return leftover.includes('{{') || leftover.includes('}}');
}

/** Parses the content of a template, spaces around it allowed. */
export function parseReference(content: string): Reference | undefined {
  const text = content.trim();
  const match = REFERENCE.exec(text);
  if (!match) return undefined;
  const [, nodeId, key, rest] = match;
  return { text, nodeId, path: [key, ...rest.split('.').slice(1)] };
}

/** Replaces each template of `text` with `replace(match)`. */
export function replaceTemplates(
  text: string,
  replace: (match: TemplateMatch) => string,
): string {
  return text.replace(TEMPLATE, (template, content: string) =>
    replace({ template, reference: parseReference(content) }),
  );
}
