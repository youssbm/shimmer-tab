<script lang="ts">
    import { Switch } from "bits-ui";

    // A settings row with a switch; the whole row is its label, so it all clicks (ui.css).
    type Props = { checked?: boolean; name: string; desc?: string; onchange?: (checked: boolean) => void };
    let { checked = $bindable(false), name, desc, onchange }: Props = $props();

    const id = $props.id();

    function set(on: boolean) {
        checked = on;
        onchange?.(on);
    }
</script>

<label class="toggle-button">
    <span class="toggle-text">
        <h4 id="{id}-name">{name}</h4>
        {#if desc}<p id="{id}-desc">{desc}</p>{/if}
    </span>
    <Switch.Root class="ui-switch" aria-labelledby="{id}-name" aria-describedby={desc ? `${id}-desc` : undefined} bind:checked={() => checked, set}>
        <Switch.Thumb class="ui-switch-thumb" />
    </Switch.Root>
</label>
