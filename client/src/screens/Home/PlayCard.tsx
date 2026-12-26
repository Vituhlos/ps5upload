import { useNavigate } from "react-router";
import { Play as PlayIcon, ScreenShare, X } from "lucide-react";
import { useShallow } from "zustand/react/shallow";

import { hostOf } from "../../lib/addr";
import { useTitleInfo } from "../../lib/useTitleInfo";
import { collectionGames, useCollectionStore } from "../../state/collection";
import { useLangStore, useTr } from "../../state/lang";
import { usePlaySetupMarks } from "../../state/playSetup";
import { formatLastSeen, usePlayTimeStore } from "../../state/playTime";
import { useRemotePlayStore } from "../../state/remotePlay";
import { useRosterStore } from "../../state/roster";
import { COVER_THUMB_PX, CollectionCover } from "../Collection/CollectionCover";
import { bareGame, lastSeenOn, useLastSeenGames } from "../Collection/lastSeenGames";
import { useStreamLaunch } from "../Play/game/streamLaunch";
import { usePlaySetup } from "../Play/setup/usePlaySetup";
import { recentGames } from "./recentGamesFilter";

/** The title last seen playing on `host` (play-time tracking), or null. */
export function lastPlayedOn(lastSeenByHost: Record<string, Record<string, number>>, host: string): string | null {
  const seen = lastSeenByHost[hostOf(host)] ?? {};
  let best: string | null = null;
  for (const [id, t] of Object.entries(seen)) if (!best || t > seen[best]) best = id;
  return best;
}

/**
 * Home's Play card (10.0.0), the first thing on Home: play this console here in one press, carry
 * on with the last game, or get set up. Hidden from Home on request; nothing else on Home needs
 * it.
 */
