import { useRef } from "react";
import { Link } from "react-router";
import { FolderTree, Gamepad2, PackagePlus, Rocket, Save, Upload, type LucideIcon } from "lucide-react";

import { RoomsOpenLine } from "../../components/RoomsOpenLine";
import { useStageScreen } from "../../lib/useStageScreen";
import { evaluateOperationReadiness, helperNotConnected, type Operation } from "../../lib/operationReadiness";
import { useResponsiveTier } from "../../lib/platform";
import { useConnectionStore } from "../../state/connection";
import { useTr } from "../../state/lang";
import { usePlaySetupMarks } from "../../state/playSetup";
import { useConsoleNext } from "../../state/useConsoleNext";
import { TvJoinCard } from "../Play/TvJoinCard";
import { ConsoleCard } from "./ConsoleCard";
import { HealthCard } from "./HealthCard";
import { LowSpaceCard } from "./LowSpaceCard";
import { NowCard } from "./NowCard";
import { PhoneGreeting } from "./PhoneGreeting";
import { PlayCard } from "./PlayCard";
import { RecentActivity } from "./RecentActivity";
import { RecentGames } from "./RecentGames";
import { SendCard } from "./SendCard";
import { ServersCard } from "./ServersCard";
import { WhatsNewCard } from "./WhatsNewCard";

/** The shelf and what is going on beside it; one alone takes the row. The columns answer to the
 *  page's own width in rem, not the window's: a large Text size or a narrow window stacks them. */
const ROW = "grid gap-x-10 gap-y-7 @xl:grid-cols-[minmax(0,1fr)_17rem] @xl:[&>:only-child]:col-span-full";

/**
 * Home, in the order of what someone opens the app for:
 *  1. the stage: the last game across the page, one press from going on with it (or adding a PS5);
 *  2. how the console is, in one line;
 *  3. the shelf of games, with the way to add one first, and beside it what runs and what just ended.
 * On a computer it fits the window without scrolling. Everything else is a screen of its own in the
 * sidebar; a phone has none, so there the main actions are tiles here.
 */
