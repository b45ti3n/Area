import { UNSTABLE_ToastQueue as ToastQueue } from 'react-aria-components';

export type ToastTone = 'info' | 'success' | 'error';

export interface ToastContentData {
  title: string;
  description?: string;
  tone?: ToastTone;
}

export const toastQueue = new ToastQueue<ToastContentData>({
  maxVisibleToasts: 4,
});
