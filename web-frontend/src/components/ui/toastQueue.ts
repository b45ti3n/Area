// Toasts are still marked UNSTABLE in react-aria-components; keep those
// imports in this file and Toast.tsx so a rename only touches them.
import { UNSTABLE_ToastQueue as ToastQueue } from 'react-aria-components';

export type ToastTone = 'info' | 'success' | 'error';

export interface ToastContentData {
  title: string;
  description?: string;
  tone?: ToastTone;
}

/**
 * The app's single toast queue. It lives outside React so non-component code
 * (like the API error middleware) can show a toast:
 * `toastQueue.add({ title: '…', tone: 'error' }, { timeout: 5000 })`.
 */
export const toastQueue = new ToastQueue<ToastContentData>({
  maxVisibleToasts: 4,
});
