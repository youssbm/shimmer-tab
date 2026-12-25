// Where the weather is for, with the city on Auto. In order of preference:
//   1. the device's own location (Windows, macOS…), named by BigDataCloud
//   2. the last such fix, if it is recent
//   3. the internet address (BigDataCloud, then ipwho.is): city level, wrong behind a VPN
//   4. the last known place, however old
//   5. the city the computer's time zone is named after
// Only the first depends on the system (Windows location, Core Location on macOS; on Linux a
// Chromium without Google's key, like Helium, usually has none), and nothing waits for it.
// The place stays on this device (localStorage, never synced).
export type Source = "device" | "network" | "zone";
export type Place = { lat: number; lon: number; name: string; country?: string };
export type Spot = Place & { source: Source };

const KEY = "weather-place";
/** a device fix is used as it is for this long */
const FRESH = 30 * 60 * 1000;
/** a rougher answer is tried again for a device fix sooner */
const RETRY = 10 * 60 * 1000;
/** an older device fix still beats the internet address for this long */
const RECENT = 6 * 60 * 60 * 1000;
/** how long the device has before the internet address is asked meanwhile */
const PATIENCE = 3000;

const language = () => navigator.language.split("-")[0] || "en";

async function json(url: URL | string) {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000), credentials: "omit", referrerPolicy: "no-referrer" });
    if (!res.ok) throw new Error(String(res.status));
    return res.json();
}

const number = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

/** A city by its name; null when there is none, throws when the service can't be reached. */
export async function geocode(city: string): Promise<Place | null> {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", city);
    url.searchParams.set("count", "1");
    url.searchParams.set("language", language());
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const hit = (await res.json()).results?.[0];
    return hit ? { lat: hit.latitude, lon: hit.longitude, name: hit.name, country: hit.country } : null;
}

function fromDevice(force: boolean): Promise<{ lat: number; lon: number } | null> {
    if (!navigator.geolocation) return Promise.resolve(null);
    return new Promise((done) => {
        // a permission prompt left unanswered never calls back
        const giveUp = setTimeout(() => done(null), 14_000);
        const end = (at: { lat: number; lon: number } | null) => {
            clearTimeout(giveUp);
            done(at);
        };
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => end({ lat: coords.latitude, lon: coords.longitude }),
            () => end(null),
            { timeout: 12_000, maximumAge: force ? 0 : 15 * 60 * 1000 },
        );
    });
}

// Without coordinates it answers for the internet address. Its free use is for coordinates the
// device has just reported, so a stored fix is never sent to it.
async function bigDataCloud(at?: { lat: number; lon: number }): Promise<Place | null> {
    const url = new URL("https://api.bigdatacloud.net/data/reverse-geocode-client");
    if (at) {
        url.searchParams.set("latitude", at.lat.toFixed(3));
        url.searchParams.set("longitude", at.lon.toFixed(3));
    }
    url.searchParams.set("localityLanguage", language());
    const data = await json(url);
    const name: string = data.city || data.locality || data.principalSubdivision || "";
    if (!number(data.latitude) || !number(data.longitude) || !name) return null;
    // "United States of America (the)"
    return { lat: data.latitude, lon: data.longitude, name, country: data.countryName?.replace(/ \(the\)$/i, "") || undefined };
}

async function ipwho(): Promise<Place | null> {
    const data = await json("https://ipwho.is/");
    if (!data.success || !number(data.latitude) || !number(data.longitude) || !data.city) return null;
    return { lat: data.latitude, lon: data.longitude, name: data.city, country: data.country || undefined };
}

async function fromNetwork(): Promise<Place | null> {
    for (const ask of [() => bigDataCloud(), ipwho]) {
        try {
            const place = await ask();
            if (place) return place;
        } catch {}
    }
    return null;
}

// "America/Argentina/Buenos_Aires" → Buenos Aires
async function fromZone(): Promise<Place | null> {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    const city = zone.split("/").pop()?.replace(/_/g, " ");
    if (!city || !zone.includes("/") || zone.startsWith("Etc/")) return null;
    try {
        return await geocode(city);
    } catch {
        return null;
    }
}

type Saved = Spot & { at: number };

function saved(): Saved | null {
    try {
        const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
        return number(s?.lat) && number(s?.lon) && typeof s.name === "string" && number(s.at) ? s : null;
    } catch {
        return null;
    }
}

function keep(place: Place, source: Source): Spot {
    const spot: Spot = { ...place, source };
    try {
        localStorage.setItem(KEY, JSON.stringify({ ...spot, at: Date.now() }));
    } catch {}
    return spot;
}

/** Changes when the saved place does, so a forecast for the old one isn't taken for current. */
export function placeStamp(): string {
    const s = saved();
    return s ? `${s.lat.toFixed(2)},${s.lon.toFixed(2)},${s.name},${s.source}` : "";
}

// Works down the chain, reporting what it finds as it gets it: the rough answer first when the
// device is slow or silent, the device's own if it comes after all.
async function search(last: Saved | null, force: boolean, found: (spot: Spot) => void) {
    let exact: Spot | null = null;
    const device = fromDevice(force).then(async (at) => {
        if (!at) return;
        let named: Place | null = null;
        try {
            named = await bigDataCloud(at);
        } catch {}
        // no name for it: the old one if we haven't moved, else none ("Current location")
        const same = last && Math.abs(last.lat - at.lat) < 0.05 && Math.abs(last.lon - at.lon) < 0.05;
        exact = keep({ name: same ? last.name : "", country: same ? last.country : undefined, ...named, ...at }, "device");
        found(exact);
    });
    await Promise.race([device, new Promise((done) => setTimeout(done, PATIENCE))]);
    if (exact) return;

    const recent = last?.source === "device" && Date.now() - last.at < RECENT;
    if (!recent) {
        const network = await fromNetwork();
        // the device may have answered meanwhile
        if (network && !exact) found(keep(network, "network"));
    }
    await device;
    if (exact) return;
    const now = saved();
    if (now) return found(now);
    const zone = await fromZone();
    if (zone) found(keep(zone, "zone"));
}

/**
 * The current location. With one already known it comes back at once, and a fresh look goes on
 * behind it; `moved` hears of anything better found after the answer. `force` (the Update
 * button) looks again even when the last answer is fresh, and waits for it.
 */
export function locate(force = false, moved?: () => void): Promise<Spot | null> {
    const last = saved();
    if (last && !force && Date.now() - last.at < (last.source === "device" ? FRESH : RETRY)) return Promise.resolve(last);

    return new Promise((done) => {
        let given: string | null = null;
        const give = (spot: Spot | null) => {
            const next = JSON.stringify(spot && [spot.lat.toFixed(2), spot.lon.toFixed(2), spot.name, spot.source]);
            if (given === null) done(spot);
            else if (spot && next !== given) moved?.();
            given = next;
        };
        if (last && !force) give(last);
        search(last, force, give)
            .catch(() => {})
            // nothing at all was found
            .finally(() => given === null && give(last));
    });
}
