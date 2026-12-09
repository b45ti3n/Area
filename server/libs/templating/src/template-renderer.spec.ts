import { InvalidTemplateError, MissingValueError } from './template-errors.js';
import {
  renderParams,
  renderValue,
  resolveReference,
  type TemplateContext,
} from './template-renderer.js';

/** The run of docs/api.md, section 8: a mail saved to a drive, then announced. */
const context: TemplateContext = {
  trigger: {
    subject: 'urgent: invoice',
    from: 'boss@example.com',
    body: '',
    size: 42,
    flagged: true,
    cc: null,
    labels: ['work', 'finance'],
    attachments: [{ name: 'invoice.pdf' }],
    headers: { 'message-id': '<a@b>', priority: 'high' },
  },
  node_1: { fileUrl: 'https://drive.example.com/f/1' },
  cond: { result: false },
};

/** What a failed render threw, for the assertions on its fields. */
function thrown(render: () => unknown): unknown {
  try {
    render();
  } catch (error) {
    return error;
  }
  throw new Error('Expected the render to throw');
}

describe('renderValue', () => {
  it('replaces a template with the value it points to', () => {
    expect(renderValue('{{ trigger.subject }}', context)).toBe(
      'urgent: invoice',
    );
  });

  it('replaces every template of a string, around any text', () => {
    expect(
      renderValue(
        'From {{ trigger.from }}: {{ trigger.subject }}, saved at {{ node_1.fileUrl }}.',
        context,
      ),
    ).toBe(
      'From boss@example.com: urgent: invoice, saved at https://drive.example.com/f/1.',
    );
  });

  it('accepts a template with or without spaces inside the braces', () => {
    expect(
      renderValue('{{trigger.subject}}|{{   trigger.from }}', context),
    ).toBe('urgent: invoice|boss@example.com');
  });

  it('returns a string without templates as it is', () => {
    expect(renderValue('Nothing to replace { here }', context)).toBe(
      'Nothing to replace { here }',
    );
  });

  it('follows a key path into objects and arrays', () => {
    expect(
      renderValue(
        '{{ trigger.attachments.0.name }} {{ trigger.labels.1 }} {{ trigger.headers.priority }}',
        context,
      ),
    ).toBe('invoice.pdf finance high');
  });

  it('renders every value as text, even when the template is the whole string', () => {
    expect(renderValue('{{ trigger.size }}', context)).toBe('42');
    expect(renderValue('{{ trigger.flagged }}', context)).toBe('true');
    expect(renderValue('{{ cond.result }}', context)).toBe('false');
    expect(renderValue('{{ trigger.labels }}', context)).toBe(
      '["work","finance"]',
    );
    expect(renderValue('{{ trigger.attachments.0 }}', context)).toBe(
      '{"name":"invoice.pdf"}',
    );
  });

  it('renders an empty string as a value, not as a missing one', () => {
    expect(renderValue('[{{ trigger.body }}]', context)).toBe('[]');
  });

  describe('when a value is missing', () => {
    it.each([
      ['an absent key', 'trigger.date'],
      ['a null value', 'trigger.cc'],
      ['an absent node', 'node_9.messageId'],
      ['a path through a missing value', 'trigger.cc.name'],
      ['a path through a string', 'trigger.subject.length'],
      ['an index past the end', 'trigger.attachments.3.name'],
    ])('fails on %s', (_case, reference) => {
      const error = thrown(() =>
        renderValue(`Re: {{ ${reference} }}`, context),
      );

      expect(error).toBeInstanceOf(MissingValueError);
      expect(error).toMatchObject({
        message: `Missing value for {{ ${reference} }}`,
        missing: [{ reference, path: [] }],
      });
    });

    it('fails on an undefined value', () => {
      expect(() =>
        renderValue('{{ trigger.subject }}', {
          trigger: { subject: undefined },
        }),
      ).toThrow(MissingValueError);
    });

    it('never reaches the prototype of a value', () => {
      const error = thrown(() =>
        renderValue(
          '{{ trigger.constructor }} {{ trigger.__proto__ }} {{ trigger.toString }} {{ trigger.labels.map }}',
          context,
        ),
      );

      expect(error).toBeInstanceOf(MissingValueError);
      expect((error as MissingValueError).missing).toEqual([
        { reference: 'trigger.constructor', path: [] },
        { reference: 'trigger.__proto__', path: [] },
        { reference: 'trigger.toString', path: [] },
        { reference: 'trigger.labels.map', path: [] },
      ]);
    });

    it('lists every missing value of the string, in order', () => {
      const error = thrown(() =>
        renderValue(
          '{{ trigger.date }} {{ trigger.subject }} {{ trigger.cc }}',
          context,
        ),
      );

      expect(error).toMatchObject({
        message: 'Missing values for {{ trigger.date }}, {{ trigger.cc }}',
        missing: [
          { reference: 'trigger.date', path: [] },
          { reference: 'trigger.cc', path: [] },
        ],
      });
    });
  });

  describe('when a template is invalid', () => {
    it.each([
      [
        'a filter',
        '{{ trigger.subject | upper }}',
        '{{ trigger.subject | upper }}',
      ],
      ['no key', 'Hi {{ trigger }}', '{{ trigger }}'],
      ['nothing', 'Hi {{}}', '{{}}'],
      [
        'an unclosed template',
        'Hi {{ trigger.subject',
        'Hi {{ trigger.subject',
      ],
      [
        'a stray closing brace',
        'Hi }} {{ trigger.subject }}',
        'Hi }} {{ trigger.subject }}',
      ],
    ])('fails on %s', (_case, text, template) => {
      const error = thrown(() => renderValue(text, context));

      expect(error).toBeInstanceOf(InvalidTemplateError);
      expect(error).toMatchObject({
        message: `Invalid template ${template}`,
        template,
        path: [],
      });
    });

    it('fails on the syntax before looking for missing values', () => {
      expect(() =>
        renderValue(
          '{{ trigger.date }} {{ trigger.subject | upper }}',
          context,
        ),
      ).toThrow(InvalidTemplateError);
    });
  });
});

