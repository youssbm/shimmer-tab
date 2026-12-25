import { t } from "./i18n";
import { geocode, locate, placeStamp, type Source } from "./location";
// Current weather from Open-Meteo (no key), for a typed city or the current location.
export type Weather = {
    temp: number;
    code: number;
    day: boolean;
    /** local hour at the place, 0..24 */
    hour?: number;
    /** empty when the current location has no name */
    place: string;
    country?: string;
    /** how the current location was found (Auto only) */
    source?: Source;
    feels?: number;
    humidity?: number;
    wind?: number;
    high?: number;
    low?: number;
    rain?: number;
    unit: "C" | "F";
};

const CACHE = "weather3";
const MAX_AGE = 15 * 60 * 1000;
// after a try that fails, leave Open-Meteo alone for a bit (reloads, flaky networks)
const ATTEMPT = "weather-try";
const BACKOFF = 60 * 1000;

/** why the last fetch for a city came back empty; shown under the city in the settings */
export type WeatherProblem = "city" | "offline" | null;
/** the city setting, or Auto */
export type Where = { auto: boolean; city: string };
let problem: WeatherProblem = null;
export const weatherProblem = () => problem;

function failed(key: string, why: Exclude<WeatherProblem, null>) {
    problem = why;
    try {
        localStorage.setItem(ATTEMPT, JSON.stringify({ key, at: Date.now(), problem: why }));
    } catch {}
}

// Open-Meteo's `current.time` is the place's own clock ("2026-10-26T08:15")
const hourOf = (time: unknown) => {
    const m = typeof time === "string" ? /T(\d\d):(\d\d)/.exec(time) : null;
    return m ? Number(m[1]) + Number(m[2]) / 60 : undefined;
};

// "|auto" can't be a city: the key of a typed one never holds a bar
const keyOf = (where: Where, fahrenheit: boolean) =>
    `${where.auto ? "|auto" : where.city.trim().toLowerCase()}|${fahrenheit}`;

/** Last fetched weather for these settings, even if stale; for the first frame. */
export function peekWeather(where: Where, fahrenheit: boolean): Weather | null {
    try {
        const cached = JSON.parse(localStorage.getItem(CACHE) ?? "null");
        return cached?.key === keyOf(where, fahrenheit) ? cached.weather : null;
    } catch {
        return null;
    }
}

/** `moved` (Auto) is called when a better location turns up after this has answered. */
export async function getWeather(
    where: Where,
    fahrenheit: boolean,
    force = false,
    moved?: () => void,
): Promise<Weather | null> {
    const key = keyOf(where, fahrenheit);
    const stale = peekWeather(where, fahrenheit);
    try {
        const cached = JSON.parse(localStorage.getItem(CACHE) ?? "null");
        const current = !where.auto || cached?.stamp === placeStamp();
        if (!force && current && cached?.key === key && Date.now() - cached.at < MAX_AGE)
            return (problem = null), cached.weather;
    } catch {}

    problem = null;
    if (!where.auto && !where.city.trim()) return null;
    try {
        // per city, so typing a new one is never held back; only a failure waits, so a second
        // tab opened while the first is still asking gets the weather too
        const last = JSON.parse(localStorage.getItem(ATTEMPT) ?? "null");
        if (!force && last?.key === key && last.problem && Date.now() - last.at < BACKOFF)
            return (problem = last.problem), stale;
    } catch {}

    try {
        const spot = where.auto ? await locate(force, moved) : null;
        const place = where.auto ? spot : await geocode(where.city.trim());
        if (!place) return failed(key, where.auto ? "offline" : "city"), where.auto ? stale : null;
        const url = new URL("https://api.open-meteo.com/v1/forecast");
        url.searchParams.set("latitude", place.lat.toFixed(2));
        url.searchParams.set("longitude", place.lon.toFixed(2));
        url.searchParams.set(
            "current",
            "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day",
        );
        url.searchParams.set(
            "daily",
            "temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        );
        url.searchParams.set("forecast_days", "1");
        url.searchParams.set("timezone", "auto");
        if (fahrenheit) {
            url.searchParams.set("temperature_unit", "fahrenheit");
            url.searchParams.set("wind_speed_unit", "mph");
        }
        const data = await (await fetch(url, { signal: AbortSignal.timeout(8000) })).json();
        const { current, daily } = data;
        const round = (n: unknown) => (typeof n === "number" ? Math.round(n) : undefined);
        const weather: Weather = {
            temp: Math.round(current.temperature_2m),
            code: current.weather_code,
            day: current.is_day === 1,
            hour: hourOf(current.time),
            place: place.name,
            country: place.country,
            source: spot?.source,
            feels: round(current.apparent_temperature),
            humidity: round(current.relative_humidity_2m),
            wind: round(current.wind_speed_10m),
            high: round(daily?.temperature_2m_max?.[0]),
            low: round(daily?.temperature_2m_min?.[0]),
            rain: round(daily?.precipitation_probability_max?.[0]),
            unit: fahrenheit ? "F" : "C",
        };
        try {
            const stamp = where.auto ? placeStamp() : undefined;
            localStorage.setItem(CACHE, JSON.stringify({ key, at: Date.now(), stamp, weather }));
            localStorage.removeItem(ATTEMPT);
        } catch {}
        return weather;
    } catch {
        failed(key, "offline");
        return stale;
    }
}

/** WMO weather code → icon kind and label */
export function describe(code: number): { kind: string; label: string } {
    if (code === 0) return { kind: "clear", label: t("weather_clear") };
    if (code <= 2) return { kind: "partly", label: t("weather_partly_cloudy") };
    if (code === 3) return { kind: "cloud", label: t("weather_overcast") };
    if (code <= 48) return { kind: "fog", label: t("weather_fog") };
    if (code <= 57) return { kind: "rain", label: t("weather_drizzle") };
    if (code <= 67) return { kind: "rain", label: t("weather_rain") };
    if (code <= 77) return { kind: "snow", label: t("weather_snow") };
    if (code <= 82) return { kind: "rain", label: t("weather_showers") };
    if (code <= 86) return { kind: "snow", label: t("weather_snow_showers") };
    return { kind: "storm", label: t("weather_thunderstorm") };
}
