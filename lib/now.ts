// Live signals of what Divax is doing, gathered on the server and cached for five minutes.
// Every source is optional: if one fails, the site simply leaves that part out.
// Only public data is used. Private-repo work shows up as counts in the calendar, never by name.

const GITHUB_USER = "shahdivax";
const HF_USER = "diabolic6045";
const YT_CHANNEL = "UCjpNWYDr04ATu6rH5dU442w";
export const REVALIDATE = 300;

export type Video = { id: string; title: string; date: string; url: string; short: boolean; views: number };

/** One day of the GitHub contribution calendar. `level` is GitHub's own 0–4 shading. */
export type Day = { date: string; count: number; level: number };

/** A public repo Divax committed to in the last 30 days. */
export type RepoWork = { name: string; url: string; commits: number; last: string };

export type Activity = {
    /** 53 week columns, Sunday first, ending today. `hf` is that day's commits on Hugging Face. */
    days: (Day & { hf?: number })[];
    /** Commits to Divax's own Hugging Face repos over the same days. */
    hfTotal: number;
    /** Contributions in the last year, and how many of them were in private repos (null when unknown). */
    total: number;
    privateTotal: number | null;
    /** The last 30 days: private work as a count only, public repos by name. Null without a token. */
    recent: { private: number; languages: string[]; repos: RepoWork[] } | null;
};

/** One thing Divax did recently, on GitHub or Hugging Face. */
export type Happening = {
    source: "GitHub" | "Hugging Face";
    verb: string;
    target: string;
    detail?: string;
    href: string;
    date: string;
};

/** A playlist on the channel, with its newest videos for the thumbnails. */
export type Series = { title: string; url: string; count: number | null; videos: Video[] };

export type HfProfile = { models: number; datasets: number; spaces: number };

export type Now = {
    feed: Happening[];
    activity: Activity | null;
    videos: Video[];
    series: Series[];
    hf: HfProfile | null;
};

/** The two series on I Wondered. Titles and counts come from YouTube; only the ids live here. */
const PLAYLISTS = ["PLYVUPlpHemvU", "PLK2IHQTf3RuE"];

const gh = (path: string) =>
    fetch(`https://api.github.com${path}`, {
        headers: {
            Accept: "application/vnd.github+json",
            "User-Agent": "divaxshah.com",
            ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
        },
        next: { revalidate: REVALIDATE },
    });

const firstLine = (s: string) => s.split("\n")[0].trim();

/** Public GitHub events from the last 90 days, in plain words. */
async function githubEvents(): Promise<Happening[]> {
    const res = await gh(`/users/${GITHUB_USER}/events/public?per_page=60`);
    if (!res.ok) return [];
    type Ev = { type: string; created_at: string; repo: { name: string }; payload: Record<string, unknown> };
    const events = (await res.json()) as Ev[];
    const out: Happening[] = [];
    for (const e of events) {
        const repo = e.repo.name;
        const href = `https://github.com/${repo}`;
        const p = e.payload as {
            action?: string;
            ref_type?: string;
            ref?: string;
            commits?: { message: string }[];
            pull_request?: { title?: string; html_url?: string; merged?: boolean };
            issue?: { title?: string; html_url?: string };
            release?: { tag_name?: string; html_url?: string };
        };
        const own = repo.startsWith(`${GITHUB_USER}/`);
        const name = own ? repo.split("/")[1] : repo;
        switch (e.type) {
            case "PushEvent": {
                const msg = p.commits?.length ? firstLine(p.commits[p.commits.length - 1].message) : undefined;
                out.push({ source: "GitHub", verb: "pushed to", target: name, detail: msg, href, date: e.created_at });
                break;
            }
            case "WatchEvent":
                out.push({ source: "GitHub", verb: "starred", target: repo, href, date: e.created_at });
                break;
            case "ForkEvent":
                out.push({ source: "GitHub", verb: "forked", target: repo, href, date: e.created_at });
                break;
            case "CreateEvent":
                if (p.ref_type === "repository") out.push({ source: "GitHub", verb: "started", target: name, href, date: e.created_at });
                break;
            case "PublicEvent":
                out.push({ source: "GitHub", verb: "open-sourced", target: name, href, date: e.created_at });
                break;
            case "ReleaseEvent":
                if (p.action === "published") out.push({ source: "GitHub", verb: "released", target: name, detail: p.release?.tag_name, href: p.release?.html_url ?? href, date: e.created_at });
                break;
            case "PullRequestEvent":
                if (p.action === "opened" || (p.action === "closed" && p.pull_request?.merged))
                    out.push({ source: "GitHub", verb: p.action === "opened" ? "opened a pull request in" : "merged a pull request in", target: repo, detail: p.pull_request?.title, href: p.pull_request?.html_url ?? href, date: e.created_at });
                break;
            case "IssuesEvent":
                if (p.action === "opened") out.push({ source: "GitHub", verb: "opened an issue in", target: repo, detail: p.issue?.title, href: p.issue?.html_url ?? href, date: e.created_at });
                break;
        }
    }
    return out;
}

