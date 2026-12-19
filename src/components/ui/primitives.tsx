import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-brand-indigo text-white hover:bg-brand-ink',
  secondary: 'border border-brand-line bg-white text-brand-ink hover:bg-brand-bg',
  ghost: 'text-brand-indigo hover:bg-brand-indigo-soft',
  danger: 'bg-missing-fg text-white hover:bg-red-900',
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3 text-sm',
  md: 'min-h-11 px-4 text-sm',
  lg: 'min-h-12 px-5 text-base',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={props.type ?? 'button'}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-input font-bold transition-colors duration-fast focus-visible:ring-2 focus-visible:ring-brand-indigo focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${buttonVariants[variant]} ${buttonSizes[size]} ${className}`}
    >
      {loading && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />}
      {!loading && icon && <span aria-hidden="true" className="flex items-center">{icon}</span>}
      {children}
    </button>
  );
}

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label: string;
  icon: ReactNode;
}

export function IconButton({ label, icon, className = '', ...props }: IconButtonProps) {
  return (
    <button
      {...props}
      type={props.type ?? 'button'}
      aria-label={label}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-input text-brand-ink hover:bg-brand-bg focus-visible:ring-2 focus-visible:ring-brand-indigo disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      <span aria-hidden="true" className="flex items-center">{icon}</span>
    </button>
  );
}

export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={`rounded-card border border-brand-line bg-white p-5 ${className}`} />;
}

export type Status = 'confirmed' | 'unclear' | 'missing';

const statusClass: Record<Status, string> = {
  confirmed: 'border-confirmed-mark bg-confirmed-bg text-confirmed-fg',
  unclear: 'border-unclear-mark bg-unclear-bg text-unclear-fg',
  missing: 'border-missing-mark bg-missing-bg text-missing-fg',
};

export function StatusChip({ status, children }: { status: Status; children?: ReactNode }) {
  const label = children ?? status.charAt(0).toUpperCase() + status.slice(1);
  return <span className={`inline-flex items-center rounded-input border px-2.5 py-1 text-xs font-bold ${statusClass[status]}`}>{label}</span>;
}

export function Badge({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center rounded-input bg-brand-indigo-soft px-2.5 py-1 text-xs font-bold text-brand-indigo ${className}`}>{children}</span>;
}

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-card border border-dashed border-brand-line bg-white px-6 py-10 text-center">
      <h2 className="font-display text-xl font-semibold text-brand-ink">{title}</h2>
      <div className="mx-auto mt-2 max-w-reading text-sm text-brand-muted">{children}</div>
      {action && <div className="mt-5">{action}</div>}
    </section>
  );
}

export function Skeleton({ label = 'Loading content' }: { label?: string }) {
  return <div className="h-4 w-16 animate-pulse rounded-input bg-brand-line" role="status" aria-label={label} />;
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded-input border border-brand-line bg-white px-1.5 py-0.5 font-mono text-xs text-brand-ink">{children}</kbd>;
}
