import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Button as AriaButton,
  Checkbox,
  CheckboxGroup,
  FieldError,
  Header,
  Input,
  Label,
  Menu,
  MenuItem,
  MenuSection,
  MenuTrigger,
  Popover,
  Text,
  TextArea,
  TextField as AriaTextField,
} from 'react-aria-components';
import type { ParamSchema } from '../../services';
import type { Reference } from '../../workflows/graph';
import {
  controlClass,
  descriptionClass,
  errorClass,
  labelClass,
} from '../ui/fieldStyles';
import { Select } from '../ui/Select';

/**
 * Inserts `text` into `value` where the caret of `input` is, or at the end.
 *
 * @returns The new value and where the caret goes.
 */
function insertAt(
  value: string,
  text: string,
  input: HTMLInputElement | HTMLTextAreaElement | null,
): { value: string; caret: number } {
  const start = input?.selectionStart ?? value.length;
  const end = input?.selectionEnd ?? value.length;
  return {
    value: value.slice(0, start) + text + value.slice(end),
    caret: start + text.length,
  };
}

/** Menu of the values earlier nodes publish, grouped by node. */
function InsertValueMenu({
  field,
  references,
  nodeLabel,
  onInsert,
}: {
  field: string;
  references: Reference[];
  nodeLabel: (nodeId: string) => string;
  onInsert: (template: string) => void;
}) {
  const { t } = useTranslation();
  const groups = [...new Set(references.map((r) => r.nodeId))];
  return (
    <MenuTrigger>
      <AriaButton
        aria-label={t('workflows.inspector.insertInto', { field })}
        className="rounded px-1.5 py-0.5 font-mono text-xs text-primary outline-none data-[focus-visible]:outline-2 data-[focus-visible]:outline-focus data-[hovered]:bg-subtle"
      >
        {'{ }'}
      </AriaButton>
      <Popover
        placement="bottom end"
        className="w-72 rounded-md border border-border bg-surface text-text shadow-lg"
      >
        {references.length === 0 ? (
          <p className="p-3 text-sm text-muted">
            {t('workflows.inspector.noValues')}
          </p>
        ) : (
          <Menu
            aria-label={t('workflows.inspector.insert')}
            onAction={(key) => onInsert(String(key))}
            className="max-h-72 overflow-auto p-1 outline-none"
          >
            {groups.map((nodeId) => (
              <MenuSection key={nodeId} className="mb-1">
                <Header className="px-3 pt-2 pb-1 text-xs font-semibold text-muted">
                  {nodeLabel(nodeId)}
                </Header>
                {references
                  .filter((r) => r.nodeId === nodeId)
                  .map((r) => (
                    <MenuItem
                      key={r.template}
                      id={r.template}
                      textValue={`${nodeId}.${r.key}`}
                      className="flex cursor-default flex-col rounded px-3 py-1.5 outline-none data-[focused]:bg-subtle"
                    >
                      <span className="font-mono text-xs">
                        {nodeId}.{r.key}
                      </span>
                      {r.description && (
                        <span className="text-xs text-muted">
                          {r.description}
                        </span>
                      )}
                    </MenuItem>
                  ))}
              </MenuSection>
            ))}
          </Menu>
        )}
      </Popover>
    </MenuTrigger>
  );
}

export interface TemplateFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  references: Reference[];
  nodeLabel: (nodeId: string) => string;
  description?: string;
  error?: string;
  multiline?: boolean;
  isRequired?: boolean;
}

/**
 * A text field that can hold `{{ node.key }}` references, with a menu to
 * insert them at the caret.
 */
export function TemplateField({
  label,
  value,
  onChange,
  references,
  nodeLabel,
  description,
  error,
  multiline = false,
  isRequired = false,
}: TemplateFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  const insert = (template: string) => {
    const element = multiline ? areaRef.current : inputRef.current;
    const next = insertAt(value, template, element);
    onChange(next.value);
    requestAnimationFrame(() => {
      element?.focus();
      element?.setSelectionRange(next.caret, next.caret);
    });
  };

  return (
    <AriaTextField
      value={value}
      onChange={onChange}
      isInvalid={!!error}
      isRequired={isRequired}
      validationBehavior="aria"
      className="flex flex-col gap-1"
    >
      <div className="flex items-center justify-between gap-2">
        <Label className={labelClass}>{label}</Label>
        <InsertValueMenu
          field={label}
          references={references}
          nodeLabel={nodeLabel}
          onInsert={insert}
        />
      </div>
      {multiline ? (
        <TextArea
          ref={areaRef}
          rows={4}
          className={`${controlClass} resize-y`}
        />
      ) : (
        <Input ref={inputRef} className={controlClass} />
      )}
      {description && (
        <Text slot="description" className={descriptionClass}>
          {description}
        </Text>
      )}
      <FieldError className={errorClass}>{error}</FieldError>
    </AriaTextField>
  );
}