/** The newest push to one of Divax's public repos, even when it's older than the events API reaches. */
async function latestPush(): Promise<Happening | null> {
    const res = await gh(`/users/${GITHUB_USER}/repos?sort=pushed&per_page=5&type=owner`);
    if (!res.ok) return null;
    const repos = (await res.json()) as { name: string; html_url: string; pushed_at: string; fork: boolean; private: boolean }[];
    const repo = repos.find((r) => !r.fork && !r.private);
    if (!repo) return null;
    const c = await gh(`/repos/${GITHUB_USER}/${repo.name}/commits?per_page=1`);
    const commits = c.ok ? ((await c.json()) as { html_url: string; commit: { message: string; author: { date: string } } }[]) : [];
    const commit = commits[0];
    return {
        source: "GitHub",
        verb: "pushed to",
        target: repo.name,
        detail: commit ? firstLine(commit.commit.message) : undefined,
        href: commit?.html_url ?? repo.html_url,
        date: commit ? commit.commit.author.date : repo.pushed_at,
    };
}

/** Hugging Face's own activity feed for Divax: what he published, updated, liked and collected. */
async function huggingFace(): Promise<Happening[]> {
    const res = await fetch(`https://huggingface.co/api/recent-activity?limit=30&activityType=all&feedType=user&entity=${HF_USER}`, {
        next: { revalidate: REVALIDATE },
    });
    if (!res.ok) return [];
    type Act = {
        time: string;
        type: string;
        repoId?: string;
        repoType?: "model" | "dataset" | "space";
        collection?: { title: string; slug: string };
        targetType?: string;
        target?: { title?: string };
        targetUrl?: string;
    };
    const acts = ((await res.json()) as { recentActivity?: Act[] }).recentActivity ?? [];
    const repoUrl = (id: string, type?: string) => `https://huggingface.co/${type === "dataset" ? "datasets/" : type === "space" ? "spaces/" : ""}${id}`;
    const kind = (t?: string) => (t === "dataset" ? "dataset" : t === "space" ? "Space" : "model");
    const out: Happening[] = [];
    for (const a of acts) {
        const own = a.repoId?.startsWith(`${HF_USER}/`);
        const name = a.repoId ? (own ? a.repoId.split("/")[1] : a.repoId) : "";
        if ((a.type === "publish" || a.type === "update") && a.repoId)
            out.push({ source: "Hugging Face", verb: a.type === "publish" ? `published the ${kind(a.repoType)}` : `updated the ${kind(a.repoType)}`, target: name, href: repoUrl(a.repoId, a.repoType), date: a.time });
        else if (a.type === "like" && a.repoId) out.push({ source: "Hugging Face", verb: "liked", target: a.repoId, href: repoUrl(a.repoId, a.repoType), date: a.time });
        else if (a.type === "collection" && a.collection)
            out.push({ source: "Hugging Face", verb: "updated the collection", target: a.collection.title, href: `https://huggingface.co/collections/${a.collection.slug}`, date: a.time });
        else if (a.type === "upvote" && a.targetType === "article" && a.target?.title)
            out.push({ source: "Hugging Face", verb: "upvoted", target: a.target.title, href: `https://huggingface.co${a.targetUrl ?? ""}`, date: a.time });
    }
    return out;
}

