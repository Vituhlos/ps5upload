import { useLayoutEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { useTr } from "../../state/lang";

/** Search the translated labels and explanations actually offered on this device.
 * Keep controls mounted so filtering never discards drafts or restarts requests. */
export function SettingsGrid({ children, testId }: { children: React.ReactNode; testId: string }) {
  const tr = useTr();
  const grid = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [groups, setGroups] = useState<string[]>([]);
  const [empty, setEmpty] = useState(false);

  useLayoutEffect(() => {
    const root = grid.current!;
    const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    const filter = () => {
      const groups: { heading: HTMLElement; name: string; sections: HTMLElement[] }[] = [];
      for (const child of Array.from(root.children)) {
        if (!(child instanceof HTMLElement)) continue;
        if (child.hasAttribute("data-settings-group")) {
          groups.push({ heading: child, name: child.textContent ?? "", sections: [] });
        } else if (child.hasAttribute("data-settings-section")) {
          groups[groups.length - 1]?.sections.push(child);
        }
      }
      const names = groups.map((group) => group.name);
      setGroups((previous) =>
        previous.length === names.length && names.every((n, i) => previous[i] === n) ? previous : names,
      );
      if (category && !names.includes(category)) setCategory("");

      // Prefer an exact section title over incidental mentions in hints.
      const phrase = terms.join(" ");
      const exact = new Set<HTMLElement>();
      if (phrase) {
        for (const { name, sections } of groups) {
          if (category && name !== category) continue;
          for (const section of sections) {
            if (section.querySelector("h2")?.textContent?.trim().toLocaleLowerCase() === phrase) exact.add(section);
          }
        }
      }
      let found = false;
      for (const { heading, name, sections } of groups) {
        for (const section of sections) {
          const text = phrase ? (name + " " + section.textContent).toLocaleLowerCase() : "";
          const matches = exact.size ? exact.has(section) : terms.every((word) => text.includes(word));
          section.hidden = (!!category && category !== name) || !matches;
        }
        heading.hidden = sections.every((section) => section.hidden);
        if (!heading.hidden) found = true;
      }
      setEmpty(!found && (!!category || !!terms.length));
    };
    filter();
    // Some panels load after the first render, and changing language replaces labels.
    const observer = new MutationObserver(filter);
    observer.observe(root, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [category, query]);

  return (
    <>
      <div className="mb-3 flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search size={16} aria-hidden className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)]" />
          <input
            type="text"
            role="searchbox"
            className="input w-full px-10!"
            aria-label={tr("search", "Search")}
            placeholder={tr("search", "Search")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Escape") setQuery(""); }}
          />
          {query && (
            <button type="button" className="absolute inset-y-0 end-0 grid w-11 place-items-center" aria-label={tr("faq_clear_search", "Clear search")} onClick={() => setQuery("")}>
              <X size={15} aria-hidden />
            </button>
          )}
        </div>
        <select
          className="input w-auto! max-w-[45%] truncate"
          aria-label={tr("viewer_field_category", "Category")}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">{tr("logs_filter_all", "All")}</option>
          {groups.map((name) => <option key={name}>{name}</option>)}
        </select>
      </div>
      {empty && <p role="status" className="py-4 text-center text-sm text-[var(--color-muted)]">{tr("faq_no_matches", "No matches")}</p>}
      <div ref={grid} className="grid w-full gap-3 md:grid-cols-2" data-testid={testId}>
        {children}
      </div>
    </>
  );
}

/** Full-width band heading that visually groups the cards that follow it.
 *  Implemented as a `col-span-full` sibling in the same grid (not a wrapper)
 *  so it forces a new row and the cards under it flow as their own band. */
export function GroupHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 data-settings-group="" className="mt-2 text-lg font-semibold tracking-tight text-[var(--color-text)] md:col-span-2 first:mt-0">
      {children}
    </h2>
  );
}

export function Section({
  title,
  children,
  /** When true, the section spans the full grid width instead of sharing a
   *  row. For settings whose body is tall enough (a warning card, a long
   *  description) that half-width would look cramped. */
  full = false,
  /** A tag after the title ("Experimental"). */
  badge,
  testId,
}: {
  title: string;
  children: React.ReactNode;
  full?: boolean;
  badge?: React.ReactNode;
  testId?: string;
}) {
  return (
    <section
      className={
        "surface-panel !rounded-[var(--radius-card)] flex min-w-0 flex-col p-4 " +
        (full ? "md:col-span-2" : "")
      }
      data-settings-section=""
      data-testid={testId}
    >
      <h2 className="mb-2 flex flex-wrap items-center gap-2 text-sm font-semibold tracking-tight">
        {title}
        {badge}
      </h2>
      {children}
    </section>
  );
}
