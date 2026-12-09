import {
  Button,
  FieldError,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Select as AriaSelect,
  SelectValue,
  Text,
  type Key,
  type SelectProps as AriaSelectProps,
} from 'react-aria-components';
import {
  controlClass,
  descriptionClass,
  errorClass,
  labelClass,
} from './fieldStyles';

export interface SelectOption {
  id: Key;
  label: string;
}

export interface SelectProps extends Omit<
  AriaSelectProps<SelectOption>,
  'children'
> {
  label: string;
  options: SelectOption[];
  description?: string;
  errorMessage?: string;
  /** Hide the label visually but keep it for screen readers. */
  hideLabel?: boolean;
}

/** Accessible dropdown: arrow keys, type-ahead and screen-reader support built in. */
export function Select({
  label,
  options,
  description,
  errorMessage,
  hideLabel = false,
  className,
  ...props
}: SelectProps) {
  return (
    <AriaSelect {...props} className={`flex flex-col gap-1 ${className ?? ''}`}>
      <Label className={hideLabel ? 'sr-only' : labelClass}>{label}</Label>
      <Button
        className={`${controlClass} flex items-center justify-between gap-2 text-left`}
      >
        <SelectValue />
        <span aria-hidden="true">▾</span>
      </Button>
      {description && (
        <Text slot="description" className={descriptionClass}>
          {description}
        </Text>
      )}
      <FieldError className={errorClass}>{errorMessage}</FieldError>
      <Popover className="min-w-(--trigger-width) rounded-md border border-border bg-surface shadow-lg">
        <ListBox
          items={options}
          className="max-h-60 overflow-auto p-1 outline-none"
        >
          {(option) => (
            <ListBoxItem
              id={option.id}
              textValue={option.label}
              className="cursor-default rounded px-3 py-2 text-sm outline-none data-[focused]:bg-background data-[selected]:font-semibold"
            >
              {option.label}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </AriaSelect>
  );
}