export function PlayCard() {
  const tr = useTr();
  const navigate = useNavigate();
  const hidden = usePlaySetupMarks((s) => s.homeHidden);
  const setHidden = usePlaySetupMarks((s) => s.setHomeHidden);
  const setup = usePlaySetup({ poll: !hidden });
  const profile = useRosterStore((s) => s.profiles.find((p) => p.host === setup.host) ?? null);
  const { phase, target } = useRemotePlayStore(useShallow((s) => ({ phase: s.phase, target: s.target })));
  const lastSeen = usePlayTimeStore((s) => s.lastSeenByHost);
  const library = useCollectionStore((s) => s.library);
  const lastId = setup.host ? lastPlayedOn(lastSeen, setup.host) : null;
  const lastGame = lastId ? (collectionGames(library).find((g) => g.game_id === lastId) ?? null) : null;
  // A game the Collection doesn't have still has the name the console gave it.
  const installed = useLastSeenGames(!hidden && !!library && !lastGame);
  // The stage's picture: the last game's, or with none played yet a game that is there to play.
  const shown =
    lastGame ??
    (lastId
      ? bareGame(lastId)
      : (recentGames(collectionGames(library), "all", {}, 1)[0] ??
        lastSeenOn(installed, setup.host ?? "").map((g) => bareGame(g.title_id, g.title))[0]));
  const online = useTitleInfo(!hidden && shown && !shown.local_cover && !shown.cover_url ? shown.game_id : null);
  const lang = useLangStore((s) => s.lang);
  if (hidden) return null;

  const streaming = phase !== null && phase !== "ended" && !!target;
  const lastTitle = lastGame?.title || installed.find((g) => g.title_id === lastId)?.title || lastId;
  const lastSeenAt = lastId && setup.host ? lastSeen[hostOf(setup.host)]?.[lastId] : undefined;
  const name = profile?.name || setup.host;
  // Its own art, never its initials.
  const cover = shown?.cover_url ?? online?.coverImageUrl;
  const art = setup.ready && shown && (shown.local_cover || cover) ? { ...shown, cover_url: cover } : null;

  const play = () => {
    // Asked of the Play screen, not started here: its Start has guards (a friend's game this
    // app joined is left first, a payload that blocks the picture is asked about) that a
    // direct start would skip.
    if (profile?.wake_regist_key && profile.wake_rp_key && !streaming) {
      useStreamLaunch.getState().requestStream(profile.host);
    }
    navigate("/play");
  };
  const playGame = () => {
    if (!lastId || !setup.host) return;
    useStreamLaunch.getState().request(setup.host, { titleId: lastId, titleName: lastTitle ?? lastId });
    navigate("/play");
  };

  const { done, total } = setup.progress;
  const heading =
    streaming || !setup.ready || !lastTitle ? tr("play_title", undefined, "Play") : lastTitle;
  const about = streaming
    ? tr("play_home_playing", { name: target?.name || name }, `Playing ${target?.name || name}`)
    : !setup.ready
      ? tr(
          "play_home_pitch",
          undefined,
          "Play your PS5 right here: its screen streamed to this device, played with a controller, the keyboard or touch.",
        )
      : lastId && lastSeenAt
        ? tr("cleanup_plan_played", { when: formatLastSeen(lastSeenAt, undefined, lang) }, "Last played {when}")
        : tr("play_home_ready", { name }, `${name}, here on this device. It wakes the console if it's resting.`);
  return (
    <section
      className="homestage md:flex md:flex-col"
      aria-label={tr("play_title", undefined, "Play")}
      data-testid="home-play"
      data-state={streaming ? "playing" : setup.ready ? "ready" : "setup"}
    >
      <div className={`homestage-wash ${art ? "has-art" : ""}`} aria-hidden>
        {art && <CollectionCover game={art} size={COVER_THUMB_PX} />}
      </div>
      {art && (
        <div className="homestage-art" aria-hidden data-testid="home-play-art">
          <CollectionCover game={art} />
        </div>
      )}
      <button
        type="button"
        className="homestage-alt absolute end-4 top-24 z-10 md:top-[4.25rem] !min-h-9 !min-w-9 [@media(pointer:coarse)]:!min-h-11 [@media(pointer:coarse)]:!min-w-11"
        aria-label={tr("play_home_hide", undefined, "Hide from Home")}
        title={tr("play_home_hide", undefined, "Hide from Home")}
        onClick={() => setHidden(true)}
        data-testid="home-play-hide"
      >
        <X size={15} />
      </button>
      <div
        className={`app-page flex flex-col justify-end !pb-5 ${
          art ? "min-h-[23rem] md:min-h-[19rem] md:flex-1" : "min-h-[18rem] md:min-h-[17rem] md:flex-1"
        }`}
      >
        <h2 className="line-clamp-2 max-w-[16ch] text-[clamp(2rem,5cqi,3.25rem)] leading-[1.02] pb-[0.12em] font-bold tracking-[-0.035em] text-balance [overflow-wrap:anywhere]">
          {heading}
        </h2>
        <p className="mt-1.5 max-w-[44ch] text-[0.875rem] leading-relaxed text-[color-mix(in_srgb,var(--color-text)_78%,transparent)]">{about}</p>

        {streaming ? (
          <div className="mt-5">
            <button type="button" className="homestage-go" onClick={() => navigate("/play")} data-testid="home-play-back">
              <PlayIcon size={17} fill="currentColor" aria-hidden />
              {tr("play_home_back", undefined, "Back to Play")}
            </button>
          </div>
        ) : setup.ready ? (
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            {lastId && (
              <button type="button" className="homestage-go" onClick={playGame} data-testid="home-play-continue">
                <PlayIcon size={17} fill="currentColor" aria-hidden />
                {tr("play_home_continue", undefined, "Continue")}
              </button>
            )}
            {/* The console's own picture, with no game asked for. */}
            <button
              type="button"
              className={lastId ? "homestage-alt !px-5" : "homestage-go"}
              onClick={play}
              data-testid="home-play-start"
            >
              {!lastId && <PlayIcon size={17} fill="currentColor" aria-hidden />}
              {tr("play_title", undefined, "Play")}
            </button>
            <button
              type="button"
              className="homestage-alt"
              aria-label={tr("share_screen_friend", undefined, "Share your screen with a friend")}
              title={tr("share_screen_friend", undefined, "Share your screen with a friend")}
              onClick={() => navigate("/play?share=1")}
              data-testid="home-share-screen"
            >
              <ScreenShare size={18} aria-hidden />
            </button>
          </div>
        ) : (
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button type="button" className="homestage-go" onClick={() => navigate("/play/setup")} data-testid="home-play-setup">
              {tr("play_setup_title", undefined, "Set up Play")}
            </button>
            <span className="flex items-center gap-3 text-xs text-[var(--color-muted)]">
              <span className="block h-1.5 w-28 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--color-text)_16%,transparent)]" aria-hidden>
                <span className="block h-full rounded-full bg-[var(--color-text)]" style={{ width: `${(done / total) * 100}%` }} />
              </span>
              {tr("play_setup_progress", { done, total }, `${done} of ${total} done`)}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
