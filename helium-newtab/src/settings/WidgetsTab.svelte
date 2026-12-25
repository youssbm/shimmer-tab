<script lang="ts">
    import Toggle from "../ui/Switch.svelte";
    import Choice from "../ui/Choice.svelte";
    import Input from "../ui/Input.svelte";
    import Button from "../ui/Button.svelte";
    import { t } from "../i18n";
    import { grow } from "../motion";
    import type { Settings } from "../storage.svelte";
    import type { Weather, WeatherProblem } from "../weather";
    import { pop } from "../motion";
    import Row from "../Row.svelte";
    import List from "./List.svelte";
    import Section from "./Section.svelte";

    type Props = {
        settings: Settings;
        emphasize: () => void;
        weatherIssue?: WeatherProblem;
        weatherBusy?: boolean;
        found?: Weather | null;
        onrelocate?: () => void;
    };
    let { settings = $bindable(), emphasize, weatherIssue = null, weatherBusy = false, found = null, onrelocate }: Props = $props();

    const sources = { device: "location_from_device", network: "location_from_network", zone: "location_from_zone" } as const;
    // with the widget and the weather wallpaper both off nothing is looked up
    const spot = $derived(settings.weatherAuto ? found : null);
</script>

<Section title={t("clock")}>
<List>
    <Toggle bind:checked={settings.clock} onchange={emphasize} name={t("date_and_time")} />
    {#if settings.clock}
        <div class="more" transition:grow>
            <Row name={t("format")}>
                <Choice
                    options={[
                        { value: "24", label: t("24h") },
                        { value: "12", label: t("12h") },
                    ]}
                    value={settings.hour12 ? "12" : "24"}
                    label={t("clock_format")}
                    onchange={(v) => {
                        settings.hour12 = v === "12";
                        emphasize();
                    }}
                />
            </Row>
            <Toggle bind:checked={settings.seconds} onchange={emphasize} name={t("seconds")} />
        </div>
    {/if}
</List>
</Section>

<Section title={t("weather")}>
<List>
    <Toggle bind:checked={settings.weather} onchange={emphasize} name={t("weather")} desc={t("next_to_the_clock")} />
    {#if settings.weather || settings.background === "weather"}
        <div class="more" transition:grow>
            <Row name={t("location")} desc={settings.weatherAuto ? t("location_privacy") : undefined}>
                <Choice
                    options={[
                        { value: "auto", label: t("auto") },
                        { value: "city", label: t("city") },
                    ]}
                    value={settings.weatherAuto ? "auto" : "city"}
                    label={t("location")}
                    onchange={(v) => {
                        settings.weatherAuto = v === "auto";
                        emphasize();
                    }}
                />
            </Row>
            {#if settings.weatherAuto}
                <div class="more" transition:grow>
                    <Row
                        name={spot
                            ? [spot.place || t("current_location"), spot.country].filter(Boolean).join(", ")
                            : t(weatherBusy ? "locating" : "location_unknown")}
                        desc={spot?.source ? t(sources[spot.source]) : undefined}
                    >
                        <Button small onclick={() => onrelocate?.()}>{t(weatherBusy ? "locating" : "update_location")}</Button>
                    </Row>
                </div>
            {:else}
                <div class="more" transition:grow>
                    <Row name={t("city")}>
                        <Input bind:value={settings.city} label={t("city")} placeholder={t("berlin")} />
                    </Row>
                </div>
            {/if}
            {#if settings.weather}
                <div class="more" transition:grow>
                    <Row name={t("units")}>
                        <Choice
                            options={[
                                { value: "c", label: t("c") },
                                { value: "f", label: t("f") },
                            ]}
                            value={settings.fahrenheit ? "f" : "c"}
                            label={t("temperature_unit")}
                            onchange={(v) => {
                                settings.fahrenheit = v === "f";
                                emphasize();
                            }}
                        />
                    </Row>
                </div>
            {/if}
        </div>
    {/if}
</List>
</Section>
{#if settings.weather && (settings.weatherAuto || settings.city.trim()) && weatherIssue}
    <p class="s-note" transition:pop={{ from: 0.96, duration: 150 }}>
        {t(weatherIssue === "city" ? "weather_city_not_found" : "weather_offline")}
    </p>
{/if}
