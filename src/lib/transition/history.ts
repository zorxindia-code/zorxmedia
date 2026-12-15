/** Scroll positions per history entry, keyed by the Navigation API. */
type Entry = { key: string };
type Nav = EventTarget & { currentEntry: Entry | null };
type EntryChange = Event & { navigationType: string | null; from: Entry };

const STORE = "zx:scroll";
const nav = () => (window as unknown as { navigation?: Nav }).navigation;
let positions = new Map<string, number>();
let y = 0;

export const positionStore = {
  get supported() {
    return !!nav();
  },
  /** Last settled position; unlike window.scrollY, safe to read in popstate. */
  get y() {
    return y;
  },
  remember() {
    const key = nav()?.currentEntry?.key;
    y = window.scrollY;
    if (key) positions.set(key, y);
  },
  recall() {
    return positions.get(nav()?.currentEntry?.key ?? "") ?? 0;
  },
  attach() {
    try {
      positions = new Map(JSON.parse(sessionStorage.getItem(STORE) ?? "[]"));
    } catch {}
    const onScroll = () => (y = window.scrollY);
    const onChange = (e: Event) => {
      const change = e as EntryChange;
      if (change.navigationType === "traverse") positions.set(change.from.key, y);
    };
    // Let the browser restore reloads itself; we handle in-app moves.
    const onHide = () => {
      positionStore.remember();
      history.scrollRestoration = "auto";
      try {
        sessionStorage.setItem("zx:at", `${location.pathname}|${Math.round(y)}`); // read before first paint, in the layout
        sessionStorage.setItem(STORE, JSON.stringify([...positions].slice(-50)));
      } catch {}
    };
    const onShow = () => nav() && (history.scrollRestoration = "manual");
    onScroll();
    onShow();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", onHide);
    window.addEventListener("pageshow", onShow);
    nav()?.addEventListener("currententrychange", onChange);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("pageshow", onShow);
      nav()?.removeEventListener("currententrychange", onChange);
    };
  },
};
