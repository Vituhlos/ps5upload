import { Link } from "react-router";

import { isMacOrLinuxDesktop } from "../lib/platform";
import { isTauriEnv } from "../lib/tauriEnv";
import { navItemOffered, navItemVisible, screensWithin } from "../layout/navItems";
import { useBetaFeaturesStore } from "../state/betaFeatures";
import { useTr } from "../state/lang";

/**
 * Links to the screens that open from this one (NAV_WITHIN): the sidebar leaves them out, so this
 * row is their way in. `all` adds the link to every screen (More), where hidden ones come back.
 */
export function RelatedScreens({ of, all = false, className = "" }: { of: string; all?: boolean; className?: string }) {
  const tr = useTr();
  const beta = useBetaFeaturesStore((s) => s.enabled);
  const where = { inBrowser: !isTauriEnv(), macOrLinux: isMacOrLinuxDesktop() };
  const items = screensWithin(of).filter((i) => navItemVisible(i, beta) && navItemOffered(i, where));
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`} data-testid="related-screens">
      {items.map(({ to, key, fallback, icon: Icon }) => (
        <li key={to}>
          <Link to={to} title={tr(key, undefined, fallback)} className="chip min-h-8 gap-1.5 px-3 text-xs font-medium max-md:min-h-11 pointer-coarse:min-h-[44px]">
            <Icon size={14} aria-hidden className="text-[var(--color-muted)]" />
            <span>{tr(key, undefined, fallback)}</span>
          </Link>
        </li>
      ))}
      {all && (
        <li>
          <Link to="/more" className="chip min-h-8 px-3 text-xs font-medium max-md:min-h-11 pointer-coarse:min-h-[44px]">
            {tr("v5_tab_more_desc", undefined, "All screens")}
          </Link>
        </li>
      )}
    </ul>
  );
}
