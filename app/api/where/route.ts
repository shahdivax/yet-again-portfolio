// Roughly where the visitor is, from Vercel's own IP geolocation headers, so the room can follow
// their sun. The browser tries ipapi.co and ipwho.is first; this is the fallback for when both are
// blocked or down. No API key, and ad blockers leave a same-origin request alone.
// Off Vercel (including `next dev`) the headers don't exist and this answers 204.

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "private, no-store" };

export function GET(request: Request) {
    const rawLat = request.headers.get("x-vercel-ip-latitude");
    const rawLon = request.headers.get("x-vercel-ip-longitude");
    const lat = Number(rawLat);
    const lon = Number(rawLon);
    if (!rawLat || !rawLon || !Number.isFinite(lat) || !Number.isFinite(lon)) return new Response(null, { status: 204, headers: noStore });
    // One decimal place (about 11 km) is plenty to work out the sun, and no more precise than needed.
    const tz = request.headers.get("x-vercel-ip-timezone") ?? undefined;
    return Response.json({ lat: Math.round(lat * 10) / 10, lon: Math.round(lon * 10) / 10, tz }, { headers: noStore });
}
