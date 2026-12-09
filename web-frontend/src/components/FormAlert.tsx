import type { ReactNode } from 'react';

/** A message above a form. Errors are announced to screen readers right away. */
export function FormAlert({
  tone = 'error',
  children,
}: {
  tone?: 'error' | 'info' | 'success';
  children: ReactNode;
}) {
  const toneClass = {
    error: 'border-danger text-danger',
    info: 'border-primary text-text',
    success: 'border-success text-success',
  }[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`mb-4 rounded-md border-l-4 bg-subtle px-3 py-2 text-sm ${toneClass}`}
    >
      {children}
    </div>
  );
}
