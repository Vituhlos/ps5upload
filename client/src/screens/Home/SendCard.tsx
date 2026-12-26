import { Link, useNavigate } from "react-router";
import { Plus } from "lucide-react";

import { engineIsOnThisDevice } from "../../state/engine";
import { isDragOutCopy } from "../../lib/dragOut";
import { isMobile } from "../../lib/platform";
import { isTauriEnv } from "../../lib/tauriEnv";
import { useWebviewDropAll } from "../../lib/useWebviewDrop";
import { useTr } from "../../state/lang";

/** Home's way in for anything new: drop it anywhere on Home, or open Upload & Install. A drop starts
 *  nothing by itself: it opens Upload & Install with the files picked. It is the first thing on the
 *  shelf of games, as large as a cover; with no games yet it takes the shelf's place, as large as the window leaves (`wide`). */
export function SendCard({ wide = false }: { wide?: boolean }) {
  const tr = useTr();
  const navigate = useNavigate();
  const over = useWebviewDropAll((paths) => {
    const own = paths.filter((p) => !isDragOutCopy(p));
    if (own.length > 0) navigate("/send", { state: { droppedPaths: own } });
  }, true);
  // Only the desktop app gets a dropped file's path; elsewhere this is the way to the screen.
  const drops = isTauriEnv() && !isMobile() && engineIsOnThisDevice();
  const title = tr("send_title_v2", undefined, "Upload & Install");
  const hint = drops
    ? tr("upload_drop_here3", undefined, "Drop or choose packages, games, disk images, archives or any file")
    : tr("send_description2", undefined, "Install packages on the PS5, and copy games and files to it.");
  const box = `rounded-[0.875rem] ${
    over
      ? "bg-[var(--color-accent-solid)] text-[var(--color-accent-contrast)]"
      : "bg-[color-mix(in_srgb,var(--color-accent)_17%,transparent)] text-[var(--color-accent-bright)] group-hover:bg-[color-mix(in_srgb,var(--color-accent)_26%,transparent)]"
  }`;
  if (wide)
    return (
      <Link to="/send" data-testid="home-send" className={`group flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center transition-colors ${box}`}>
        <Plus size={44} strokeWidth={1.4} aria-hidden className="shrink-0" />
        <span className="min-w-0">
          <span className="block text-[1.0625rem] font-semibold text-[var(--color-text)]">{title}</span>
          <span className="mt-0.5 block text-xs text-[var(--color-muted)]">{hint}</span>
        </span>
      </Link>
    );
  return (
    <Link to="/send" data-testid="home-send" title={hint} className="group block rounded-[0.875rem]">
      <span className={`grid aspect-square place-items-center transition-colors ${box}`}>
        <Plus size={42} strokeWidth={1.4} aria-hidden />
      </span>
      <span className="mt-2.5 block text-[0.8125rem] font-medium leading-snug">{title}</span>
    </Link>
  );
}
