/**
 * EagleForge UI primitives — the only approved vocabulary for chrome.
 * Every component is token-driven (styles.css `:root` / `[data-theme]`)
 * and sits on the cascade contract: @layer components < utilities.
 * See DESIGN.md for the rules; docs/UI-CONTRACT.md for frozen hooks.
 */
import { useRef, useState } from 'react';
import type {
  ButtonHTMLAttributes,
  CSSProperties,
  HTMLAttributes,
  InputHTMLAttributes,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
  TableHTMLAttributes,
} from 'react';

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/* ── SplitHandle — the edge between two panes ───────────────────────── */

export type SplitHandleProps = Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel' | 'onKeyDown'> & {
  /** `vertical` separates left|right panes (drag horizontally); `horizontal` separates top|bottom. */
  orientation: 'vertical' | 'horizontal';
  /** Current pane size in px — the aria value and the keyboard base. */
  value: number;
  min: number;
  max: number;
  /** Keyboard step in px. */
  step?: number;
  /** Dragging toward the positive axis SHRINKS the pane (one anchored right or at the bottom). */
  invert?: boolean;
  /** Live size read at drag start — for a pane that is auto-sized until first dragged. */
  readValue?: () => number;
  /** Fires on every pointer move and key press (already clamped). */
  onChange: (next: number) => void;
  /** Fires once at the end of a drag or a key press — persist here. */
  onCommit?: (final: number) => void;
  label: string;
};

/**
 * SplitHandle — drag a pane edge (PR-RESIZE). The owner positions it
 * absolutely on the edge (`inset-y-0 -left-1`, `inset-x-0 -top-1`) and
 * stores the size, so the layout stays where the user left it. A hairline
 * at rest, copper while hovered or dragging — the only weight a splitter
 * needs. Pointer capture keeps the drag alive outside the handle; the
 * keyboard (arrows, Home/End) moves the same value.
 */
export function SplitHandle({ orientation, value, min, max, step = 16, invert = false, readValue, onChange, onCommit, label, className, ...rest }: SplitHandleProps) {
  const drag = useRef<{ x: number; y: number; from: number } | null>(null);
  const last = useRef<number | null>(null);
  const [active, setActive] = useState(false);
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)));
  const sign = invert ? -1 : 1;
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* capture is best-effort */ }
    drag.current = { x: e.clientX, y: e.clientY, from: readValue ? readValue() : value };
    last.current = null;
    setActive(true);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const delta = orientation === 'vertical' ? e.clientX - drag.current.x : e.clientY - drag.current.y;
    const next = clamp(drag.current.from + delta * sign);
    last.current = next;
    onChange(next);
  };
  const end = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current = null;
    setActive(false);
    try { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* already released */ }
    if (last.current !== null) onCommit?.(last.current);
  };
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = clamp(value + step);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = clamp(value - step);
    else if (e.key === 'Home') next = min;
    else if (e.key === 'End') next = max;
    if (next === null) return;
    e.preventDefault();
    onChange(next);
    onCommit?.(next);
  };
  return (
    <div
      {...rest}
      role="separator"
      aria-orientation={orientation}
      aria-label={label}
      aria-valuenow={Math.round(value)}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      data-dragging={active ? 'true' : 'false'}
      className={cx(
        'group absolute z-20 touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]',
        orientation === 'vertical' ? 'w-2 cursor-col-resize' : 'h-2 cursor-row-resize',
        className,
      )}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={onKeyDown}
    >
      <span
        aria-hidden="true"
        className={cx(
          'absolute transition-colors duration-150',
          orientation === 'vertical' ? 'inset-y-0 left-1/2 w-px -translate-x-1/2' : 'inset-x-0 top-1/2 h-px -translate-y-1/2',
          active ? 'bg-[var(--accent)]' : 'bg-[var(--hairline)] group-hover:bg-[var(--accent)]',
        )}
      />
    </div>
  );
}

/* ── Card — the bento tile. Tint + shadow, never borders ─────────── */

