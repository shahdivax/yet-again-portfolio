// The room is drawn at five times of day. By default it follows the real sun where the visitor
// is; the dial lets them pick another for the rest of their visit. <html data-sky> holds the
// result, and the page takes on the colour of that drawing's paper.

export type Sky = "day" | "dusk" | "night" | "sleep" | "dawn";

/** Dial order: each click moves the room forward through one day. */
export const SKIES: Sky[] = ["day", "dusk", "night", "sleep", "dawn"];

export const SKY_NAME: Record<Sky, string> = {
    day: "day",
    dusk: "dusk",
    night: "night",
    sleep: "the small hours",
    dawn: "dawn",
};

/** The room drawing for each sky. Shared by <Room> and the preload in <head>, so both pick the same file. */
export const COVER = { width: 1536, height: 1024, sizes: "(max-width: 719px) 100vw, 920px" };
export const coverSrc = (s: Sky) => `/site/art/cover-${s}.webp`;

/**
 * Storage keys. The dial's choice lasts for the tab (sessionStorage); the last known place is kept
 * across visits (localStorage) so the first paint is usually right, and is looked up again on
 * every visit anyway. `bootSky` repeats both strings because it must stay self-contained.
 */
const CHOICE_KEY = "divax-sky";
const PLACE_KEY = "divax-place";

/** Where the visitor is, roughly, and their IANA timezone (the device clock can't be trusted: VPNs and travel). */
export type Place = { lat: number; lon: number; tz?: string };

/**
 * Works out the sky and writes it to <html data-sky>: the visitor's pick from the dial if they made
 * one this visit, else the real sun where they are. `?sky=` overrides both. It runs inlined in
 * <head> before first paint, so it must not reference anything outside its own body, and again
 * from React once the visitor's location is known. On the first run it is given each drawing's
 * srcset and preloads the one it picked.
 */
export function bootSky(preload?: Record<string, { srcSet?: string; sizes?: string }>): string | null {
    try {
        const skies = ["day", "dusk", "night", "sleep", "dawn"];
        const root = document.documentElement;
        root.classList.add("js");
        let sky = "";
        try {
            sky = sessionStorage.getItem("divax-sky") || "";
        } catch {}
        if (skies.indexOf(sky) < 0) {
            sky = "";
            const d = new Date();
            // Until the IP lookup lands, the timezone offset is a fair guess at longitude.
            let lat = 20;
            let lon = -d.getTimezoneOffset() / 4;
            let tz = "";
            try {
                const c = JSON.parse(localStorage.getItem("divax-place") || "null");
                if (c && typeof c.lat === "number" && typeof c.lon === "number") {
                    lat = c.lat;
                    lon = c.lon;
                    tz = typeof c.tz === "string" ? c.tz : "";
                }
            } catch {}
            const rad = Math.PI / 180;
            const n = Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5);
            const decl = 23.44 * rad * Math.sin((2 * Math.PI * (284 + n)) / 365);
            const b = (2 * Math.PI * (n - 81)) / 364;
            const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
            const solar = (((d.getUTCHours() + d.getUTCMinutes() / 60 + lon / 15 + eot / 60) % 24) + 24) % 24;
            const elevation = Math.asin(Math.sin(lat * rad) * Math.sin(decl) + Math.cos(lat * rad) * Math.cos(decl) * Math.cos((solar - 12) * 15 * rad)) / rad;
            // The small hours go by the clock where the visitor is, not the device's.
            let hour = d.getHours() + d.getMinutes() / 60;
            if (tz) {
                try {
                    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(d);
                    let h = -1;
                    let m = 0;
                    for (const p of parts) {
                        if (p.type === "hour") h = Number(p.value);
                        if (p.type === "minute") m = Number(p.value);
                    }
                    if (h >= 0) hour = h + m / 60;
                } catch {}
            }
            sky = elevation > 7 ? "day" : elevation > -7 ? (solar < 12 ? "dawn" : "dusk") : hour >= 1 && hour < 5.5 ? "sleep" : "night";
        }
        const forced = new URLSearchParams(location.search).get("sky");
        if (forced && skies.indexOf(forced) >= 0) sky = forced;
        root.dataset.sky = sky;
        root.classList.toggle("dark", sky === "night" || sky === "sleep");
        const img = preload && preload[sky];
        if (img && img.srcSet) {
            const link = document.createElement("link");
            link.rel = "preload";
            link.as = "image";
            link.setAttribute("imagesrcset", img.srcSet);
            link.setAttribute("imagesizes", img.sizes || "100vw");
            link.setAttribute("fetchpriority", "high");
            document.head.appendChild(link);
        }
        return sky;
    } catch {
        return null;
    }
}