/** Stars, likes and upvotes: what Divax looked at, not what he made. */
const APPRECIATION = new Set(["starred", "liked", "upvoted"]);

/**
 * Newest first, one line per thing; repeated entries (Hugging Face logs some twice) are dropped.
 * At most two stars or likes make the cut, so the list stays about his own work.
 */
function mergeFeed(lists: Happening[][], limit: number): Happening[] {
    const seen = new Set<string>();
    let appreciation = 0;
    return lists
        .flat()
        .sort((a, b) => +new Date(b.date) - +new Date(a.date))
        .filter((h) => {
            const key = `${h.source}|${h.verb.startsWith("pushed") ? "pushed" : h.verb}|${h.target}`;
            if (seen.has(key)) return false;
            seen.add(key);
            if (APPRECIATION.has(h.verb)) return ++appreciation <= 2;
            return true;
        })
        .slice(0, limit);
}

const decode = (s: string) =>
    s
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");

/** Removes hashtags and the separator before them from a Shorts title. */
const cleanTitle = (t: string) =>
    decode(t)
        .replace(/\s*\|?\s*(#[\p{L}\p{N}_]+\s*)+$/u, "")
        .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
        .replace(/\s*\|\s*$/, "")
        .replace(/\s{2,}/g, " ")
        .trim();

function parseFeed(xml: string): Video[] {
    return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
        const get = (re: RegExp) => e.match(re)?.[1] ?? "";
        const url = get(/<link rel="alternate" href="([^"]+)"/);
        return {
            id: get(/<yt:videoId>([^<]+)<\/yt:videoId>/),
            title: cleanTitle(get(/<title>([^<]+)<\/title>/)),
            date: get(/<published>([^<]+)<\/published>/),
            url,
            short: url.includes("/shorts/"),
            views: Number(get(/<media:statistics views="(\d+)"/)) || 0,
        };
    });
}

async function videos(): Promise<Video[]> {
    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${YT_CHANNEL}`, { next: { revalidate: REVALIDATE } });
    return res.ok ? parseFeed(await res.text()) : [];
}

/**
 * A playlist's title and newest videos from its feed. The feed stops at 15 entries, so the full
 * count is read from the playlist page; if YouTube changes that page, the count is just left out.
 */
async function series(id: string): Promise<Series | null> {
    const [feed, page] = await Promise.all([
        fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${id}`, { next: { revalidate: REVALIDATE } }),
        fetch(`https://www.youtube.com/playlist?list=${id}`, { headers: { "Accept-Language": "en" }, next: { revalidate: 3600 } }).catch(() => null),
    ]);
    if (!feed.ok) return null;
    const xml = await feed.text();
    const title = decode(xml.match(/<title>([^<]+)<\/title>/)?.[1] ?? "");
    const vids = parseFeed(xml).sort((a, b) => +new Date(b.date) - +new Date(a.date));
    const html = page && page.ok ? await page.text() : "";
    const count = Number(html.match(/"text":"(\d+)"\},\{"text":" videos"\}/)?.[1]) || null;
    return { title, url: `https://www.youtube.com/playlist?list=${id}`, count: count ?? (vids.length < 15 ? vids.length : null), videos: vids };
}

type HfRepo = { id: string; lastModified?: string };

/**
 * Commits per day to Divax's own Hugging Face repos since `from`. Only repos changed since then are
 * asked for their history, which is a handful of requests rather than one per repo.
 */