/**
 * One input of a params form, picked from the parameter's JSON Schema: a
 * dropdown for an `enum`, checkboxes for an array of `enum`, yes / no for a
 * boolean, a number field for a number, and a text field that takes
 * references for anything else.
 */
export function ParamField({
  name,
  schema,
  value,
  onChange,
  isRequired,
  error,
  references,
  nodeLabel,
}: {
  name: string;
  schema: ParamSchema;
  value: unknown;
  onChange: (value: unknown) => void;
  isRequired: boolean;
  error?: string;
  references: Reference[];
  nodeLabel: (nodeId: string) => string;
}) {
  const { t } = useTranslation();
  const label = schema.title ?? name;

  if (schema.type === 'array' && schema.items?.enum) {
    return (
      <CheckboxGroup
        value={Array.isArray(value) ? (value as string[]) : []}
        onChange={onChange}
        isInvalid={!!error}
        isRequired={isRequired}
        validationBehavior="aria"
        className="flex flex-col gap-1"
      >
        <Label className={labelClass}>{label}</Label>
        <div className="flex flex-wrap gap-1.5">
          {schema.items.enum.map((option) => (
            <Checkbox
              key={option}
              value={option}
              className="cursor-default rounded-full border border-border px-2.5 py-1 text-xs outline-none data-[focus-visible]:outline-2 data-[focus-visible]:outline-focus data-[hovered]:bg-subtle data-[selected]:border-primary data-[selected]:bg-primary data-[selected]:text-primary-contrast"
            >
              {option}
            </Checkbox>
          ))}
        </div>
        {schema.description && (
          <Text slot="description" className={descriptionClass}>
            {schema.description}
          </Text>
        )}
        <FieldError className={errorClass}>{error}</FieldError>
      </CheckboxGroup>
    );
  }

  if (schema.enum || schema.type === 'boolean') {
    const options = schema.enum
      ? schema.enum.map((option) => ({ id: option, label: option }))
      : [
          { id: 'true', label: t('workflows.inspector.yes') },
          { id: 'false', label: t('workflows.inspector.no') },
        ];
    return (
      <Select
        label={label}
        options={options}
        selectedKey={value === undefined || value === '' ? null : String(value)}
        onSelectionChange={(key) =>
          onChange(schema.type === 'boolean' ? key === 'true' : key)
        }
        isRequired={isRequired}
        isInvalid={!!error}
        errorMessage={error}
        description={schema.description}
        validationBehavior="aria"
      />
    );
  }

  if (schema.type === 'integer' || schema.type === 'number') {
    return (
      <AriaTextField
        value={value === undefined || value === null ? '' : String(value)}
        onChange={(text) => {
          const number = Number(text);
          onChange(
            text.trim() === ''
              ? undefined
              : Number.isFinite(number)
                ? number
                : text,
          );
        }}
        inputMode={schema.type === 'integer' ? 'numeric' : 'decimal'}
        isInvalid={!!error}
        isRequired={isRequired}
        validationBehavior="aria"
        className="flex flex-col gap-1"
      >
        <Label className={labelClass}>{label}</Label>
        <Input
          type="number"
          min={schema.minimum}
          max={schema.maximum}
          step={schema.type === 'integer' ? 1 : 'any'}
          className={controlClass}
        />
        {schema.description && (
          <Text slot="description" className={descriptionClass}>
            {schema.description}
          </Text>
        )}
        <FieldError className={errorClass}>{error}</FieldError>
      </AriaTextField>
    );
  }

  return (
    <TemplateField
      label={label}
      value={typeof value === 'string' ? value : ''}
      onChange={onChange}
      references={references}
      nodeLabel={nodeLabel}
      description={schema.description}
      error={error}
      multiline={schema['x-multiline']}
      isRequired={isRequired}
    />
  );
}
