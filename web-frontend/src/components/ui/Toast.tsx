import { useTranslation } from 'react-i18next';
import {
  Button,
  Text,
  UNSTABLE_Toast as AriaToast,
  UNSTABLE_ToastContent as ToastContent,
  UNSTABLE_ToastRegion as AriaToastRegion,
} from 'react-aria-components';
import { toastQueue, type ToastTone } from './toastQueue';

const toneClass: Record<ToastTone, string> = {
  info: 'border-l-primary',
  success: 'border-l-success',
  error: 'border-l-danger',
};

/** Renders the queued toasts. Mount it once, in the root route. */
export function ToastRegion() {
  const { t } = useTranslation();
  return (
    <AriaToastRegion
      queue={toastQueue}
      aria-label={t('common.notifications')}
      className="fixed right-4 bottom-4 z-50 flex flex-col-reverse gap-2 outline-none"
    >
      {({ toast }) => (
        <AriaToast
          toast={toast}
          className={`flex w-80 items-start gap-3 rounded-md border border-l-4 border-border bg-surface p-3 shadow-lg outline-none data-[focus-visible]:outline-2 data-[focus-visible]:outline-focus ${toneClass[toast.content.tone ?? 'info']}`}
        >
          <ToastContent className="flex flex-1 flex-col gap-0.5">
            <Text slot="title" className="text-sm font-semibold">
              {toast.content.title}
            </Text>
            {toast.content.description && (
              <Text slot="description" className="text-sm text-muted">
                {toast.content.description}
              </Text>
            )}
          </ToastContent>
          <Button
            slot="close"
            aria-label={t('common.dismiss')}
            className="rounded px-1 text-muted outline-none data-[focus-visible]:outline-2 data-[focus-visible]:outline-focus data-[hovered]:text-text"
          >
            <span aria-hidden="true">✕</span>
          </Button>
        </AriaToast>
      )}
    </AriaToastRegion>
  );
}
