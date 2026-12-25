// The tab swap that gives the page the focus happens in public/boot.js, before the app loads.
declare global {
    interface Window {
        swapping?: boolean;
        takeEarlyKeys?: () => { text: string; enter: boolean };
    }
}

/** this page is the replacement tab: it should put the cursor in the search bar */
export const focusRequested = location.search === "?focus";