export function currentSky(): Sky {
    const s = document.documentElement.dataset.sky as Sky | undefined;
    return s && SKIES.includes(s) ? s : "day";
}

/** Keeps the browser chrome (mobile address bar) the same colour as the paper. */
export function paintThemeColor() {
    const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
    if (bg) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg);
}

/** Starts downloading a drawing the visitor is about to ask for. */
export function warmCover(s: Sky) {
    const img = document.querySelector<HTMLImageElement>(`img.cover[data-sky="${s}"]`);
    if (img && img.loading !== "eager") img.loading = "eager";
}

/**
 * Shows another room. The drawing being replaced stays underneath (data-prev) until the new one
 * has loaded and faded in; if it never finished loading itself, the older one stays instead.
 */
function show(next: string | null) {
    const root = document.documentElement;
    const before = root.dataset.sky;
    if (!next || before === next) return;
    if (before && document.querySelector(`img.cover[data-sky="${before}"][data-loaded]`)) root.dataset.prev = before;
    root.dataset.shifted = "";
    root.dataset.sky = next;
    root.classList.toggle("dark", next === "night" || next === "sleep");
    paintThemeColor();
}

/** The visitor turned the dial: remember it for the rest of this visit. */
export function chooseSky(next: Sky) {
    try {
        sessionStorage.setItem(CHOICE_KEY, next);
    } catch {}
    show(next);
}

/** Re-checks the sun (or the visitor's pick) and switches the room if it changed. */
export function refreshSky(): Sky {
    const before = document.documentElement.dataset.sky ?? null;
    const root = document.documentElement;
    // bootSky writes straight to the DOM, so let it decide, then undo and switch through show().
    const next = bootSky();
    if (before) {
        root.dataset.sky = before;
        root.classList.toggle("dark", before === "night" || before === "sleep");
    }
    show(next);
    return currentSky();
}

/** One decimal place (about 11 km) is plenty for the sun, and no more precise than needed. */
const round = (n: number) => Math.round(n * 10) / 10;
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() && Number.isFinite(Number(v)) ? Number(v) : null);

/** Turns any of the three services' answers into a Place, or null if it isn't one. */
function toPlace(lat: unknown, lon: unknown, tz: unknown): Place | null {
    const a = num(lat);
    const b = num(lon);
    if (a === null || b === null || (a === 0 && b === 0)) return null;
    return { lat: round(a), lon: round(b), ...(typeof tz === "string" && tz ? { tz } : {}) };
}

/**
 * Locates the visitor by IP, on every visit, so a VPN or a trip abroad is picked up on the next
 * reload. Free keyless services first (ipapi.co, then ipwho.is), then this site's own /api/where,
 * which reads Vercel's geolocation headers. If all three fail, bootSky keeps the timezone guess.
 * Nothing is stored server-side; the result stays in this browser.
 */
export async function locateVisitor(): Promise<void> {
    const attempt = async (url: string, map: (j: Record<string, unknown>) => Place | null) => {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 3500);
        try {
            const r = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
            return r.status === 200 ? map(await r.json()) : null;
        } catch {
            return null;
        } finally {
            clearTimeout(t);
        }
    };
    const place =
        (await attempt("https://ipapi.co/json/", (j) => (j.error ? null : toPlace(j.latitude, j.longitude, j.timezone)))) ??
        (await attempt("https://ipwho.is/", (j) => (j.success ? toPlace(j.latitude, j.longitude, (j.timezone as { id?: string } | undefined)?.id) : null))) ??
        (await attempt("/api/where", (j) => toPlace(j.lat, j.lon, j.tz)));
    if (!place) return;
    try {
        localStorage.setItem(PLACE_KEY, JSON.stringify(place));
        sessionStorage.removeItem(PLACE_KEY);
    } catch {}
}
