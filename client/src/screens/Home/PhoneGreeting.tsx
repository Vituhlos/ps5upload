import { ThanksButton } from "../../components/SupportButton";
import { mgmtAddr } from "../../lib/addr";
import { useConnectionStore } from "../../state/connection";
import { useTr } from "../../state/lang";
import { useConsoleNext } from "../../state/useConsoleNext";
import { initials, useGreetedUser } from "./consoleUser";
import { greetingPart } from "./greeting";

/** Home's heading where there is no top row to name the screen (a phone): the greeting, and Thanks &
 *  Support, which a computer has under Help. */
export function PhoneGreeting() {
  const tr = useTr();
  const host = useConnectionStore((s) => s.host);
  const connected = useConsoleNext().state === "ready";
  // The user at the selected console, greeted by name with their avatar; read in the background
  // and cached per console (consoleUser.ts), and nobody while no console is connected.
  const greeted = useGreetedUser(connected && host ? mgmtAddr(host) : "");
  const part = greetingPart(new Date().getHours());
  const name = greeted?.name ?? "";
  const greeting = greeted
    ? part === "morning"
      ? tr("v5_home_greeting_morning_name", { name }, `Good morning, ${name}`)
      : part === "afternoon"
        ? tr("v5_home_greeting_afternoon_name", { name }, `Good afternoon, ${name}`)
        : tr("v5_home_greeting_evening_name", { name }, `Good evening, ${name}`)
    : part === "morning"
      ? tr("v5_home_greeting_morning", "Good morning")
      : part === "afternoon"
        ? tr("v5_home_greeting_afternoon", "Good afternoon")
        : tr("v5_home_greeting_evening", "Good evening");

  return (
    <header className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="mb-1 flex min-w-0 items-center gap-2.5" data-testid="home-greeting">
          {greeted && <UserAvatar name={greeted.name} src={greeted.avatar} />}
          <p className="min-w-0 truncate text-sm font-medium text-[var(--color-muted)]">{greeting}</p>
        </div>
        <h1 className="text-[1.6rem] leading-[1.15] font-semibold tracking-[-0.02em]">
          {tr("v5_home_title", undefined, "Home")}
        </h1>
      </div>
      <ThanksButton />
    </header>
  );
}

/** The greeted user's current avatar, or their initials on the accent disc when the console has no
 *  readable picture (a stock PSN avatar). Decorative: the name is in the greeting beside it. */
function UserAvatar({ name, src }: { name: string; src: string | null }) {
  const box = "h-9 w-9 shrink-0 rounded-full ring-1 ring-[var(--color-border)]";
  return src ? (
    <img src={src} alt="" aria-hidden className={`${box} object-cover`} draggable={false} />
  ) : (
    <span
      aria-hidden
      className={`${box} grid place-items-center bg-[var(--color-accent-soft)] text-xs font-semibold text-[var(--color-accent-bright)]`}
    >
      {initials(name)}
    </span>
  );
}
