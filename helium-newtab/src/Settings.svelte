<script lang="ts">
    import { t } from "./i18n";
    import { Text } from "@imput/helium-prism";
    import { fade } from "svelte/transition";
    import type { Settings } from "./storage.svelte";
    import type { Weather, WeatherProblem } from "./weather";
    import "./settings/settings.css";
    import "./ui/ui.css";
    import Segmented from "./Segmented.svelte";
    import { ms, pop } from "./motion";
    import { WEB } from "./permissions.svelte";
    import LookTab from "./settings/LookTab.svelte";
    import DataTab from "./settings/DataTab.svelte";
    import SearchTab from "./settings/SearchTab.svelte";
    import ShortcutsTab from "./settings/ShortcutsTab.svelte";
    import WidgetsTab from "./settings/WidgetsTab.svelte";

    type Props = {
        settings: Settings;
        themeSource: "policy" | "own" | "no-access" | "no-policy" | null;
        weatherIssue?: WeatherProblem;
        weatherBusy?: boolean;
        /** the current location in use, with the city on Auto */
        found?: Weather | null;
        onrelocate?: () => void;
        emphasize: () => void;
        glass?: boolean;
        onclose: () => void;
        onaddshortcuts: () => void;
        replayIntro?: () => void;
    };

    let {
        settings = $bindable(),
        themeSource,
        weatherIssue = null,
        weatherBusy = false,
        found = null,
        onrelocate,
        emphasize,
        glass = false,
        onclose,
        onaddshortcuts,
        replayIntro,
    }: Props = $props();

    type Tab = "search" | "look" | "widgets" | "shortcuts" | "data";

    // the command panel stands in for the logo and shortcut rows: their settings only show without it
    const oldPage = $derived(WEB || !settings.panel);

    const tabs: { value: Tab; label: string }[] = $derived([
        { value: "search", label: t("search") },
        { value: "look", label: t("appearance") },
        { value: "widgets", label: t("clock_weather") },
        ...(oldPage ? [{ value: "shortcuts" as const, label: t("shortcuts") }] : []),
        { value: "data", label: t("about") },
    ]);

    let chosen: Tab = $state(
        (() => {
            try {
                const fromHash = location.hash.match(/^#settings-(\w+)/)?.[1];
                return ((fromHash ?? localStorage.getItem("settings-tab")) as Tab) || "search";
            } catch {
                return "search";
            }
        })(),
    );
    // a remembered tab that isn't offered now (Shortcuts, with the panel on) opens the first one
    const tab = $derived(tabs.some((x) => x.value === chosen) ? chosen : "search");

    $effect(() => {
        try {
            localStorage.setItem("settings-tab", chosen);
        } catch {}
    });

    let panel: HTMLElement | undefined = $state();

    function onPointerDown(e: PointerEvent) {
        const target = e.target as Element | null;
        if (panel && target && !panel.contains(target) && !target.closest(".corner, .undo-toast, .ui-menu")) onclose();
    }
</script>

<svelte:window
    onkeydown={(e) => e.key === "Escape" && !e.defaultPrevented && onclose()}
    onpointerdown={onPointerDown}
/>

<aside
    bind:this={panel}
    class={["panel", glass && "glass"]}
    aria-label={t("settings")}
    transition:pop|global
>
    <header>
        <Text variant="subheading">{t("settings")}</Text>
        <span class="badge">BEN</span>
        <button type="button" class="close" aria-label={t("close")} title={t("close")} onclick={onclose}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6l-12 12M6 6l12 12" /></svg>
        </button>
    </header>

    <div class="switcher">
        <Segmented label={t("settings_section")} options={tabs} value={tab} onchange={(value) => (chosen = value)} />
    </div>

    <div class="body" role="tabpanel">
        {#key tab}
        <div class="pane" in:fade={{ duration: ms(140) }}>
        {#if tab === "look"}
            <LookTab bind:settings {themeSource} {emphasize} {replayIntro} {oldPage} />
        {:else if tab === "shortcuts"}
            <ShortcutsTab bind:settings {emphasize} {onclose} {onaddshortcuts} />
        {:else if tab === "widgets"}
            <WidgetsTab bind:settings {emphasize} {weatherIssue} {weatherBusy} {found} {onrelocate} />
        {:else if tab === "data"}
            <DataTab bind:settings {emphasize} />
        {:else}
            <SearchTab bind:settings {emphasize} {oldPage} />
        {/if}
        </div>
        {/key}
    </div>
</aside>

<style>
    /* a full-height sheet on the right: the page stays in view while you change it */
    .panel {
        position: fixed;
        top: 16px;
        right: 16px;
        bottom: 68px;
        z-index: 4;
        display: flex;
        flex-direction: column;
        width: min(calc(100vw - 32px), 440px);
        overflow: hidden;
        border-radius: 18px;
        background: var(--panel-surface, var(--background));
        outline: 1.5px solid var(--helium-elevated-10);
        outline-offset: -1.5px;
        box-shadow: 4px 4px 32px 0 var(--tooltip-shadow);
        transform-origin: bottom right;
    }

    /* the glass goes on the panel itself; per-child backdrop filters escape rounded clips */
    .panel.glass {
        background: color-mix(in srgb, var(--background) 80%, transparent);
        backdrop-filter: var(--glass-filter) blur(12px);
    }

    :global(:root[data-fx="performance"]) .panel.glass {
        background: color-mix(in srgb, var(--background) 92%, transparent);
        backdrop-filter: none;
    }

    header {
        display: flex;
        align-items: center;
        gap: var(--gap-2);
        padding: var(--gap-3) var(--gap-3) var(--gap-2) var(--gap-4);
        flex: none;
    }

    header :global(h4) {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
    }

    .badge {
        padding: 2px 8px;
        border-radius: 7px;
        background: var(--helium-elevated-10);
        color: var(--secondary);
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.08em;
    }

    .close {
        border: none;
        background: none;
        color: var(--secondary);
        font: inherit;
        cursor: pointer;
    }

    .close {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        margin-left: auto;
        padding: 0;
        border-radius: 9px;
    }

    /* the same side edges as the rows below */
    .switcher {
        flex: none;
        padding: 0 var(--gap-4) var(--gap-3);
        border-bottom: 1px solid var(--helium-elevated-10);
    }

    .close:hover {
        background: var(--helium-elevated-7);
        color: var(--primary);
    }

    .close:focus-visible {
        outline: 2px solid var(--primary);
        outline-offset: -2px;
    }

    .body {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
    }

    .pane {
        display: flex;
        flex-direction: column;
        gap: var(--gap-4);
        padding: var(--gap-3) var(--gap-4) var(--gap-4);
    }

    /* four small choices still fit a row on a phone-narrow sheet */
    @media (max-width: 400px) {
        .switcher {
            padding-inline: var(--gap-2);
        }

        .body :global(button.ui-choice-item) {
            padding-inline: 6px;
        }
    }
</style>
