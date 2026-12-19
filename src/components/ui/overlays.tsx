import { useEffect, useRef, useId, type ReactNode } from 'react';

interface DialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

export function Dialog({ open, title, onClose, children, className = '' }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const closeDialog = () => {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    };
    if (open) {
      returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      dialog.querySelector<HTMLElement>('[autofocus]')?.focus();
    } else if (dialog.open) {
      closeDialog();
    }
    return () => {
      if (dialog.open) closeDialog();
      if (open) returnFocusRef.current?.focus();
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={`max-h-[min(90vh,48rem)] w-[calc(100%-2rem)] max-w-xl rounded-card border border-brand-line bg-white p-0 text-brand-ink shadow-raised backdrop:bg-brand-ink/40 ${className}`}
    >
      <div className="flex items-start justify-between gap-4 border-b border-brand-line p-5">
        <h2 id={titleId} className="font-display text-2xl font-semibold">{title}</h2>
        <button type="button" onClick={onClose} className="min-h-11 rounded-input px-3 font-bold text-brand-indigo">Close</button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

export function Drawer(props: DialogProps) {
  return (
    <Dialog
      {...props}
      className="fixed inset-y-0 right-0 m-0 ml-auto h-full !max-h-none w-full !max-w-none rounded-none border-y-0 border-r-0 lg:!max-w-[360px] lg:rounded-l-card"
    />
  );
}

export function Toast({
  message,
  onDismiss,
  assertive = false,
}: {
  message: string;
  onDismiss?: () => void;
  assertive?: boolean;
}) {
  if (!message) return null;
  return (
    <div role={assertive ? 'alert' : 'status'} aria-live={assertive ? 'assertive' : 'polite'} className="flex items-center justify-between gap-4 rounded-card border border-brand-line bg-white p-4 text-sm text-brand-ink shadow-soft">
      <p>{message}</p>
      {onDismiss && <button type="button" onClick={onDismiss} className="min-h-11 rounded-input px-3 font-bold text-brand-indigo">Dismiss</button>}
    </div>
  );
}
