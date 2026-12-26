
import { Spinner } from "./Spinner";

/**
 * Canonical page header used by every screen. Enforces a single
 * typographic + spacing rhythm so the sidebar-to-content transition
 * feels consistent no matter which tab the user is on.
 *
 * Layout: [icon] [title] [count/status]  ...  [right-side action?]
 *
 * - title is always present, large and bold; the icon is optional and sits
 *   beside it in a small white circle.
 * - count is the lightweight "3 items" text that hangs off the title.
 *   It's optional — screens without a natural list count omit it.
 * - loading shows a small spinner next to the title, used while a
 *   background refresh is in flight but we already have stale data
 *   to render (so we don't want a full-page spinner).
 * - description is the one-sentence what-does-this-tab-do line that
 *   sits below the header bar. Kept as a prop rather than a separate
 *   component so screens can't forget to include it.
 * - right lets the screen drop its primary action (Refresh, etc) into
 *   the header without inventing a new layout each time.
 */
export function PageHeader({
  title,
  count,
  loading,
  description,
  right,
  compact = false,
  className = "",
}: {
  title: string;
  count?: number | string;
  loading?: boolean;
  description?: React.ReactNode;
  right?: React.ReactNode;
  /** Less room under the header, for a dense working screen (the Workshop). */
  compact?: boolean;
  /** More classes on the header (Files hides it in the phone layout, which has its own). */
  className?: string;
}) {
  return (
    <header className={`${compact ? "mb-1" : "mb-6"} ${className}`}>
      {/* The row wraps: the title and the actions share a line when both fit, and otherwise the
          actions drop under the title. The actions never shrink, so without the wrap a screen
          with several of them squeezed its own title down to "C…". */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 max-w-full items-center gap-3">
          {/* A phone has room for a two-line title, not for "Firmware Spoof Detecti…". */}
          <h1 className="min-w-0 text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.1] font-bold tracking-[-0.035em] [overflow-wrap:anywhere] sm:truncate sm:pb-[0.08em]">
            {title}
          </h1>
          {count !== undefined && (
            <span className="shrink-0 rounded-full border border-[var(--color-border-strong)] px-2.5 py-0.5 text-xs font-medium tabular-nums text-[var(--color-muted)]">
              {count}
            </span>
          )}
          {loading && <Spinner size={14} tone="accent" />}
        </div>
        {/* Under the title on a phone, the actions may be many: let their row wrap, so a
            button keeps its label instead of shrinking to "Ref…". */}
        {right && (
          <div className="max-w-full shrink-0 [&>div]:flex-wrap max-sm:[&>div]:justify-start">{right}</div>
        )}
      </div>
      {description && (
        <p className="mt-1.5 max-w-[72ch] text-[0.8125rem] leading-relaxed text-pretty text-[var(--color-muted)]">
          {description}
        </p>
      )}
    </header>
  );
}
