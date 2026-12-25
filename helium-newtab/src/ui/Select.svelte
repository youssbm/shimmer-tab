<script lang="ts">
    import { Select } from "bits-ui";

    // The list opens in <body>, so the settings window can't clip it (Settings.svelte knows it by .ui-menu).
    type Props = { options: readonly { value: string; label: string }[]; value: string; label: string; onchange?: (value: string) => void };
    let { options, value = $bindable(), label, onchange }: Props = $props();

    const chosen = $derived(options.find((o) => o.value === value)?.label ?? value);

    function set(next: string) {
        if (!next || next === value) return;
        value = next;
        onchange?.(next);
    }
</script>

<Select.Root type="single" items={[...options]} bind:value={() => value, set}>
    <Select.Trigger class="ui-field ui-select" aria-label={label}>
        <span>{chosen}</span>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6l6 -6" /></svg>
    </Select.Trigger>
    <Select.Portal>
        <Select.Content class="ui-menu" sideOffset={6} align="end" collisionPadding={12}>
            <Select.Viewport>
                {#each options as option (option.value)}
                    <Select.Item class="ui-option" value={option.value} label={option.label}>
                        {#snippet children({ selected })}
                            <span>{option.label}</span>
                            {#if selected}
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5l9 -10" /></svg>
                            {/if}
                        {/snippet}
                    </Select.Item>
                {/each}
            </Select.Viewport>
        </Select.Content>
    </Select.Portal>
</Select.Root>
