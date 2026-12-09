import {
  Button as AriaButton,
  type ButtonProps as AriaButtonProps,
  composeRenderProps,
} from 'react-aria-components';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

export interface ButtonProps extends AriaButtonProps {
  variant?: ButtonVariant;
}

const base =
  'inline-flex cursor-default items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors outline-none ' +
  'data-[focus-visible]:outline-2 data-[focus-visible]:outline-offset-2 data-[focus-visible]:outline-focus ' +
  'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50';

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-primary-contrast data-[hovered]:bg-primary-hover data-[pressed]:bg-primary-hover',
  secondary:
    'border border-border bg-surface text-text data-[hovered]:bg-background data-[pressed]:bg-background',
  danger:
    'bg-danger text-white data-[hovered]:bg-danger-hover data-[pressed]:bg-danger-hover',
  ghost: 'text-text data-[hovered]:bg-background data-[pressed]:bg-background',
};

/** Accessible button: keyboard, focus ring and press states come from React Aria. */
export function Button({
  variant = 'primary',
  className,
  ...props
}: ButtonProps) {
  return (
    <AriaButton
      {...props}
      className={composeRenderProps(
        className,
        (custom) => `${base} ${variants[variant]} ${custom ?? ''}`,
      )}
    />
  );
}
