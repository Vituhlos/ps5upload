import { useMemo } from "react";
import { Link } from "react-router";
import { Activity as ActivityIcon, CheckCircle2, XCircle } from "lucide-react";

import { ConsoleChip, Spinner } from "../../components";
import { PS5StartedTasks } from "../../components/PS5StartedTasks";
import { failureText } from "../../layout/ActivitySummary";
import { formatAgo } from "../../lib/formatDate";
import { useActivityHistoryStore } from "../../state/activityHistory";
import { useTr } from "../../state/lang";
import { useLogsStore } from "../../state/logs";

/** What just happened, on every console, with why a job failed; the rest is in Activity & Logs. */
export function RecentActivity({ host }: { host: string }) {
  const tr = useTr();
  // The app's own errors are a tab of the same screen.
  const errors = useLogsStore((s) => s.errorCount);
  return (
    <section className="min-w-0" data-testid="home-activity">
      <div className="mb-1 flex min-h-8 items-center justify-between gap-3">
        <h2 className="min-w-0 truncate text-[1.0625rem] font-semibold tracking-[-0.01em]">
          {tr("v5_home_recent_activity", undefined, "Recent activity")}
        </h2>
        <Link
          to="/tasks"
          className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-[var(--color-accent)] hover:underline [@media(pointer:coarse)]:min-h-11"
        >
          {tr("activity_view_history", undefined, "History")}
          {errors > 0 && (
            <span
              className="rounded-full bg-[var(--color-bad)] px-1.5 text-[0.625rem] font-semibold tabular-nums text-[var(--color-accent-contrast)]"
              aria-label={tr("logged_error_count", { count: errors }, "Logged errors: {count}")}
            >
              {errors > 99 ? "99+" : errors}
            </span>
          )}
        </Link>
      </div>
      {/* What the PS5 itself is running (installs started in Minion, #1299): not in this app's own
          history, so on top of it. */}
      {host ? <PS5StartedTasks host={host} className="mb-3" /> : null}
      <RecentActivityList />
    </section>
  );
}

/** Its own component, subscribed on its own: a running upload rewrites its history entry on every
 *  progress tick, and only these few rows care. */
function RecentActivityList() {
  const tr = useTr();
  const all = useActivityHistoryStore((s) => s.entries);
  const recent = useMemo(() => all.slice(-4).reverse(), [all]);
  if (recent.length === 0) {
    return (
      <p className="py-2 text-xs text-[var(--color-muted)]">
        {tr("v5_home_no_activity_desc", undefined, "Uploads, installs, and file jobs will appear here.")}
      </p>
    );
  }
  return (
    <ul>
      {recent.map((e) => {
        const why = e.outcome === "failed" && e.error ? failureText(e.error) : null;
        return (
          <li key={e.id} className="flex min-w-0 items-center gap-2.5 border-b border-[var(--color-border)] py-2 text-xs last:border-b-0">
            {e.outcome === "done" ? (
              <CheckCircle2 size={15} className="shrink-0 text-[var(--color-good)]" aria-label={tr("activity_outcome_done", undefined, "Done")} />
            ) : e.outcome === "failed" ? (
              <XCircle size={15} className="shrink-0 text-[var(--color-bad)]" aria-label={tr("activity_outcome_failed", undefined, "Failed")} />
            ) : e.outcome === "running" ? (
              <Spinner size={13} className="shrink-0" />
            ) : (
              <ActivityIcon size={15} className="shrink-0 text-[var(--color-muted)]" aria-hidden />
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium" title={e.label}>{e.label}</span>
              {why && <span className="line-clamp-2 text-[0.6875rem] text-[var(--color-bad)]">{why}</span>}
            </span>
            <ConsoleChip addr={e.addr} className="shrink-0" />
            <span className="shrink-0 text-[0.6875rem] text-[var(--color-muted)]">{formatAgo(e.endedAtMs ?? e.startedAtMs)}</span>
          </li>
        );
      })}
    </ul>
  );
}
