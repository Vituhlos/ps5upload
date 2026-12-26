import { useMemo, useState } from "react";
import { Link } from "react-router";
import { ChevronDown } from "lucide-react";

import type { Volume } from "../../api/ps5";
import { Badge, Spinner } from "../../components";
import { ConsoleNextAction } from "../../components/ConsoleNextAction";
import { TempsNote } from "../../components/TempsNote";
import { HelperUpdateNotice } from "../../layout/HelperUpdatePrompt";
import { hostOf } from "../../lib/addr";
import { engineStateLabel } from "../../lib/consoleNext";
import { formatBytes } from "../../lib/format";
import { useConnectionStore } from "../../state/connection";
import { useHelperUpdatePromptStore } from "../../state/helperUpdatePrompt";
import { useTr } from "../../state/lang";
import { useRunningTitleIds } from "../../state/runningApps";
import { useSensors, useTempsView } from "../../state/sensors";
import { useConsoleNext } from "../../state/useConsoleNext";
import { consoleOnTailnet, selfTailnet, useTailnet } from "../../state/useTailnet";
import { useConsoleVolumes } from "../../state/volumes";
import PowerControl from "../Connection/PowerControl";

/** The drive the storage bar is about: the console's own, else the largest one games can go on. */
export function mainDrive(volumes: readonly Volume[]): Volume | null {
  const drives = volumes.filter((v) => !v.is_placeholder && !v.source_image && v.writable && v.total_bytes > 0);
  return (
    drives.find((v) => v.path === "/data") ??
    drives.reduce<Volume | null>((best, v) => (!best || v.total_bytes > best.total_bytes ? v : best), null)
  );
}

/**
 * Home's one line about the console: its state and the one thing it needs, how warm it is, how full,
 * and sleep, restart and shut down. The addresses and versions fold out under it. With no PS5 yet
 * it is the page's stage: adding one is what everything else waits for.
 */
