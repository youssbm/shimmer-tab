<script lang="ts" generics="T extends string">
    import { RadioGroup } from "bits-ui";

    // One of a few, side by side; the chosen one is filled (ui.css).
    type Props = { options: { value: T; label: string }[]; value: T; label: string; onchange?: (value: T) => void };
    let { options, value = $bindable(), label, onchange }: Props = $props();

    function set(next: string) {
        if (next === value) return;
        value = next as T;
        onchange?.(value);
    }
</script>

<RadioGroup.Root class="ui-choice" orientation="horizontal" aria-label={label} bind:value={() => value, set}>
    {#each options as option (option.value)}
        <RadioGroup.Item class="ui-choice-item" value={option.value}>{option.label}</RadioGroup.Item>
    {/each}
</RadioGroup.Root>
