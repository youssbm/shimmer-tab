<script lang="ts" generics="T extends string">
    import { Tabs } from "bits-ui";
    import { untrack } from "svelte";

    // The settings tabs: Bits UI's Tabs in shadcn's look, with a pill that slides to the open one.
    type Props = { options: { value: T; label: string }[]; value: T; label: string; onchange?: (value: T) => void };
    let { options, value, label, onchange }: Props = $props();

    let root: HTMLElement | null = $state(null);
    let width = $state(0); // re-measure when the bar resizes
    let fonts = $state(0); // the labels change width when the font arrives
    document.fonts?.ready.then(() => fonts++);
    let pill: { x: number; y: number; w: number; h: number } | null = $state(null);
    let animate = $state(false);

    $effect(() => {
        void width;
        void fonts;
        const at = options.findIndex((o) => o.value === value);
        const el = root?.querySelectorAll<HTMLElement>('[role="tab"]')[at];
        const next = el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : null;
        pill = next;
        // no slide-in on first paint (read without tracking to avoid a loop)
        if (next && !untrack(() => animate)) requestAnimationFrame(() => (animate = true));
    });
</script>

<Tabs.Root bind:value={() => value, (v) => onchange?.(v as T)}>
    <Tabs.List bind:ref={root}>
        {#snippet child({ props })}
            <div {...props} class={["segmented tabs", options.length > 4 && "many"]} aria-label={label} bind:this={root} bind:clientWidth={width}>
                {#if pill}
                    <span class={["indicator", animate && "animate"]} style:transform="translate({pill.x}px, {pill.y}px)" style:width="{pill.w}px" style:height="{pill.h}px" aria-hidden="true"></span>
                {/if}
                {#each options as option (option.value)}
                    <Tabs.Trigger class="ui-tab" value={option.value}>{option.label}</Tabs.Trigger>
                {/each}
            </div>
        {/snippet}
    </Tabs.List>
</Tabs.Root>

<style>
    .segmented {
        position: relative;
        display: flex;
        /* five tabs and long translations take a second row rather than spill */
        flex-wrap: wrap;
        gap: 2px;
        padding: 4px;
        border-radius: 12px;
        background: var(--ui-fill);
        border: 1px solid var(--ui-border);
    }

    .indicator {
        position: absolute;
        top: 0;
        left: 0;
        border-radius: 8px;
        /* clear enough to find at a glance on a dark page; light pages override it below */
        background: color-mix(in srgb, var(--helium-elevated) 24%, var(--panel-surface, var(--background)));
        box-shadow:
            0 0 0 1px var(--ui-border),
            0 1px 3px var(--tooltip-shadow);
    }

    .indicator.animate {
        transition: transform calc(0.25s * var(--motion, 1)) cubic-bezier(0.22, 1, 0.36, 1), width calc(0.25s * var(--motion, 1)) cubic-bezier(0.22, 1, 0.36, 1), height calc(0.25s * var(--motion, 1)) cubic-bezier(0.22, 1, 0.36, 1);
    }

    /* :root outranks Prism's button rules, and `all` drops them */
    :global(:root button.ui-tab) {
        all: unset;
        box-sizing: border-box;
        position: relative;
        flex: 1 1 auto;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 32px;
        padding: 5px 8px;
        border-radius: 8px;
        color: var(--secondary);
        font-size: 13px;
        font-weight: 500;
        line-height: 1.25;
        /* a long translation wraps inside its tab rather than spilling out */
        text-align: center;
        cursor: pointer;
        transition: color calc(0.2s * var(--motion, 1));
    }

    /* five of them share one row */
    .many :global(button.ui-tab.ui-tab) {
        padding-inline: 4px;
        font-size: 12px;
    }

    :global(:root button.ui-tab:hover),
    :global(:root button.ui-tab[data-state="active"]) {
        color: var(--primary);
    }

    :global(:root button.ui-tab:focus-visible) {
        outline: 2px solid var(--ui-ring);
        outline-offset: -2px;
    }

    /* light pages: a white pill lifted off a grey track */
    @media (prefers-color-scheme: light) {
        :global(:root:not([data-dark])) .indicator {
            background: var(--panel-surface, var(--background));
        }
    }

    :global(:root[data-light]) .indicator {
        background: var(--panel-surface, var(--background));
    }

    /* five tabs still fit a row on a phone-narrow sheet */
    @media (max-width: 480px) {
        :global(:root button.ui-tab) {
            padding-inline: 4px;
            font-size: 12px;
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .indicator.animate {
            transition: none;
        }
    }

    :global(:root[data-fx="performance"]) .indicator.animate {
        transition: none;
    }
</style>
