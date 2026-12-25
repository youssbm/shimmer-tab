<script lang="ts">
    import { Button } from "bits-ui";
    import type { Snippet } from "svelte";

    // With `href` it is a link that looks like a button, opening in a new tab.
    type Props = { href?: string; danger?: boolean; small?: boolean; onclick?: () => void; children: Snippet };
    let { href, danger = false, small = false, onclick, children }: Props = $props();
</script>

<Button.Root
    class={`ui-button${danger ? " danger" : ""}${small ? " small" : ""}`}
    {href}
    target={href ? "_blank" : undefined}
    rel={href ? "noopener noreferrer" : undefined}
    {onclick}
>
    {@render children()}
</Button.Root>
