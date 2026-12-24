import { normalize, scoreEither } from "./fuzzy";
import { openInternal } from "./open";

// Open tabs, bookmarks and history for the search bar. All of it is read and matched here:
// nothing leaves the browser.

export type Place = {
    kind: "tab" | "bookmark" | "history" | "closed";
    title: string;
    url: string;
    tabId?: number;
    windowId?: number;
    sessionId?: string;
};

const MAX = 7;

export const hasPlaces = () => typeof chrome !== "undefined" && !!chrome.tabs && !!chrome.history && !!chrome.bookmarks;

export const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

// this page and other new tabs are nowhere to go; a bookmarklet can't be opened from here
const skip = (url: string) =>
    url.startsWith(chrome.runtime.getURL("")) || /^((chrome|helium):\/\/(newtab|new-tab-page)|javascript:)/i.test(url);

type Indexed = Place & { t: string; u: string; visits: number };

const index = (place: Place, visits = 0): Indexed => ({
    ...place,
    t: place.title.toLowerCase(),
    u: shortUrl(place.url).toLowerCase(),
    visits,
});

// bookmarks and history are read once, then matched in memory on every keystroke
let stored: Promise<Indexed[]> | null = null;
export const forget = () => void (stored = null);

function bookmarksIn(tree: chrome.bookmarks.BookmarkTreeNode[]): Indexed[] {
    return tree.flatMap((n) => [
        ...(n.url && !skip(n.url) ? [index({ kind: "bookmark", title: n.title || shortUrl(n.url), url: n.url })] : []),
        ...(n.children ? bookmarksIn(n.children) : []),
    ]);
}

async function readStored(): Promise<Indexed[]> {
    const [tree, history] = await Promise.all([
        chrome.bookmarks.getTree(),
        chrome.history.search({ text: "", startTime: 0, maxResults: 5000 }),
    ]);
    const out = bookmarksIn(tree);
    for (const h of history) {
        if (!h.url || skip(h.url)) continue;
        const visits = (h.visitCount ?? 0) + 3 * (h.typedCount ?? 0);
        out.push(index({ kind: "history", title: h.title || shortUrl(h.url), url: h.url }, visits));
    }
    return out;
}

/** open tabs other than this one, the last used first */
async function openTabs(): Promise<Indexed[]> {
    const [all, self] = await Promise.all([chrome.tabs.query({}), chrome.tabs.getCurrent()]);
    return all
        .filter((t) => t.id !== self?.id && !t.incognito && t.url && !skip(t.url))
        .sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))
        .map((t) => index({ kind: "tab", title: t.title || shortUrl(t.url!), url: t.url!, tabId: t.id, windowId: t.windowId }));
}

/** tabs closed lately, restorable with their history */
async function recentlyClosed(): Promise<Indexed[]> {
    if (!chrome.sessions) return [];
    // all the API keeps: closed new tabs and windows are in there too
    const sessions = await chrome.sessions.getRecentlyClosed();
    return sessions.flatMap(({ tab }) =>
        tab?.sessionId && /^https?:/.test(tab.url ?? "")
            ? [index({ kind: "closed", title: tab.title || shortUrl(tab.url!), url: tab.url!, sessionId: tab.sessionId })]
            : [],
    );
}

/** reads bookmarks and history ahead, so the first keystroke doesn't wait for them */
export const warm = () => void (stored ??= readStored()).catch(forget);

const uniqueUrls = <T extends Place>(list: T[]) => [...new Map(list.map((p) => [p.url, p])).values()];

const TABS = 4;
const BOOKMARKS = 3;
const CLOSED = 2;

/** what the command panel lists before anything is typed: tabs, the bookmarks visited most, closed tabs */
export async function homePlaces(): Promise<Place[]> {
    // only the latest history, to order the bookmarks: reading all of it takes most of a second
    const [tabs, tree, latest, closed] = await Promise.all([
        openTabs(),
        chrome.bookmarks.getTree(),
        chrome.history.search({ text: "", startTime: 0, maxResults: 500 }),
        recentlyClosed(),
    ]);
    const taken = new Set(tabs.map((t) => t.url));
    const visits = new Map(latest.map((h) => [h.url, (h.visitCount ?? 0) + 3 * (h.typedCount ?? 0)]));
    const bookmarks = uniqueUrls(bookmarksIn(tree).filter((p) => !taken.has(p.url)))
        .sort((a, b) => (visits.get(b.url) ?? 0) - (visits.get(a.url) ?? 0))
        .slice(0, BOOKMARKS);
    for (const b of bookmarks) taken.add(b.url);
    const reopen = uniqueUrls(closed.filter((c) => !taken.has(c.url))).slice(0, CLOSED);
    // the rows a short group leaves over go to the open tabs
    const spare = BOOKMARKS - bookmarks.length + (CLOSED - reopen.length);
    return [...tabs.slice(0, TABS + spare), ...bookmarks, ...reopen];
}

/** `pick`: the first match is close enough that Enter should take it rather than search */
export async function findPlaces(text: string): Promise<{ places: Place[]; pick: boolean }> {
    const q = normalize(text);
    if (!q) return { places: (await openTabs()).slice(0, MAX), pick: false };

    const [tabs, rest] = await Promise.all([openTabs(), (stored ??= readStored())]);
    const byUrl = new Map<string, { place: Indexed; score: number; strong: boolean }>();
    // tabs come first, so a page that is open stays "switch to tab"
    for (const place of [...tabs, ...rest]) {
        const match = scoreEither(q, place.t, place.u);
        if (!match) continue;
        const score =
            place.kind === "tab"
                ? match * 1.1
                : place.kind === "bookmark"
                  ? match * 1.05
                  : match + Math.min(0.15, Math.log2(1 + place.visits) * 0.02);
        // a history title alone doesn't take Enter from the search, an address does
        const strong = q.length >= 2 && (place.u.startsWith(q) || (place.kind !== "history" && place.t.startsWith(q)));
        const seen = byUrl.get(place.url);
        if (!seen) byUrl.set(place.url, { place, score, strong });
        else {
            seen.score = Math.max(seen.score, score);
            seen.strong ||= strong;
        }
    }
    const ranked = [...byUrl.values()].sort((a, b) => b.score - a.score).slice(0, MAX);
    return { places: ranked.map((r) => r.place), pick: !!ranked[0]?.strong };
}

/** switches to an open tab (and drops this new one), or opens the page here */
export async function goTo(place: Place) {
    if (place.sessionId) {
        try {
            const self = await chrome.tabs.getCurrent();
            await chrome.sessions.restore(place.sessionId);
            if (self?.id) await chrome.tabs.remove(self.id);
            return;
        } catch {
            // already restored from elsewhere: open its page instead
        }
    }
    if (place.tabId !== undefined) {
        try {
            const self = await chrome.tabs.getCurrent();
            await chrome.tabs.update(place.tabId, { active: true });
            if (place.windowId !== undefined) await chrome.windows.update(place.windowId, { focused: true });
            if (self?.id) await chrome.tabs.remove(self.id);
            return;
        } catch {
            // the tab was closed since it was listed: open its page instead
        }
    }
    if (!openInternal(place.url)) location.href = place.url;
}
