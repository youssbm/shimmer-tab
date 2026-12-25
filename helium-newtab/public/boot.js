// Runs before the app's script and styles, so as little time as possible passes between Ctrl+T
// and a page that takes keys. A classic script on purpose: a module would wait for the whole app.
(() => {
    // Chromium focuses the address bar on a new tab, and a page cannot take that focus back.
    // A tab the extension opens itself gives the focus to the page, so with the option on the
    // new tab is swapped for one of those, marked with this query.
    const MARK = "?focus";

    if (location.search === MARK) {
        // Ctrl+V pressed before this page could take it went to the address bar, or nowhere. The V
        // is often let go after, so a release with no press seen means that paste was missed.
        let pressed = false;
        const isV = (e) => e.key.toLowerCase() === "v";
        addEventListener("keydown", (e) => isV(e) && (pressed = true), true);
        addEventListener("keyup", (e) => {
            if (!isV(e) || pressed || !e.ctrlKey || performance.now() > 1000) return;
            pressed = true;
            if (!window.takeEarlyKeys) return void document.execCommand("paste");
            // the app is not up yet, so there is nothing to paste into: borrow a field (the text
            // arrives at the "paste" listener below)
            const box = document.documentElement.appendChild(document.createElement("textarea"));
            box.focus();
            document.execCommand("paste");
            box.remove();
        }, true);

        // what is pasted or typed before the search bar exists; the app takes it over (focus.ts)
        const early = { text: "", enter: false };
        const paste = (e) => {
            e.preventDefault();
            early.text += (e.clipboardData?.getData("text/plain") ?? "").replace(/[\r\n]+$/, "").replace(/[\r\n]+/g, " ");
        };
        const key = (e) => {
            // AltGr types characters, and reads as Ctrl+Alt
            const shortcut = (e.ctrlKey || e.metaKey || e.altKey) && !e.getModifierState("AltGraph");
            if (shortcut || e.isComposing) return;
            if (e.key.length === 1) early.text += e.key;
            else if (e.key === "Backspace") early.text = early.text.slice(0, -1);
            else if (e.key === "Enter") early.enter = true;
            else return;
            e.preventDefault();
        };
        addEventListener("paste", paste);
        addEventListener("keydown", key);
        window.takeEarlyKeys = () => {
            removeEventListener("paste", paste);
            removeEventListener("keydown", key);
            delete window.takeEarlyKeys;
            return early;
        };
        return;
    }

    // only a fresh tab: going Back to the new tab page must not throw away the forward history
    if (typeof chrome === "undefined" || !chrome.tabs || !chrome.runtime?.id || history.length > 1) return;
    try {
        if (JSON.parse(localStorage.getItem("settings-mirror"))?.focusSearch === false) return;
    } catch {}

    // this tab is on its way out: load nothing else (main.ts checks the flag too)
    window.swapping = true;
    window.stop();
    chrome.tabs.getCurrent((tab) => {
        if (!tab?.id) return;
        const { id, windowId, index, active, pinned, groupId } = tab;
        const url = chrome.runtime.getURL(`index.html${MARK}${location.hash}`);
        chrome.tabs.create({ url, windowId, index, active, pinned }, (created) => {
            if (chrome.runtime.lastError || !created?.id) return;
            if (groupId > -1) chrome.tabs.group({ groupId, tabIds: created.id });
            chrome.tabs.remove(id);
        });
    });
})();
