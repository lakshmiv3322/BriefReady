import { cloneElement, forwardRef, type InputHTMLAttributes, type ReactElement, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

interface FieldControlProps {
  id?: string;
  'aria-describedby'?: string;
}

export function Field({
  id,
  label,
  description,
  error,
  children,
}: {
  id: string;
  label: string;
  description?: string;
  error?: string;
  children: ReactElement<FieldControlProps>;
}) {
  const describedBy = [description ? `${id}-description` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ');
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-bold text-brand-ink">{label}</label>
      {cloneElement(children, {
        id,
        'aria-describedby': describedBy || undefined,
      })}
      {description && <p id={`${id}-description`} className="text-sm text-brand-muted">{description}</p>}
      {error && <p id={`${id}-error`} className="text-sm font-semibold text-missing-fg" role="alert">{error}</p>}
    </div>
  );
}

const fieldClass = 'min-h-11 w-full rounded-input border border-brand-line bg-white px-3 py-2 text-brand-ink placeholder:text-brand-muted focus-visible:ring-2 focus-visible:ring-brand-indigo';

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${fieldClass} ${props.className ?? ''}`} />;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(props, ref) {
  return <textarea {...props} ref={ref} className={`min-h-28 w-full rounded-input border border-brand-line bg-white px-3 py-2 text-brand-ink placeholder:text-brand-muted focus-visible:ring-2 focus-visible:ring-brand-indigo ${props.className ?? ''}`} />;
});

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${fieldClass} ${props.className ?? ''}`} />;
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <label className="inline-flex min-h-11 items-center gap-3 text-sm font-semibold text-brand-ink">
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="h-5 w-5 accent-brand-indigo"
      />
      {label}
    </label>
  );
}

export function Callout({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <aside className="rounded-card border border-brand-line bg-brand-bg p-4 text-brand-ink" role="note">
      {title && <h2 className="font-bold">{title}</h2>}
      <div className={title ? 'mt-1 text-sm leading-6 text-brand-muted' : 'text-sm leading-6'}>{children}</div>
    </aside>
  );
}
