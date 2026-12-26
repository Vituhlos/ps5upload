import { useLayoutEffect, type RefObject } from "react";

/** Marks the screen `page` is on as one whose picture runs under the row over it (`data-stage`),
 *  and as scrolled once something is under that row, which then gets a ground (index.css). */
export function useStageScreen(page: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const screen = page.current?.closest<HTMLElement>("[data-screen]");
    if (!screen) return;
    const mark = () => screen.toggleAttribute("data-scrolled", screen.scrollTop > 8);
    screen.toggleAttribute("data-stage", true);
    mark();
    screen.addEventListener("scroll", mark, { passive: true });
    return () => screen.removeEventListener("scroll", mark);
  }, [page]);
}
