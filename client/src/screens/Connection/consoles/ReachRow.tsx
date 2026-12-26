import type { ReactNode } from "react";

/** One line of a console's card about getting to it: an address, Tailscale, waking it. */
export function ReachRow({
  icon,
  label,
  value,
  note,
  control,
  muted = false,
  children,
  testId,
}: {
  icon: ReactNode;
  label: string;
  value?: ReactNode;
  note?: ReactNode;
  control?: ReactNode;
  muted?: boolean;
  children?: ReactNode;
  testId: string;
}) {
  return (
    <li className={`py-2 ${muted ? "opacity-70" : ""}`} data-testid={testId}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--color-surface-3)] text-[var(--color-muted)]" aria-hidden>
          {icon}
        </span>
        <div className="min-w-0 flex-1 basis-28">
          <div className="text-xs font-medium text-[var(--color-muted)]">{label}</div>
          {value ? <div className="min-w-0 break-words text-sm">{value}</div> : null}
        </div>
        {control ? <div className="flex max-w-full flex-wrap items-center gap-2">{control}</div> : null}
      </div>
      {note ? <div className="mt-1 ps-10 text-xs text-[var(--color-muted)]">{note}</div> : null}
      {children ? <div className="mt-2 ps-0 sm:ps-11">{children}</div> : null}
    </li>
  );
}