async function hfCommitDays(from: string): Promise<Record<string, number>> {
    const kinds = [
        { list: "models", commits: "models" },
        { list: "datasets", commits: "datasets" },
        { list: "spaces", commits: "spaces" },
    ];
    const lists = await Promise.all(
        kinds.map(async (k) => {
            const r = await fetch(`https://huggingface.co/api/${k.list}?author=${HF_USER}&sort=lastModified&direction=-1&limit=50`, { next: { revalidate: REVALIDATE } });
            const repos = r.ok ? ((await r.json()) as HfRepo[]) : [];
            return repos.filter((x) => (x.lastModified ?? "") >= from).map((x) => ({ kind: k.commits, id: x.id }));
        }),
    );
    const histories = await Promise.all(
        lists.flat().map(async ({ kind, id }) => {
            const r = await fetch(`https://huggingface.co/api/${kind}/${id}/commits/main`, { next: { revalidate: REVALIDATE } });
            return r.ok ? ((await r.json()) as { date: string }[]) : [];
        }),
    );
    const perDay: Record<string, number> = {};
    for (const c of histories.flat()) {
        const day = c.date.slice(0, 10);
        if (day >= from) perDay[day] = (perDay[day] ?? 0) + 1;
    }
    return perDay;
}

async function hfProfile(): Promise<HfProfile | null> {
    const r = await fetch(`https://huggingface.co/api/users/${HF_USER}/overview`, { next: { revalidate: REVALIDATE } });
    if (!r.ok) return null;
    const j = (await r.json()) as { numModels?: number; numDatasets?: number; numSpaces?: number };
    return { models: j.numModels ?? 0, datasets: j.numDatasets ?? 0, spaces: j.numSpaces ?? 0 };
}

const LEVELS: Record<string, number> = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

/**
 * The contribution calendar for the last year, plus the last 30 days in more detail.
 * With GITHUB_TOKEN this comes from GraphQL. Private work arrives either as private repos the
 * token can see or as "restricted" contributions it can't; both are only ever shown as counts.
 * Without a token, a public mirror of the same calendar is used and the details are skipped.
 */
