import type { ReactNode } from 'react';
import {
  Dialog,
  Heading,
  Modal as AriaModal,
  ModalOverlay,
  type ModalOverlayProps,
} from 'react-aria-components';

export interface ModalProps extends Omit<ModalOverlayProps, 'children'> {
  title: string;
  children: ReactNode | ((opts: { close: () => void }) => ReactNode);
}

/**
 * Accessible dialog: traps focus, closes on Escape, returns focus to the
 * trigger. Use it inside a <DialogTrigger> with a <Button>, or control it
 * with isOpen / onOpenChange.
 */
export function Modal({
  title,
  children,
  isDismissable = true,
  ...props
}: ModalProps) {
  return (
    <ModalOverlay
      {...props}
      isDismissable={isDismissable}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4"
    >
      <AriaModal className="w-full max-w-md rounded-lg bg-surface p-6 shadow-xl">
        <Dialog className="outline-none">
          {({ close }) => (
            <>
              <Heading slot="title" className="mb-4 text-lg font-semibold">
                {title}
              </Heading>
              {typeof children === 'function' ? children({ close }) : children}
            </>
          )}
        </Dialog>
      </AriaModal>
    </ModalOverlay>
  );
}

export { DialogTrigger } from 'react-aria-components';