export type CardTint = 'data' | 'money' | 'ai' | 'verify' | 'media' | 'slate' | 'coral';

const TINT_VAR: Record<CardTint, string> = {
  data: 'var(--tint-data)',
  money: 'var(--tint-money)',
  ai: 'var(--tint-ai)',
  verify: 'var(--tint-verify)',
  media: 'var(--tint-media)',
  slate: 'var(--tint-slate)',
  coral: 'var(--tint-coral)',
};

export type CardProps = HTMLAttributes<HTMLDivElement> & {
  /** Function tint family, or any CSS color value. */
  tint?: CardTint | (string & {});
  /** Elevated hero surface (stronger radius + shadow). */
  strong?: boolean;
  /** Hover lift (cards that open or select). */
  hover?: boolean;
};

export function Card({ tint, strong, hover, className, style, children, ...rest }: CardProps) {
  const tintVar = tint === undefined ? undefined : (TINT_VAR[tint as CardTint] ?? tint);
  return (
    <div
      className={cx('eagle-card', strong && 'eagle-card-strong', tint && 'eagle-tint', hover && 'eagle-panel-hover', className)}
      style={tintVar === undefined ? style : ({ '--card-tint': tintVar, ...style } as CSSProperties)}
      {...rest}
    >
      {children}
    </div>
  );
}

/* ── Chip — neutral status pill ──────────────────────────────────── */

export function Chip({ className, children, ...rest }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={cx('eagle-chip', className)} {...rest}>
      {children}
    </span>
  );
}

/* ── Badge — semantic state; colors fixed for both themes ────────── */

export type BadgeTone = 'ok' | 'warn' | 'danger' | 'neutral';

const BADGE_TONE: Record<BadgeTone, string> = {
  ok: 'bg-ok/10 text-ok',
  warn: 'bg-warn/10 text-warn',
  danger: 'bg-danger/10 text-danger',
  neutral: 'bg-[var(--chip)] text-muted',
};

export function Badge({ tone = 'neutral', className, children, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span className={cx('eagle-chip', BADGE_TONE[tone], className)} {...rest}>
      {children}
    </span>
  );
}

/* ── Button — one vocabulary: primary | ghost | danger | coral ───── */

export type ButtonVariant = 'primary' | 'ghost' | 'danger' | 'coral';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  /** Small chrome buttons. */
  size?: 'sm' | 'md';
};

