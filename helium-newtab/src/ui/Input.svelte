<script lang="ts">
    // shadcn's Input is a plain input with its look (ui.css)
    type Props = { value: string; label: string; placeholder?: string };
    let { value = $bindable(), label, placeholder }: Props = $props();
</script>

<input class="ui-field ui-input" type="text" bind:value aria-label={label} {placeholder} spellcheck="false" autocomplete="off" />
