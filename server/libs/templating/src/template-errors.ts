/** Where a value sits in a node's `params`: `['embeds', 0, 'title']`. Empty for a lone string. */
export type ParamPath = (string | number)[];

/** A template whose value isn't there at run time. */
export type MissingValue = {
  /** The reference as written, without braces: `trigger.subject`. */
  reference: string;
  path: ParamPath;
};

/**
 * A template points to a value that is absent, `undefined` or `null` (docs/api.md,
 * section 8). Lists every missing value of the rendered params, in the order they appear.
 * The message never holds a resolved value: it is stored in `node_runs` and shown to the user.
 */
export class MissingValueError extends Error {
  override readonly name = 'MissingValueError';

  constructor(readonly missing: MissingValue[]) {
    super(
      `Missing ${missing.length === 1 ? 'value' : 'values'} for ${missing
        .map(({ reference, path }) => `{{ ${reference} }}${where(path)}`)
        .join(', ')}`,
    );
  }
}

/**
 * A string that isn't a valid template reached the renderer. Saved workflows are checked
 * first, so this is a bug or data that skipped the check, never a user's mistake at run time.
 */
export class InvalidTemplateError extends Error {
  override readonly name = 'InvalidTemplateError';

  constructor(
    /** The faulty `{{ … }}`, or the whole string when a brace is left unpaired. */
    readonly template: string,
    readonly path: ParamPath = [],
  ) {
    super(`Invalid template ${template}${where(path)}`);
  }
}

function where(path: ParamPath): string {
  return path.length > 0 ? ` in ${path.join('.')}` : '';
}