export function Button({ variant = 'primary', size = 'md', className, type, children, ...rest }: ButtonProps) {
  return (
    <button
      type={type ?? 'button'}
      className={cx('eagle-btn', `eagle-btn-${variant}`, size === 'sm' && 'px-3 py-1 text-xs', className)}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ── Row — icon-chip row ─────────────────────────────────────────── */

export function Row({
  icon,
  label,
  value,
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { icon?: ReactNode; label?: ReactNode; value?: ReactNode }) {
  return (
    <div className={cx('eagle-row', className)} {...rest}>
      {icon !== undefined && (
        <span className="eagle-row-icon" aria-hidden>
          {icon}
        </span>
      )}
      {label !== undefined && <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{label}</span>}
      {value !== undefined && <span className="eagle-row-value eagle-mono">{value}</span>}
      {children}
    </div>
  );
}

/* ── Stat — label + hero numeral + optional delta ────────────────── */

export function Stat({
  label,
  value,
  delta,
  hint,
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { label: ReactNode; value: ReactNode; delta?: number; hint?: ReactNode }) {
  return (
    <div className={cx('eagle-card eagle-compact', className)} {...rest}>
      <span className="eagle-label">{label}</span>
      <div className="eagle-num text-2xl leading-tight font-semibold text-ink">{value}</div>
      {delta !== undefined && (
        <span className={cx('eagle-delta', delta >= 0 ? 'eagle-delta-up' : 'eagle-delta-down')}>
          {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(1)}%
        </span>
      )}
      {hint !== undefined && <span className="text-[11px] text-muted">{hint}</span>}
    </div>
  );
}

/* ── Ring — computed trust ring (0–100) ──────────────────────────── */

export function Ring({ value, label, tone = 'var(--ok)', size = 56 }: { value: number; label?: string; tone?: string; size?: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  return (
    <figure className="flex flex-col items-center gap-1.5" style={{ width: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ? `${label}: ${clamped}%` : `${clamped}%`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--hairline)" strokeWidth={5} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth={5}
          strokeLinecap="round"
          strokeDasharray={`${(clamped / 100) * c} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="eagle-mono text-xs font-semibold tabular-nums">{clamped}%</span>
      {label !== undefined && <figcaption className="eagle-label">{label}</figcaption>}
    </figure>
  );
}

/* ── Bar — labeled horizontal bar ────────────────────────────────── */

export function Bar({
  label,
  value,
  max = 100,
  tone = 'var(--accent)',
  display,
}: {
  label?: ReactNode;
  value: number;
  max?: number;
  tone?: string;
  display?: ReactNode;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div>
      {label !== undefined && (
        <div className="flex items-baseline justify-between gap-2">
          <span className="eagle-label">{label}</span>
          <span className="eagle-mono text-[11px] text-muted">{display ?? value}</span>
        </div>
      )}
      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--row-bg)]">
        <div className="eagle-bar h-full rounded-full" style={{ width: `${pct}%`, background: tone }} />
      </div>
    </div>
  );
}

/* ── Slider — token range with live fill ─────────────────────────── */

export type SliderProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> & {
  onChange: (value: number) => void;
  ariaLabel: string;
};

export function Slider({ value, min = 0, max = 100, step = 1, onChange, ariaLabel, className, ...rest }: SliderProps) {
  const lo = typeof min === 'number' ? min : Number(min);
  const hi = typeof max === 'number' ? max : Number(max);
  const v = typeof value === 'number' ? value : Number(value);
  const fill = hi > lo ? ((v - lo) / (hi - lo)) * 100 : 0;
  return (
    <input
      type="range"
      className={cx('eagle-range', className)}
      min={min}
      max={max}
      step={step}
      value={value}
      aria-label={ariaLabel}
      style={{ '--fill': `${fill}%` } as CSSProperties}
      onChange={(e) => onChange(Number(e.target.value))}
      {...rest}
    />
  );
}

/* ── SegmentedControl — the layout/mode switcher pattern ─────────── */

export type SegmentedOption<T extends string> = { value: T; label: ReactNode };

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cx('flex items-center gap-1', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            'eagle-chip capitalize cursor-pointer',
            o.value === value ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-[var(--chip)] text-ink-2 hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ── Table — semantic data table ─────────────────────────────────── */

export type TableColumn = {
  key: string;
  header: ReactNode;
  align?: 'start' | 'end';
  render?: (row: Record<string, unknown>) => ReactNode;
};

export type TableProps = TableHTMLAttributes<HTMLTableElement> & {
  columns: ReadonlyArray<TableColumn>;
  rows: ReadonlyArray<Record<string, unknown>>;
  getRowKey?: (row: Record<string, unknown>, index: number) => string;
  caption?: string;
};

export function Table({ columns, rows, getRowKey, caption, className, ...rest }: TableProps) {
  return (
    <table className={cx('w-full border-collapse text-[13px]', className)} {...rest}>
      {caption !== undefined && <caption className="eagle-label mb-1 text-left">{caption}</caption>}
      <thead>
        <tr>
          {columns.map((col) => (
            <th key={col.key} scope="col" className={cx('eagle-label pb-1', col.align === 'end' && 'text-right')}>
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={getRowKey ? getRowKey(row, i) : i} className="[&>*]:border-b [&>*]:border-[var(--hairline)]">
            {columns.map((col) => (
              <td key={col.key} className={cx('eagle-mono py-1', col.align === 'end' ? 'text-right tabular-nums' : 'text-left')}>
                {col.render ? col.render(row) : String(row[col.key] ?? '—')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
