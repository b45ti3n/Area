import { evaluateCondition } from './condition-evaluator.js';
import type { ConditionNode } from './workflow-definition.js';

const context = {
  trigger: {
    subject: 'urgent: invoice',
    count: 42,
    amount: '7.5',
    flag: true,
    empty: '',
    tags: [],
    meta: {},
    list: ['a', 'b'],
    nothing: null,
  },
};

function check(
  left: ConditionNode['left'],
  operator: string,
  right?: ConditionNode['right'],
): boolean {
  return evaluateCondition(
    { id: 'cond', type: 'condition', left, operator, right },
    context,
  ).result;
}

describe('evaluateCondition', () => {
  describe('equals and not_equals', () => {
    it('compares strictly, keeping the type of a lone template', () => {
      expect(check('{{ trigger.count }}', 'equals', 42)).toBe(true);
      expect(check('{{ trigger.count }}', 'equals', '42')).toBe(false);
      expect(check('{{ trigger.flag }}', 'equals', true)).toBe(true);
      expect(check('{{ trigger.subject }}', 'equals', 'urgent: invoice')).toBe(
        true,
      );
      expect(check('{{ trigger.subject }}', 'not_equals', 'other')).toBe(true);
    });

    it('renders a string with text around its template as text', () => {
      expect(check('n={{ trigger.count }}', 'equals', 'n=42')).toBe(true);
    });

    it('compares objects and arrays by value', () => {
      expect(check('{{ trigger.list }}', 'equals', '{{ trigger.list }}')).toBe(
        true,
      );
    });

    it('ignores the order of keys, as jsonb does, but not the order of items', () => {
      const values = {
        a: { from: 'ada', to: { name: 'bob', id: 1 } },
        b: { to: { id: 1, name: 'bob' }, from: 'ada' },
        other: { from: 'ada', to: { name: 'bob', id: 2 } },
        list: ['a', 'b'],
        reversed: ['b', 'a'],
      };
      const compare = (left: string, operator: string, right: string) =>
        evaluateCondition(
          { id: 'cond', type: 'condition', left, operator, right },
          { trigger: values },
        ).result;

      expect(compare('{{ trigger.a }}', 'equals', '{{ trigger.b }}')).toBe(
        true,
      );
      expect(compare('{{ trigger.a }}', 'not_equals', '{{ trigger.b }}')).toBe(
        false,
      );
      expect(compare('{{ trigger.a }}', 'equals', '{{ trigger.other }}')).toBe(
        false,
      );
      expect(
        compare('{{ trigger.list }}', 'equals', '{{ trigger.reversed }}'),
      ).toBe(false);
    });
  });

  describe('text operators', () => {
    it('contains, not_contains and starts_with compare text', () => {
      expect(check('{{ trigger.subject }}', 'contains', 'urgent')).toBe(true);
      expect(check('{{ trigger.subject }}', 'contains', 'URGENT')).toBe(false);
      expect(check('{{ trigger.subject }}', 'not_contains', 'spam')).toBe(true);
      expect(check('{{ trigger.subject }}', 'starts_with', 'urgent')).toBe(
        true,
      );
      expect(check('{{ trigger.subject }}', 'starts_with', 'invoice')).toBe(
        false,
      );
    });

    it('turns a number into text', () => {
      expect(check('{{ trigger.count }}', 'contains', '4')).toBe(true);
      expect(check('{{ trigger.count }}', 'starts_with', 4)).toBe(true);
    });
  });

  describe('greater_than and less_than', () => {
    it('compares numbers, numeric strings included', () => {
      expect(check('{{ trigger.count }}', 'greater_than', 10)).toBe(true);
      expect(check('{{ trigger.count }}', 'less_than', 10)).toBe(false);
      expect(check('{{ trigger.amount }}', 'greater_than', '7')).toBe(true);
      expect(check('{{ trigger.amount }}', 'less_than', 8)).toBe(true);
    });

    it('fails on something that is not a number', () => {
      expect(() => check('{{ trigger.subject }}', 'greater_than', 1)).toThrow(
        '"urgent: invoice" is not a number',
      );
      expect(() => check('{{ trigger.empty }}', 'less_than', 1)).toThrow(
        '"" is not a number',
      );
      expect(() => check('{{ trigger.flag }}', 'less_than', 1)).toThrow(
        'true is not a number',
      );
    });
  });

  describe('is_empty and is_not_empty', () => {
    it.each([
      ['{{ trigger.empty }}', true],
      ['{{ trigger.tags }}', true],
      ['{{ trigger.meta }}', true],
      ['{{ trigger.nothing }}', true],
      ['{{ trigger.absent }}', true],
      ['{{ ghost.key }}', true],
      ['before {{ trigger.absent }}', true],
      ['{{ trigger.subject }}', false],
      ['{{ trigger.list }}', false],
      ['{{ trigger.count }}', false],
      [0, false],
      [false, false],
    ] as const)('%s is_empty: %s', (left, empty) => {
      expect(check(left, 'is_empty')).toBe(empty);
      expect(check(left, 'is_not_empty')).toBe(!empty);
    });
  });

  describe('missing values', () => {
    it('fails every other operator, listing the missing values', () => {
      expect(() => check('{{ trigger.absent }}', 'equals', 'x')).toThrow(
        'Missing value for {{ trigger.absent }}',
      );
      expect(() =>
        check('{{ trigger.absent }}', 'contains', 'a {{ ghost.key }}'),
      ).toThrow('Missing values for {{ trigger.absent }}, {{ ghost.key }}');
      expect(() => check('{{ trigger.nothing }}', 'greater_than', 1)).toThrow(
        'Missing value for {{ trigger.nothing }}',
      );
    });

    it('never shows a value in the error', () => {
      expect(() =>
        check('{{ trigger.subject }} {{ trigger.absent }}', 'equals', 1),
      ).toThrow(/^Missing value for \{\{ trigger.absent \}\}$/);
    });
  });

  it('returns the operands it compared, for the run history', () => {
    expect(
      evaluateCondition(
        {
          id: 'cond',
          type: 'condition',
          left: '{{ trigger.count }}',
          operator: 'equals',
          right: 42,
        },
        context,
      ),
    ).toEqual({ operands: { left: 42, right: 42 }, result: true });
  });

  it('fails on an unknown operator or a missing right operand', () => {
    expect(() => check(1, 'between', 2)).toThrow('Unknown operator between');
    expect(() => check(1, 'equals')).toThrow(
      'The operator equals needs a right operand',
    );
  });
});
