import type { ReactNode } from 'react';
import {
  Switch as AriaSwitch,
  type SwitchProps as AriaSwitchProps,
} from 'react-aria-components';

export interface SwitchProps extends Omit<AriaSwitchProps, 'children'> {
  /** Visible label, after the track. Without it, pass `aria-label`. */
  children?: ReactNode;
}

/**
 * An on / off switch: green and to the right when on, so the state shows by
 * position as well as colour.
 */
export function Switch({ children, className, ...props }: SwitchProps) {
  return (
    <AriaSwitch
      {...props}
      className={`group flex min-h-9 cursor-default items-center gap-2 text-sm outline-none data-[disabled]:opacity-50 ${className ?? ''}`}
    >
      <span
        className={`flex h-6 w-11 shrink-0 items-center rounded-full border border-border/60 bg-subtle p-0.5 transition-colors group-data-[focus-visible]:outline-2 group-data-[focus-visible]:outline-offset-2 group-data-[focus-visible]:outline-focus group-data-[selected]:border-success group-data-[selected]:bg-success`}
      >
        <span
          className={`size-4.5 rounded-full bg-surface shadow-sm shadow-scrim/30 transition-transform group-data-[selected]:translate-x-5 dark:bg-text`}
        />
      </span>
      {children}
    </AriaSwitch>
  );
}
