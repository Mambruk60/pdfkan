import {
  forwardRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import { Loader2 } from "lucide-react";
import { cx } from "../lib/utils";

/* ---------- Button ---------- */
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  loading?: boolean;
};

const buttonVariants: Record<string, string> = {
  primary: "bg-accent text-on-accent hover:brightness-95",
  secondary: "border border-border bg-surface text-text hover:bg-surface-2",
  ghost: "text-muted hover:bg-surface hover:text-text",
  danger: "border border-danger/40 text-danger hover:bg-danger/10",
};

export function Button({ variant = "primary", loading, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      className={cx(
        "inline-flex h-11 items-center justify-center gap-2 rounded-md px-5 text-[13px] font-semibold tracking-wide transition-all duration-fast",
        "disabled:pointer-events-none disabled:opacity-45",
        buttonVariants[variant],
        className
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
}

/* ---------- IconButton ---------- */
type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean };

export function IconButton({ label, active, className, children, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cx(
        "grid h-9 w-9 place-items-center rounded-pill text-muted transition-colors duration-fast",
        "hover:bg-surface-2 hover:text-text",
        active && "bg-surface-2 text-text",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ---------- Pill ---------- */
export function Pill({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        "h-8 rounded-pill border px-3 text-[11px] font-semibold naikpercase tracking-wider transition-colors duration-fast",
        active
          ? "border-text bg-text text-bg"
          : "border-border bg-surface text-muted hover:text-text"
      )}
    >
      {children}
    </button>
  );
}

/* ---------- Segmented control ---------- */
export type SegmentOption<T extends string> = { value: T; label: string; sub?: string };

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cx("flex flex-wrap gap-2", className)}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={cx(
              "min-h-12 flex-1 basis-32 rounded-md border px-3 py-2 text-[11px] font-bold naikpercase tracking-wide transition-colors duration-fast",
              selected
                ? "border-accent-strong bg-accent-subtle text-accent-strong"
                : "border-border bg-surface text-muted hover:text-text"
            )}
          >
            {o.label}
            {o.sub ? (
              <span className="mt-0.5 block text-[10px] font-normal normal-case tracking-normal opacity-70">
                {o.sub}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Field + Input + Select ---------- */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label?: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="mb-4">
      {label ? (
        <label htmlFor={htmlFor} className="mb-2 block text-[11px] font-semibold naikpercase tracking-wider text-muted">
          {label}
        </label>
      ) : null}
      {children}
      {hint ? <p className="mt-1.5 text-xs text-muted">{hint}</p> : null}
      {error ? (
        <p className="mt-1.5 text-xs text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...rest }, ref) {
    return (
      <input
        ref={ref}
        className={cx(
          "h-11 w-full rounded-md border border-input bg-bg px-3.5 text-sm text-text placeholder:text-muted",
          "focus:border-transparent focus:outline-2 focus:outline-focus",
          className
        )}
        {...rest}
      />
    );
  }
);

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cx(
        "h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-text",
        "focus:outline-2 focus:outline-focus",
        className
      )}
      {...rest}
    >
      {children}
    </select>
  );
}

/* ---------- Switch ---------- */
export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx(
        "relative h-6 w-11 flex-none rounded-pill transition-colors duration-base",
        checked ? "bg-accent-strong" : "bg-border"
      )}
    >
      <span
        className={cx(
          "absolute top-0.5 h-5 w-5 rounded-full bg-bg transition-all duration-base",
          checked ? "left-[22px]" : "left-0.5"
        )}
      />
    </button>
  );
}

/* ---------- Skeleton ---------- */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx("skeleton", className)} />;
}

/* ---------- Empty state ---------- */
export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-surface px-6 py-12 text-center">
      {icon ? <div className="text-accent-strong">{icon}</div> : null}
      <h2 className="text-lg font-semibold">{title}</h2>
      {body ? <p className="max-w-sm text-sm text-muted">{body}</p> : null}
      {action}
    </div>
  );
}
