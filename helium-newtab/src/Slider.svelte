<script lang="ts" generics="T extends string">
    import { Slider } from "bits-ui";
    import type { Snippet } from "svelte";

    // A stepped slider over a few named stops (Settings → Look → Effects): Bits UI's Slider in
    // shadcn's look (ui/ui.css). The thumb carries keyboard and screen reader support; the stop
    // names under it are click targets.
    type Props = {
        options: { value: T; label: string; desc?: string }[];
        value: T;
        label: string;
        /** a visible heading above the slider */
        name?: string;
        /** a control at the end of the heading line */
        action?: Snippet;
        onchange?: (value: T) => void;
    };

    let { options, value = $bindable(), label, name, action, onchange }: Props = $props();

    const index = $derived(Math.max(0, options.findIndex((o) => o.value === value)));
    const max = $derived(options.length - 1);
    const desc = $derived(options[index]?.desc);

    function set(i: number) {
        const next = options[i]?.value;
        if (next === undefined || next === value) return;
        value = next;
        onchange?.(next);
    }
</script>

<div class="slider">
    {#if name || action}
        <div class="head">
            {#if name}<span class="name">{name}</span>{/if}
            {@render action?.()}
        </div>
    {/if}
    <Slider.Root type="single" class="ui-slider" min={0} {max} step={1} bind:value={() => index, set}>
        <span class="ui-slider-track"><Slider.Range class="ui-slider-range" /></span>
        <Slider.Thumb index={0} class="ui-slider-thumb" aria-label={label} aria-valuetext={options[index]?.label} />
    </Slider.Root>
    <div class="labels" aria-hidden="true">
        {#each options as option, i (option.value)}
            <button
                type="button"
                tabindex="-1"
                class={[i === index && "active"]}
                style:--at={max ? i / max : 0}
                onclick={() => set(i)}
            >
                {option.label}
            </button>
        {/each}
    </div>
    {#if desc}
        <p class="desc" aria-live="polite">{desc}</p>
    {/if}
</div>

<style>
    .slider {
        display: flex;
        flex-direction: column;
        gap: var(--gap-1);
        padding: 14px 16px 12px;
    }

    /* each name sits under its stop: the thumb's center runs 9px in from either end */
    .labels {
        position: relative;
        height: 24px;
    }

    .labels button {
        all: unset;
        position: absolute;
        top: 0;
        left: calc(9px + (100% - 18px) * var(--at));
        translate: -50%;
        white-space: nowrap;
        padding: 4px 6px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 12px;
        color: var(--tertiary);
        transition: color calc(0.2s * var(--motion, 1));
    }

    /* the end names line up with the track ends (their text, not their padding) */
    .labels button:first-child {
        left: -6px;
        translate: none;
    }

    .labels button:last-child {
        left: auto;
        right: -6px;
        translate: none;
    }

    .labels button:hover {
        color: var(--secondary);
    }

    .labels button.active {
        color: var(--primary);
    }

    .desc {
        margin: 0;
        font-size: 13px;
        color: var(--secondary);
    }

    .head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--gap-1) var(--gap-2);
    }

    .name {
        font-size: 14px;
        font-weight: 500;
        color: var(--primary);
    }
</style>