export function ConsoleCard() {
  const tr = useTr();
  const host = useConnectionStore((s) => s.host);
  const engineStatus = useConnectionStore((s) => s.engineStatus);
  const payloadVersion = useConnectionStore((s) => s.payloadVersion);
  const ps5Kernel = useConnectionStore((s) => s.ps5Kernel);
  const ucredElevated = useConnectionStore((s) => s.ucredElevated);
  // The last reading that worked, not the last sample: one failed read keeps it on screen.
  const tempsNow = useTempsView(host);
  const running = useRunningTitleIds(host);
  // What the console needs, said the same here as on every other screen (lib/consoleNext).
  const now = useConsoleNext();
  const connected = now.state === "ready";
  // Read only once the helper answers: asked before that, the card would say it isn't running.
  const { sample } = useSensors(connected ? host : "");
  const temps = connected ? tempsNow.temps : null;
  const power = sample?.power ?? null;
  // Asleep is not "setup required": nothing needs setting up, the console only needs a wake.
  const resting = now.state === "rest";
  // The helper answers but is older than this app: its row reads as a warning, not as fine.
  const helperOutdated = useHelperUpdatePromptStore((s) => !!s.outdated[hostOf(host) || host]);
  const volumes = useConsoleVolumes(host, connected).volumes;
  const drive = useMemo(() => (volumes ? mainDrive(volumes) : null), [volumes]);
  const [open, setOpen] = useState(false);
  const degrees = (c: number) => (c > 0 ? `${c.toFixed(0)}°C` : "—");

  const badge = (
    <span className="flex shrink-0" data-testid="home-connection-badge">
      <Badge tone={connected ? "good" : resting ? "accent" : now.state === "checking" ? "neutral" : "warn"} dot>
        {now.label}
      </Badge>
    </span>
  );

  if (now.state === "none")
    return (
      <section
        aria-label={tr("v5_home_console_status", undefined, "Console status")}
        className="homestage md:flex md:flex-1 md:flex-col"
        data-testid="home-console"
      >
        <div className="homestage-wash" aria-hidden />
        <div className="app-page flex min-h-[26rem] flex-col md:min-h-[19rem] md:flex-1 items-start justify-end !pb-8">
          {badge}
          <h2 className="mt-4 max-w-[18ch] text-[clamp(2rem,5cqi,3.25rem)] leading-[1.02] font-bold tracking-[-0.035em] text-balance">
            {now.title}
          </h2>
          <p className="mt-3 max-w-[52ch] text-[0.875rem] leading-relaxed text-[var(--color-muted)]">{now.next}</p>
          <Link to="/connection" className="homestage-go mt-6 !px-7">
            {tr("v5_home_connect", undefined, "Connect PS5")}
          </Link>
        </div>
      </section>
    );

  return (
    <section
      aria-label={tr("v5_home_console_status", undefined, "Console status")}
      className="min-w-0 rounded-[1.125rem] bg-[color-mix(in_srgb,var(--color-text)_6%,transparent)] px-4 py-3"
      data-testid="home-console"
    >
      <div className="flex flex-wrap items-center gap-x-7 gap-y-3 max-md:gap-y-1.5">
        <div className="min-w-0 max-md:w-full">
          <div className="flex items-center gap-2.5 max-md:justify-between">
            <h2 className="min-w-0 text-[0.9375rem] font-semibold">{now.title}</h2>
            {badge}
          </div>
          {/* Ready needs no explaining; every other state says what to do. */}
          {!connected && <p className="mt-0.5 max-w-[56ch] text-xs leading-relaxed text-[var(--color-muted)]">{now.next}</p>}
        </div>

        {temps ? (
          <div className="flex items-baseline gap-4">
            <Reading label={tr("v5_home_cpu", undefined, "CPU")} value={degrees(temps.cpu_temp)} hot={temps.cpu_temp >= 85} />
            <Reading label={tr("v5_home_soc", undefined, "SoC")} value={degrees(temps.soc_temp)} hot={temps.soc_temp >= 85} />
            {temps.m2_temp > 0 && <Reading label={tr("v5_home_m2", undefined, "M.2 SSD")} value={degrees(temps.m2_temp)} />}
          </div>
        ) : connected && tempsNow.note === "reading" ? (
          <div className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
            <Spinner size={13} />
            {tr("v5_home_loading_sensors", undefined, "Reading sensors…")}
          </div>
        ) : null}

        {connected && drive && (
          <Link
            to="/volumes"
            className="flex min-w-[10rem] flex-1 basis-[11rem] items-center md:max-w-[26rem] gap-3 rounded-[var(--radius-field)] text-xs [@media(pointer:coarse)]:min-h-11"
            data-testid="home-storage"
            title={tr("storage", undefined, "Storage")}
          >
            <span className="block h-1.5 min-w-12 flex-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--color-text)_14%,transparent)]" aria-hidden>
              <span
                className="block h-full rounded-full bg-[var(--color-text)]"
                style={{ width: `${Math.min(100, Math.max(1, (1 - drive.free_bytes / drive.total_bytes) * 100))}%` }}
              />
            </span>
            <span className="shrink-0 text-[var(--color-muted)] tabular-nums">
              {tr(
                "hw_drive_part_free_of",
                { free: formatBytes(drive.free_bytes), total: formatBytes(drive.total_bytes) },
                "{free} free of {total}",
              )}
            </span>
          </Link>
        )}

        {/* The one thing it needs is done from here. */}
        {now.action ? (
          <div className="ms-auto max-md:w-full">
            <ConsoleNextAction next={now} />
          </div>
        ) : null}
        <div className={`flex items-center gap-1 max-md:w-full ${now.action ? "max-md:justify-end" : "ms-auto max-md:justify-between"}`}>
          {/* The same component as on Manage connections, so the questions it asks are the same (#316).
              Asleep or away, the button before it is the one that helps. */}
          {host ? <PowerControl host={host} compact /> : null}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="home-console-details"
            aria-label={tr("v5_home_console_status", undefined, "Console status")}
            title={tr("v5_home_console_status", undefined, "Console status")}
            className="grid h-9 w-9 place-items-center rounded-full text-[var(--color-muted)] hover:bg-[color-mix(in_srgb,var(--color-text)_10%,transparent)] hover:text-[var(--color-text)] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
            data-testid="home-console-more"
          >
            <ChevronDown size={17} aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        </div>
      </div>

      {/* An older helper than this app, with the button that updates it (#941). */}
      {connected && host ? <HelperUpdateNotice host={host} /> : null}
      {connected && tempsNow.note && tempsNow.note !== "reading" ? <TempsNote view={tempsNow} className="mt-2" /> : null}

      <div id="home-console-details" hidden={!open} className="mt-3 text-xs">
        <div className="grid gap-x-10 md:grid-cols-2">
          <MetricRow label={tr("v5_home_host", undefined, "Host")} value={host || "—"} />
          <MetricRow
            label={tr("v5_home_engine", undefined, "Engine")}
            value={engineStateLabel(engineStatus, tr)}
            tone={engineStatus === "up" ? "good" : engineStatus === "down" ? "bad" : undefined}
          />
          <MetricRow
            label={tr("v5_home_helper", undefined, "Helper")}
            value={
              connected && payloadVersion
                ? `v${payloadVersion}`
                : now.state === "engine"
                  ? "—"
                  : now.label
            }
            tone={
              connected
                ? helperOutdated
                  ? "warn"
                  : "good"
                : resting || now.state === "checking" || now.state === "engine"
                  ? undefined
                  : "warn"
            }
          />
          <MetricRow
            label={tr("v5_home_krw", undefined, "Kernel R/W")}
            value={
              ucredElevated === null
                ? "—"
                : ucredElevated
                  ? tr("v5_home_available", undefined, "available")
                  : tr("v5_home_missing", undefined, "missing")
            }
            tone={ucredElevated === null ? undefined : ucredElevated ? "good" : "warn"}
          />
          {power && (
            <MetricRow label={tr("v5_home_lifetime", undefined, "Lifetime")} value={`${power.operating_time_hours ?? 0}h`} />
          )}
          {running.size > 0 && (
            <MetricRow
              label={tr("v5_home_running", { n: running.size }, `Running (${running.size})`)}
              value={Array.from(running).slice(0, 3).join(", ")}
            />
          )}
          {host ? <TailnetRows host={host} /> : null}
        </div>
        {ps5Kernel && (
          <p className="mt-2 truncate font-mono text-[0.6875rem] text-[var(--color-muted)]" title={ps5Kernel}>
            {ps5Kernel}
          </p>
        )}
        <Link
          to="/connection"
          className="mt-2 inline-flex items-center font-semibold text-[var(--color-accent)] hover:underline [@media(pointer:coarse)]:min-h-11"
        >
          {tr("v5_home_manage_connection", undefined, "Manage connection")}
        </Link>
      </div>
    </section>
  );
}