async function activity(): Promise<Activity | null> {
    let days: Day[] = [];
    // GitHub's own "contributions in the last year", so the number matches the profile page.
    let total = 0;
    let privateTotal: number | null = null;
    let recent: Activity["recent"] = null;

    if (process.env.GITHUB_TOKEN) {
        const to = new Date();
        const from = new Date(to.getTime() - 30 * 86_400_000);
        type RepoContrib = {
            repository: { nameWithOwner: string; url: string; isPrivate: boolean; primaryLanguage: { name: string } | null };
            contributions: { totalCount: number; nodes: { occurredAt: string }[] };
        };
        const res = await fetch("https://api.github.com/graphql", {
            method: "POST",
            headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, "Content-Type": "application/json", "User-Agent": "divaxshah.com" },
            body: JSON.stringify({
                query: `query($login: String!, $from: DateTime!, $to: DateTime!) { user(login: $login) {
                    year: contributionsCollection {
                        restrictedContributionsCount
                        contributionCalendar { totalContributions weeks { contributionDays { date contributionCount contributionLevel } } }
                        commitContributionsByRepository(maxRepositories: 100) { repository { isPrivate } contributions { totalCount } }
                    }
                    recent: contributionsCollection(from: $from, to: $to) {
                        restrictedContributionsCount
                        commitContributionsByRepository(maxRepositories: 25) {
                            repository { nameWithOwner url isPrivate primaryLanguage { name } }
                            contributions(first: 1) { totalCount nodes { occurredAt } }
                        }
                    }
                } }`,
                variables: { login: GITHUB_USER, from: from.toISOString(), to: to.toISOString() },
            }),
            next: { revalidate: REVALIDATE },
        });
        const user = res.ok ? (await res.json())?.data?.user : null;
        if (user) {
            days = user.year.contributionCalendar.weeks.flatMap((w: { contributionDays: { date: string; contributionCount: number; contributionLevel: string }[] }) =>
                w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, level: LEVELS[d.contributionLevel] ?? 0 })),
            );
            total = user.year.contributionCalendar.totalContributions;
            const yearRepos = user.year.commitContributionsByRepository as { repository: { isPrivate: boolean }; contributions: { totalCount: number } }[];
            privateTotal = user.year.restrictedContributionsCount + yearRepos.filter((r) => r.repository.isPrivate).reduce((a, r) => a + r.contributions.totalCount, 0);
            const recentRepos = user.recent.commitContributionsByRepository as RepoContrib[];
            const priv = recentRepos.filter((r) => r.repository.isPrivate);
            const langs = new Map<string, number>();
            for (const r of priv) if (r.repository.primaryLanguage) langs.set(r.repository.primaryLanguage.name, (langs.get(r.repository.primaryLanguage.name) ?? 0) + r.contributions.totalCount);
            recent = {
                private: user.recent.restrictedContributionsCount + priv.reduce((a, r) => a + r.contributions.totalCount, 0),
                languages: [...langs.entries()].sort((a, b) => b[1] - a[1]).map(([l]) => l).slice(0, 2),
                repos: recentRepos
                    .filter((r) => !r.repository.isPrivate)
                    .map((r) => ({
                        name: r.repository.nameWithOwner.startsWith(`${GITHUB_USER}/`) ? r.repository.nameWithOwner.split("/")[1] : r.repository.nameWithOwner,
                        url: r.repository.url,
                        commits: r.contributions.totalCount,
                        last: r.contributions.nodes[0]?.occurredAt ?? to.toISOString(),
                    })),
            };
        }
    }
    if (!days.length) {
        const res = await fetch(`https://github-contributions-api.jogruber.de/v4/${GITHUB_USER}?y=last`, { next: { revalidate: REVALIDATE } });
        if (res.ok) {
            const j = (await res.json()) as { contributions?: Day[]; total?: { lastYear?: number } };
            days = j.contributions ?? [];
            total = j.total?.lastYear ?? 0;
        }
    }
    if (!days.length) return null;

    // 53 week columns: from the Sunday 52 weeks before the current week, through today.
    const last = new Date(`${days[days.length - 1].date}T00:00:00Z`);
    const start = new Date(last);
    start.setUTCDate(start.getUTCDate() - last.getUTCDay() - 52 * 7);
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    const hf = await hfCommitDays(iso(start)).catch(() => ({}) as Record<string, number>);
    const kept: Activity["days"] = days.filter((d) => d.date >= iso(start)).map((d) => (hf[d.date] ? { ...d, hf: hf[d.date] } : d));
    return {
        days: kept,
        hfTotal: kept.reduce((a, d) => a + (d.hf ?? 0), 0),
        total: total || kept.reduce((a, d) => a + d.count, 0),
        privateTotal,
        recent,
    };
}

/** Public repos committed to in the last 30 days, as feed lines. */
const repoLines = (a: Activity | null): Happening[] =>
    (a?.recent?.repos ?? []).map((r) => ({
        source: "GitHub",
        verb: r.commits === 1 ? "pushed a commit to" : `pushed ${r.commits} commits to`,
        target: r.name,
        href: r.url,
        date: r.last,
    }));

const safe = async <T>(p: Promise<T>, fallback: T): Promise<T> => {
    try {
        return await p;
    } catch {
        return fallback;
    }
};

export async function getNow(): Promise<Now> {
    const [events, push, hf, vids, act, lists, profile] = await Promise.all([
        safe(githubEvents(), []),
        safe(latestPush(), null),
        safe(huggingFace(), []),
        safe(videos(), []),
        safe(activity(), null),
        safe(Promise.all(PLAYLISTS.map((id) => series(id))), []),
        safe(hfProfile(), null),
    ]);
    // A repo already summarised from GraphQL doesn't also need its single latest push.
    const summarised = new Set((act?.recent?.repos ?? []).map((r) => r.name));
    const lastPush = push && !summarised.has(push.target) ? [push] : [];
    return {
        feed: mergeFeed([repoLines(act), events.filter((e) => e.verb !== "pushed to" || !summarised.has(e.target)), lastPush, hf], 5),
        activity: act,
        videos: vids,
        series: lists.filter((x): x is Series => x !== null),
        hf: profile,
    };
}
