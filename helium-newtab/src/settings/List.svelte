<script lang="ts">
    import type { Snippet } from "svelte";
    import { pop } from "../motion";

    /** pops in and out with the option that reveals it */
    let { animate = false, children }: { animate?: boolean; children: Snippet } = $props();
</script>

<div class="list" transition:pop|global={animate ? { from: 0.96, duration: 150 } : { duration: 0 }}>
    {@render children()}
</div>

<style>
    .list {
        flex: none;
        overflow: hidden;
        border: 1px solid var(--ui-border);
        border-radius: 12px;
    }

    /* options that open up under another one sit in a .more group (motion.ts grow) */
    .list,
    .list :global(.more) {
        display: flex;
        flex-direction: column;
    }

    /* a line above every row; the first one's is clipped away by the card */
    .list > :global(:not(.more)),
    .list :global(.more > :not(.more)) {
        box-shadow: 0 -1px 0 var(--ui-border);
    }

    .list :global(h4) {
        margin: 0;
        font-size: 14px;
        font-weight: 500;
    }

    .list :global(p) {
        margin: 0;
        color: var(--secondary);
        font-size: 12.5px;
        line-height: 1.45;
    }

    .list :global(.toggle-button),
    .list :global(.row) {
        --row-height: 52px;
        --row-padding: 11px 14px 11px 16px;
        min-height: 52px;
    }
</style>
