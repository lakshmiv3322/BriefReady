import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { tabKey } from './tabKey.js';
export interface TabItem {
  id: string;
  label: string;
  disabled?: boolean;
}

export function Tabs({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: TabItem[];
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const enabled = tabs.map((tab, tabIndex) => ({ tab, tabIndex })).filter(({ tab }) => !tab.disabled);
    if (enabled.length === 0) return;
    const current = enabled.findIndex(({ tabIndex }) => tabIndex === index);
    const next = event.key === 'Home'
      ? enabled[0]
      : event.key === 'End'
        ? enabled[enabled.length - 1]
        : enabled[(current + (event.key === 'ArrowRight' ? 1 : -1) + enabled.length) % enabled.length];
    if (!next) return;
    onChange(next.tab.id);
    refs.current[next.tabIndex]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-1 border-b border-brand-line">
      {tabs.map((tab, index) => (
        <button
          ref={(element) => { refs.current[index] = element; }}
          key={tab.id}
          id={`tab-${tabKey(tab.id)}`}
          type="button"
          role="tab"
          aria-selected={value === tab.id}
          tabIndex={value === tab.id ? 0 : -1}
          disabled={tab.disabled}
          onClick={() => onChange(tab.id)}
          onKeyDown={(event) => onKeyDown(event, index)}
          className={`min-h-11 rounded-input px-3 text-sm font-bold ${value === tab.id ? 'bg-brand-indigo text-white' : 'text-brand-muted'}`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function Stepper({ steps, currentStep }: { steps: string[]; currentStep: number }) {
  return (
    <ol aria-label="Progress" className="flex flex-wrap gap-3">
      {steps.map((step, index) => (
        <li key={`${step}-${index}`} aria-current={index === currentStep ? 'step' : undefined} className="flex items-center gap-2 text-sm">
          <span className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold ${index <= currentStep ? 'border-brand-indigo bg-brand-indigo text-white' : 'border-brand-line text-brand-muted'}`} aria-hidden="true">
            {index + 1}
          </span>
          <span className={index === currentStep ? 'font-bold text-brand-ink' : 'text-brand-muted'}>{step}</span>
        </li>
      ))}
    </ol>
  );
}

export interface MenuItem {
  label: string;
  onSelect: () => void;
  disabled?: boolean;
}

export function Menu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus();
  }, [open]);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const enabledItems = [...(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [])];
    if (enabledItems.length === 0) return;
    const current = enabledItems.findIndex((item) => item === document.activeElement);
    const direction = event.key === 'ArrowDown' ? 1 : -1;
    enabledItems[(current + direction + enabledItems.length) % enabledItems.length]?.focus();
  };
  return (
    <div className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className="min-h-11 rounded-input border border-brand-line bg-white px-3 font-bold text-brand-ink"
      >
        {label}
      </button>
      {open && (
        <div ref={menuRef} role="menu" tabIndex={-1} onKeyDown={onKeyDown} className="absolute right-0 z-20 mt-2 min-w-48 rounded-card border border-brand-line bg-white p-1 shadow-raised">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                item.onSelect();
                setOpen(false);
                triggerRef.current?.focus();
              }}
              className="block min-h-11 w-full rounded-input px-3 text-left text-sm text-brand-ink hover:bg-brand-bg disabled:opacity-50"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Disclosure({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <details className="rounded-card border border-brand-line bg-white p-4">
      <summary className="min-h-11 cursor-pointer py-2 font-bold text-brand-ink">{summary}</summary>
      <div className="mt-2 text-sm leading-6 text-brand-muted">{children}</div>
    </details>
  );
}