/** A temperature with its name before it; warm enough to matter, it says so in colour. */
function Reading({ label, value, hot = false }: { label: string; value: string; hot?: boolean }) {
  return (
    <span className="whitespace-nowrap text-xs text-[var(--color-muted)]">
      {label}{" "}
      <span className={`ms-0.5 text-[0.9375rem] font-semibold tabular-nums ${hot ? "text-[var(--color-warn)]" : "text-[var(--color-text)]"}`}>
        {value}
      </span>
    </span>
  );
}

function MetricRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "good" | "warn" | "bad";
}) {
  const color =
    tone === "good"
      ? "text-[var(--color-good)]"
      : tone === "warn"
        ? "text-[var(--color-warn)]"
        : tone === "bad"
          ? "text-[var(--color-bad)]"
          : "text-[var(--color-text)]";
  return (
    <div className="metric-row">
      <span className="text-[var(--color-muted)]">{label}</span>
      <span
        className={`max-w-[65%] truncate font-medium tabular-nums ${color}`}
        title={value}
      >
        {value}
      </span>
    </div>
  );
}

/**
 * Console status › Tailscale: the PS5's Tailscale address and which way it is reached (the home
 * network first; Tailscale only when home does not answer), and a switch that pauses this
 * device's own Tailscale and keeps its sign-in. Nothing when neither is set up.
 */
function TailnetRows({ host }: { host: string }) {
  const tr = useTr();
  const { status, setPaused, busy, error } = useTailnet();
  const ps5 = consoleOnTailnet(status, host);
  const self = selfTailnet(status);
  if (!ps5 && self === "none") return null;
  return (
    <>
      {ps5 ? (
        <MetricRow
          label={tr("v5_home_tailnet", undefined, "Tailscale")}
          value={
            ps5.via === "lan"
              ? tr("v5_home_tailnet_home", { ip: ps5.ip }, "{ip} · home network in use")
              : ps5.via === "direct"
                ? tr("v5_home_tailnet_direct", { ip: ps5.ip, ms: ps5.latencyMs >= 0 ? Math.round(ps5.latencyMs) : "?" }, "{ip} · in use, direct {ms} ms")
                : ps5.via === "system"
                  ? tr("v5_home_tailnet_system", { ip: ps5.ip }, "{ip} · in use, through the Tailscale app")
                  : tr("v5_home_tailnet_relayed", { ip: ps5.ip }, "{ip} · in use, relayed")
          }
          tone={ps5.via === "lan" ? undefined : "good"}
        />
      ) : null}
      {self === "system" ? (
        <MetricRow
          label={tr("v5_home_tailnet_self", undefined, "Tailscale on this device")}
          value={tr("v5_home_tailnet_system_app", undefined, "The Tailscale app")}
        />
      ) : self !== "none" ? (
        <div className="metric-row" data-testid="home-tailnet-switch">
          <span className="text-[var(--color-muted)]">
            {tr("v5_home_tailnet_self", undefined, "Tailscale on this device")}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={self !== "paused"}
            disabled={busy}
            onClick={() => void setPaused(self !== "paused")}
            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
              self === "paused"
                ? "border-[var(--glass-edge)] text-[var(--color-muted)]"
                : "border-transparent bg-[var(--color-accent-soft)] text-[var(--color-accent-bright)]"
            }`}
          >
            {self === "paused"
              ? tr("v5_home_tailnet_paused", undefined, "Paused")
              : self === "on"
                ? tr("v5_home_tailnet_on", undefined, "On")
                : tr("v5_home_tailnet_connecting", undefined, "Connecting…")}
          </button>
        </div>
      ) : null}
      {error ? (
        <p className="text-xs text-[var(--color-bad)]" role="alert" data-testid="home-tailnet-error">
          {error}
        </p>
      ) : null}
    </>
  );
}