describe('renderParams', () => {
  it('renders the templates of every string, at any depth', () => {
    expect(
      renderParams(
        {
          name: '{{ trigger.subject }}.txt',
          content: '{{ trigger.body }}',
          embeds: [
            {
              title: 'Saved: {{ trigger.subject }}',
              url: '{{ node_1.fileUrl }}',
            },
          ],
        },
        context,
      ),
    ).toEqual({
      name: 'urgent: invoice.txt',
      content: '',
      embeds: [
        {
          title: 'Saved: urgent: invoice',
          url: 'https://drive.example.com/f/1',
        },
      ],
    });
  });

  it('keeps keys and values that are not strings as they are', () => {
    expect(
      renderParams(
        {
          '{{ trigger.subject }}': 'key',
          count: 3,
          silent: false,
          thread: null,
          tags: [1, '{{ trigger.size }}'],
        },
        context,
      ),
    ).toEqual({
      '{{ trigger.subject }}': 'key',
      count: 3,
      silent: false,
      thread: null,
      tags: [1, '42'],
    });
  });

  it('leaves the params it renders unchanged', () => {
    const params = { embeds: [{ title: '{{ trigger.subject }}' }] };

    renderParams(params, context);

    expect(params).toEqual({ embeds: [{ title: '{{ trigger.subject }}' }] });
  });

  it('lists every missing value of the params, with where it is, in order', () => {
    const error = thrown(() =>
      renderParams(
        {
          channel: '1181',
          content: 'Re: {{ trigger.date }}',
          embeds: [
            { title: '{{ trigger.subject }}' },
            { title: '{{ node_9.id }}' },
          ],
          footer: '{{ trigger.cc }}',
        },
        context,
      ),
    );

    expect(error).toBeInstanceOf(MissingValueError);
    expect(error).toMatchObject({
      message:
        'Missing values for {{ trigger.date }} in content, {{ node_9.id }} in embeds.1.title, {{ trigger.cc }} in footer',
      missing: [
        { reference: 'trigger.date', path: ['content'] },
        { reference: 'node_9.id', path: ['embeds', 1, 'title'] },
        { reference: 'trigger.cc', path: ['footer'] },
      ],
    });
  });

  it('never puts a resolved value in the error', () => {
    const error = thrown(() =>
      renderParams(
        { content: '{{ trigger.subject }} {{ trigger.date }}' },
        context,
      ),
    );

    expect((error as Error).message).not.toContain('urgent');
  });

  it('fails on the first invalid template, with where it is', () => {
    const error = thrown(() =>
      renderParams(
        {
          content: '{{ trigger.date }}',
          embeds: [{ title: '{{ trigger.subject | upper }}' }],
        },
        context,
      ),
    );

    expect(error).toBeInstanceOf(InvalidTemplateError);
    expect(error).toMatchObject({
      message:
        'Invalid template {{ trigger.subject | upper }} in embeds.0.title',
      template: '{{ trigger.subject | upper }}',
      path: ['embeds', 0, 'title'],
    });
  });
});

describe('resolveReference', () => {
  it('returns the value a reference points to, keeping its type', () => {
    expect(resolveReference('trigger.size', context)).toBe(42);
    expect(resolveReference('trigger.body', context)).toBe('');
    expect(resolveReference('trigger.labels', context)).toEqual([
      'work',
      'finance',
    ]);
  });

  it('returns undefined for a missing value instead of failing', () => {
    expect(resolveReference('trigger.date', context)).toBeUndefined();
    expect(resolveReference('trigger.cc', context)).toBeUndefined();
    expect(resolveReference('node_9.id', context)).toBeUndefined();
    expect(resolveReference('trigger.constructor', context)).toBeUndefined();
  });

  it('fails on something that is not a reference', () => {
    expect(() => resolveReference('trigger', context)).toThrow(
      new InvalidTemplateError('{{ trigger }}'),
    );
  });
});
