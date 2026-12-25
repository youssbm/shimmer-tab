<script lang="ts">
    import Toggle from "../ui/Switch.svelte";
    import Select from "../ui/Select.svelte";
    import Input from "../ui/Input.svelte";
    import { t } from "../i18n";
    import { grow } from "../motion";
    import { ENGINES, suggestEndpoint } from "../engines";
    import { grantOrigin, WEB } from "../permissions.svelte";
    import type { Settings } from "../storage.svelte";
    import Row from "../Row.svelte";
    import List from "./List.svelte";
    import Section from "./Section.svelte";
    import PermToggle from "./PermToggle.svelte";

    let { settings = $bindable(), emphasize, oldPage }: { settings: Settings; emphasize: () => void; oldPage: boolean } = $props();

    const engineOptions = [
        { value: "browser", label: t("browser_default") },
        ...Object.entries(ENGINES).map(([value, e]) => ({ value, label: e.name })),
        { value: "custom", label: t("custom") },
    ];

    /** asks to read the engine's suggestions; settles to true where there is nothing to ask for */
    const askSuggest = () => {
        const endpoint = suggestEndpoint(settings.engine);
        return endpoint ? grantOrigin(endpoint) : Promise.resolve(true);
    };
</script>

<Section title={t("search_bar_section")}>
<List>
    {#if oldPage}
        <Toggle bind:checked={settings.searchShown} onchange={emphasize} name={t("show_search_bar")} desc={t("show_search_bar_desc")} />
    {/if}
    {#if !WEB}
        <Toggle bind:checked={settings.focusSearch} onchange={emphasize} name={t("focus_search")} desc={t("focus_search_desc")} />
    {/if}
    <Row name={t("search_engine")}>
        <Select
            label={t("search_engine")}
            value={settings.engine}
            options={engineOptions}
            onchange={(engine) => {
                settings.engine = engine;
                if (settings.suggestions) askSuggest().then((ok) => ok || (settings.suggestions = false));
                emphasize();
            }}
        />
    </Row>
    {#if settings.engine === "custom"}
        <div class="more" transition:grow>
            <Row name={t("custom_engine")} desc={t("custom_engine_url")} stack>
                <Input bind:value={settings.customEngine} label={t("custom_engine")} placeholder="https://example.com/?q=%s" />
            </Row>
        </div>
    {/if}
    {#if !WEB}
        <PermToggle
            bind:checked={settings.suggestions}
            request={askSuggest}
            onchange={emphasize}
            name={t("suggestions")}
            desc={suggestEndpoint(settings.engine) ? t("suggestions_desc") : t("suggestions_pick_engine")}
        />
    {/if}
</List>
</Section>
