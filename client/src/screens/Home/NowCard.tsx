import { useNavigate } from "react-router";
import { ArrowRight } from "lucide-react";

import { CollectionCover, COVER_THUMB_PX } from "../Collection/CollectionCover";
import { ConsoleChip } from "../../components";
import { KindIcon } from "../../components/TaskList";
import { useWorkGame } from "../../components/useWorkGame";
import { useActivitySummary } from "../../layout/ActivityBar";
import { rowFigures } from "../../layout/ActivitySummary";
import { useActivityPanel } from "../../state/activityPanel";
import { routeForTask, shortLabel, shortLabelKey, type ActivityRow } from "../../state/activitySummary";
import { useTr } from "../../state/lang";
import { commandTask, taskCapabilities } from "../../state/taskControls";
import { useUploadSettingsStore } from "../../state/uploadSettings";

/**
 * What runs right now, first on Home while something does (14.0.0): the job in front with its
 * game's art, how far it is in one large number, and the rest as one line each, whichever PS5 they
 * are on (#1368). Nothing at all when nothing runs.
 */
export function NowCard() {
  const { summary } = useActivitySummary();
  const first = summary.primary ?? summary.running[0] ?? null;
  if (!first) return null;
  return <Now first={first} rest={summary.running.filter((r) => r.id !== first.id)} waiting={summary.queued.length} />;
}

/** So many other jobs get a line of their own; the panel has the rest. */
const LINES = 4;

function NowLine({ row }: { row: ActivityRow }) {
  const tr = useTr();
  const navigate = useNavigate();
  const game = useWorkGame(row.task);
  const { task, pct } = row;
  return (
    <li>
      <button
        type="button"
        onClick={() => navigate(routeForTask(task))}
        title={tr("activity_open_owner", undefined, "Open its screen")}
        className="block w-full rounded-[var(--radius-field)] bg-[var(--color-surface-3)] px-3 py-2 text-start text-sm"
        data-testid="home-now-line"
      >
        <span className="flex items-center gap-2">
          <KindIcon kind={task.kind} size={14} />
          <span className="min-w-0 flex-1 truncate font-medium">{game?.title ?? task.label}</span>
          <ConsoleChip addr={task.consoleId} />
          {pct != null && <span className="shrink-0 tabular-nums text-[var(--color-muted)]">{Math.floor(pct)}%</span>}
        </span>
        {pct != null && (
          <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-[var(--color-border)]" aria-hidden>
            <span
              className="block h-full rounded-full bg-[var(--color-accent)]"
              style={{ width: `${Math.max(1, Math.min(100, pct))}%` }}
            />
          </span>
        )}
      </button>
    </li>
  );
}

function Now({ first, rest, waiting }: { first: ActivityRow; rest: ActivityRow[]; waiting: number }) {
  const tr = useTr();
  const navigate = useNavigate();
  const openPanel = useActivityPanel((s) => s.toggle);
  const cap = useUploadSettingsStore((s) => s.bandwidthCapMbps);
  const { task, pct } = first;
  const game = useWorkGame(task);
  const more = Math.max(0, rest.length - LINES);
  const kind = tr(shortLabelKey(task.kind), undefined, shortLabel(task.kind));
  // The percentage stands first, in its own weight; the rest follows it.
  const figures = rowFigures(first, tr, true, cap).filter((f) => !/^\d+%$/.test(f));
  const canCancel = taskCapabilities(task).canCancel;
  return (
    <section
      className="surface-panel flex min-w-0 flex-col justify-center gap-2 p-4"
      aria-label={tr("activity_section_running", undefined, "Running")}
      data-testid="home-now"
    >
      <div className="flex min-w-0 items-center gap-3">
        {game && (
          <span className="h-10 w-10 shrink-0 overflow-hidden rounded-[var(--radius-field)]" aria-hidden data-testid="home-now-art">
            <CollectionCover game={game} size={COVER_THUMB_PX} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => navigate(routeForTask(task))}
            title={tr("activity_open_owner", undefined, "Open its screen")}
            className="block max-w-full truncate text-start text-[0.875rem] font-semibold hover:underline"
          >
            {game?.title ?? task.label}
          </button>
          <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-[var(--color-muted)]">
            <KindIcon kind={task.kind} size={13} />
            <span>{kind}</span>
            <ConsoleChip addr={task.consoleId} />
          </div>
        </div>
        {canCancel && (
          <button
            type="button"
            onClick={() => void commandTask(task, "cancel")}
            className="shrink-0 rounded-[var(--radius-field)] bg-[var(--color-surface-3)] px-2.5 py-1 text-xs font-medium max-md:min-h-11"
          >
            {tr("activity_cancel", undefined, "Cancel")}
          </button>
        )}
      </div>
      <span
        className="relative block h-1.5 overflow-hidden rounded-full bg-[var(--color-surface-3)]"
        role="progressbar"
        aria-label={task.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct == null ? undefined : Math.floor(pct)}
      >
        <span
          className={`block h-full rounded-full bg-[var(--color-accent-solid)] ${pct == null ? "w-1/3 animate-pulse motion-reduce:animate-none" : ""}`}
          style={pct == null ? undefined : { width: `${Math.max(1, Math.min(100, pct))}%` }}
        />
      </span>
      <div className={`text-xs tabular-nums ${first.staleMin != null ? "text-[var(--color-warn)]" : "text-[var(--color-muted)]"}`}>
        {pct != null && (
          <span className="me-1.5 font-semibold text-[var(--color-text)]" data-testid="home-now-pct">
            {Math.floor(pct)}%
          </span>
        )}
        {figures.join(" · ")}
      </div>
        {rest.length > 0 && (
          <ul className="flex flex-col gap-1.5">
            {rest.slice(0, LINES).map((r) => (
              <NowLine key={r.id} row={r} />
            ))}
          </ul>
        )}
        {(more > 0 || waiting > 0) && (
          <button
            type="button"
            onClick={openPanel}
            className="flex max-w-full items-center gap-1.5 text-sm font-medium text-[var(--color-text)] hover:underline"
            data-activity-toggle=""
          >
            <span className="truncate">
              {[
                more > 0 && tr("activity_others", { count: more }, `${more} more`),
                waiting > 0 && tr("activity_waiting_count", { count: waiting }, `${waiting} waiting`),
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <ArrowRight size={14} aria-hidden className="shrink-0 rtl:rotate-180" />
          </button>
        )}
    </section>
  );
}