export default function HomeScreen() {
  const tr = useTr();
  const host = useConnectionStore((s) => s.host);
  const engineStatus = useConnectionStore((s) => s.engineStatus);
  const ucredElevated = useConnectionStore((s) => s.ucredElevated);
  const tier = useResponsiveTier();
  const phone = tier === "xs" || tier === "sm";
  // What the console needs, said the same here as on every other screen (lib/consoleNext).
  const now = useConsoleNext();
  const connected = now.state === "ready";
  const resting = now.state === "rest";
  const readinessContext = {
    host,
    engineUp: engineStatus === "up",
    helperUp: connected,
    kernelRw: ucredElevated,
  };
  // The tiles give the console's own reason (asleep, not answering, needs pairing), not only
  // that the helper is missing.
  const readinessFor = (operation: Operation) => {
    const r = evaluateOperationReadiness(operation, readinessContext);
    if (connected || now.state === "none" || now.state === "engine") return r;
    return { ...r, blockers: r.blockers.map((b) => (b === helperNotConnected() ? now.label : b)) };
  };
  const upload = readinessFor("upload");

  const none = now.state === "none";

  const playHidden = usePlaySetupMarks((s) => s.homeHidden);
  const page = useRef<HTMLDivElement>(null);
  useStageScreen(page);

  return (
    // The stage takes what height the rest leaves, so the page fills the window at any size.
    <div ref={page} className="md:flex md:min-h-full md:flex-col">
      {/* A TV (#926): joining a friend's game first. Nothing else changes. */}
      <TvJoinCard className="m-6 md:mt-20" />
      {phone && (
        <div className={`relative z-10 px-4 pt-4 pb-2 ${playHidden && !none ? "" : "-mb-[5.5rem]"}`}>
          <PhoneGreeting />
        </div>
      )}
      {/* Play (10.0.0): first on Home. Hidden on request; nothing below needs it. With no PS5 yet
          there is nothing to play on: adding one takes its place. */}
      {none ? <ConsoleCard /> : <PlayCard />}

      <div className={`homestage-rest app-page md:flex md:flex-col md:pb-3! ${playHidden && !none ? "md:pt-20!" : "pt-0!"}`}>
        <div className="@container md:flex md:flex-1 md:flex-col">
          <div className="flex flex-col gap-5 md:flex-1">
            {!none && <ConsoleCard />}
            {/* Rooms open now, a link to them (hidden when none, or the hub can't be reached). */}
            <RoomsOpenLine testId="home-rooms-open" />
            {phone && <NowCard />}

            <section
              aria-label={tr("v5_home_quick_actions", undefined, "Quick actions")}
              className="grid grid-cols-3 gap-x-2 gap-y-4 md:hidden"
            >
              <ActionTile to="/send" icon={Upload} label={tr("send_title_v2", undefined, "Upload & Install")} readiness={upload} />
              <ActionTile
                to="/payloads?tab=send"
                icon={Rocket}
                label={tr("v5_qa_send_payload", undefined, "Send Payload")}
                // A payload goes to the console's loader, not the helper: it is often what
                // gets the helper (or kstuff) running in the first place. The loader doesn't run
                // in rest mode, though (#681).
                readiness={
                  resting
                    ? { ready: false, blockers: [tr("status_ps5_rest_mode", undefined, "In rest mode")], warnings: [] }
                    : readinessFor("local-only")
                }
              />
              <ActionTile to="/games" icon={Gamepad2} label={tr("v5_qa_games", undefined, "Open Games")} readiness={readinessFor("browse-console")} />
              <ActionTile to="/files" icon={FolderTree} label={tr("v5_qa_files", undefined, "Browse files")} readiness={readinessFor("browse-console")} />
              <ActionTile to="/saves" icon={Save} label={tr("v5_qa_saves", undefined, "Back up saves")} readiness={readinessFor("browse-console")} />
              <ActionTile to="/workshop" icon={PackagePlus} label={tr("workshop_title", undefined, "Workshop")} readiness={readinessFor("local-only")} />
            </section>

            {/* What needs attention; nothing here while all is well. */}
            <WhatsNewCard />
            {host && connected ? <LowSpaceCard host={host} /> : null}
            {host && connected ? <HealthCard host={host} /> : null}

            <div className={`${ROW} md:flex-1`}>
              <RecentGames first={phone ? null : <SendCard />} empty={phone || none ? null : <SendCard wide />} />
              <div className="flex min-w-0 flex-col gap-5">
                {/* What runs now, while something does. On a phone it stands higher. */}
                {!phone && <NowCard />}
                <RecentActivity host={host} />
              </div>
            </div>

            <ServersCard />
          </div>
        </div>
      </div>
    </div>
  );
}

/** A main action on a phone: its icon over its name, like an app on a home screen. Off, it says why
 *  in words: a phone has no hover for a tooltip. */
function ActionTile({
  to,
  icon: Icon,
  label,
  readiness,
}: {
  to: string;
  icon: LucideIcon;
  label: string;
  readiness: { ready: boolean; blockers: string[]; warnings: string[] };
}) {
  const tr = useTr();
  const why = readiness.ready ? readiness.warnings[0] : readiness.blockers[0] || tr("v5_qa_unavailable", "Unavailable");
  const content = (
    <>
      <span className="grid h-14 w-14 place-items-center rounded-[1.125rem] bg-[color-mix(in_srgb,var(--color-accent)_17%,transparent)] text-[var(--color-accent-bright)]">
        <Icon size={23} strokeWidth={1.8} aria-hidden />
      </span>
      <span className="line-clamp-2 max-w-full text-[0.75rem] font-medium leading-tight">{label}</span>
      {why && <span className="line-clamp-3 max-w-full text-[0.625rem] leading-tight text-[var(--color-muted)]">{why}</span>}
    </>
  );
  const box = "flex min-w-0 flex-col items-center gap-1.5 text-center";
  if (!readiness.ready)
    return (
      <div aria-disabled="true" className={`${box} opacity-55`}>
        {content}
      </div>
    );
  return (
    <Link to={to} className={box}>
      {content}
    </Link>
  );
}
