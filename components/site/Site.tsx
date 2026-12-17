"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Activity, Happening, HfProfile, Now, Series, Video } from "@/lib/now";
import { CatChat } from "./CatChat";
import { channel, features, links, minors, path, person, smaller, type Work } from "./content";
import { COVER, SKIES, SKY_NAME, chooseSky, coverSrc, currentSky, locateVisitor, paintThemeColor, refreshSky, warmCover, type Sky } from "./sky";

const ROOM_ALT: Record<Sky, string> = {
    day: "Divax's desk in Surat by day. A grey cat watches the rooftops from the open window, next to a laptop, a small robot and a cardboard box.",
    dawn: "Divax's desk at sunrise. The cat stretches beside the robot while a mug of tea steams.",
    dusk: "Divax's desk at sunset. The cat watches a kite over the rooftops.",
    night: "Divax's desk at night. The laptop and a desk lamp are on, and the cat is still up.",
    sleep: "Divax's desk in the small hours. The laptop is shut and the cat is asleep in the cardboard box.",
};

function ago(iso: string, now: number) {
    const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
    const units: [number, string][] = [
        [31536000, "year"],
        [2592000, "month"],
        [604800, "week"],
        [86400, "day"],
        [3600, "hour"],
        [60, "minute"],
    ];
    for (const [sec, name] of units) {
        const v = Math.floor(s / sec);
        if (v >= 1) return `${v} ${name}${v > 1 ? "s" : ""} ago`;
    }
    return "just now";
}

/** Marks [data-reveal] blocks once they scroll into view, so their prints land on the page. */
function useReveal() {
    useEffect(() => {
        const els = document.querySelectorAll<HTMLElement>("[data-reveal]");
        if (!("IntersectionObserver" in window)) {
            els.forEach((e) => (e.dataset.in = ""));
            return;
        }
        const io = new IntersectionObserver(
            (entries) => {
                for (const e of entries) {
                    if (!e.isIntersecting) continue;
                    (e.target as HTMLElement).dataset.in = "";
                    io.unobserve(e.target);
                }
            },
            // Fires when a block's top edge is 15% up from the bottom of the screen, however tall the block is.
            { rootMargin: "0px 0px -15% 0px", threshold: 0 },
        );
        els.forEach((e) => io.observe(e));
        return () => io.disconnect();
    }, []);
}

export default function Site({ now }: { now: Now }) {
    const [sky, setSkyState] = useState<Sky | null>(null);
    const [clock, setClock] = useState(0);
    const [chat, setChat] = useState(false);
    useReveal();

    // The room follows the visitor's sun unless they turn the dial. bootSky already picked one in
    // <head> from the clock; this refines it once the IP lookup lands and keeps it current.
    useEffect(() => {
        let live = true;
        const id = requestAnimationFrame(() => {
            setSkyState(currentSky());
            setClock(Date.now());
            paintThemeColor();
        });
        locateVisitor().then(() => live && setSkyState(refreshSky()));
        const tick = setInterval(() => {
            setSkyState(refreshSky());
            setClock(Date.now());
        }, 60_000);
        return () => {
            live = false;
            cancelAnimationFrame(id);
            clearInterval(tick);
        };
    }, []);

    return (
        <div className="page">
            <header className="hero">
                <div className="hero-art">
                    <Room />
                    <SkyDial
                        sky={sky}
                        onChange={(s) => {
                            chooseSky(s);
                            setSkyState(s);
                        }}
                    />
                    <Image src="/site/art/divax.webp" alt="Divax Shah, painted in watercolour" width={384} height={384} sizes="96px" className="avatar rise" style={{ ["--d" as string]: "0ms" }} priority />
                </div>
                <div className="intro">
                    <h1 className="name rise" style={{ ["--d" as string]: "60ms" }}>
                        {person.name}
                    </h1>
                    <p className="lede rise" style={{ ["--d" as string]: "60ms" }}>
                        I build things with language models in Surat, teach a small robot to walk, and wonder out loud on{" "}
                        <a href={channel.youtube} target="_blank" rel="noreferrer" className="ink-link">
                            YouTube
                        </a>
                        .
                    </p>
                    <ul className="links rise" style={{ ["--d" as string]: "160ms" }}>
                        {links.map((l) => (
                            <li key={l.label}>
                                <a href={l.href} target="_blank" rel="noreferrer" className="shiro">
                                    {l.label}
                                </a>
                            </li>
                        ))}
                        <li>
                            <a href={`mailto:${person.email}`} className="shiro">
                                Email
                            </a>
                        </li>
                    </ul>
                </div>
            </header>

            <main className="sections">
                <section className="section" data-reveal aria-labelledby="h-lately">
                    <Heading id="h-lately" wash="blue">
                        Lately
                    </Heading>
                    <Lately now={now} clock={clock} />
                </section>

                <section className="section" data-reveal aria-labelledby="h-work">
                    <Heading id="h-work" wash="butter">
                        Things I&apos;ve made
                    </Heading>
                    <div className="features">
                        {features.map((w, i) => (
                            <Feature key={w.title} work={w} flip={i % 2 === 1} />
                        ))}
                    </div>
                    <ul className="minors" data-reveal>
                        {minors.map((w, i) => (
                            <Minor key={w.title} work={w} index={i} />
                        ))}
                    </ul>
                    <p className="smaller">
                        {now.hf ? `My Hugging Face has ${hfCounts(now.hf)} so far. Among the smaller experiments` : "Among the smaller experiments on my Hugging Face"}: {smaller.text}{" "}
                        <a href={smaller.href} target="_blank" rel="noreferrer" className="ink-link">
                            See them all
                        </a>
                        .
                    </p>
                </section>

                <section className="section" data-reveal aria-labelledby="h-wonders">
                    <Heading id="h-wonders" wash="pink">
                        I Wondered
                    </Heading>
                    <Wonders now={now} clock={clock} />
                </section>

                <section className="section" data-reveal aria-labelledby="h-path">
                    <Heading id="h-path" wash="lavender">
                        Where I&apos;ve worked
                    </Heading>
                    <ol className="path">
                        {path.map((p) => (
                            <li key={p.place} className="stop">
                                <div className="stop-head">
                                    <span className="stop-place">{p.place}</span>
                                    <span className="stop-role">{p.role}</span>
                                    {p.years && <span className="stop-years">{p.years}</span>}
                                </div>
                                {p.body && <p className="stop-body">{p.body}</p>}
                            </li>
                        ))}
                    </ol>
                </section>
            </main>

            <footer className="foot" data-reveal>
                <button className="cat-button" onClick={() => setChat(true)} data-asleep={sky === "sleep" || undefined}>
                    <span className="cat-sticker" aria-hidden="true">
                        <Image src="/site/art/s-peek.webp" alt="" width={320} height={320} sizes="112px" className="cat-awake" />
                        <Image src="/site/art/s-sleep.webp" alt="" width={320} height={320} sizes="112px" className="cat-asleep" />
                    </span>
                    <span className="cat-label">{sky === "sleep" ? "Wake my cat" : "Ask my cat"}</span>
                    <span className="cat-sub">It has read everything I&apos;ve written about myself.</span>
                </button>
                <p className="foot-mail">
                    Or write to me at{" "}
                    <a href={`mailto:${person.email}`} className="ink-link">
                        {person.email}
                    </a>
                </p>
                <p className="signoff">Next wonder… stay curious.</p>
                <p className="foot-legal">
                    <Link href="/privacy" className="ink-link">Privacy</Link>
                </p>
            </footer>

            <CatChat open={chat} onOpenChange={setChat} />
        </div>
    );
}

/** A section title on a dab of watercolour that brushes in when the section arrives. */
function Heading({ id, wash, children }: { id: string; wash: "blue" | "butter" | "pink" | "lavender"; children: React.ReactNode }) {
    return (
        <h2 id={id} className="head" data-wash={wash}>
            <span>{children}</span>
        </h2>
    );
}

/**
 * The room, drawn at five times of day. CSS shows the one matching <html data-sky>; the others
 * stay display:none, and because they're lazy the browser never downloads them. When the sky
 * changes, the old drawing stays underneath until the new one has loaded and faded in.
 */
function Room() {
    const host = useRef<HTMLDivElement>(null);

    // Covers that finished loading before hydration never fire onLoad, so mark them here.
    useEffect(() => {
        host.current?.querySelectorAll<HTMLImageElement>("img.cover").forEach((img) => {
            if (img.complete && img.naturalWidth) img.dataset.loaded = "";
        });
    }, []);

    return (
        <div
            ref={host}
            className="room"
            onAnimationEnd={(e) => {
                if (e.animationName === "cover-in") delete document.documentElement.dataset.prev;
            }}
        >
            {SKIES.map((s) => (
                <Image
                    key={s}
                    src={coverSrc(s)}
                    alt={ROOM_ALT[s]}
                    {...COVER}
                    className="cover"
                    data-sky={s}
                    onLoad={(e) => {
                        e.currentTarget.dataset.loaded = "";
                    }}
                />
            ))}
        </div>
    );
}

/**
 * The theme control: a small window onto the sky. Each press turns a wheel one step, so the sun
 * sets to the right while the next sky (dusk, the moon, the small hours, dawn) rises from the left.
 */
function SkyDial({ sky, onChange }: { sky: Sky | null; onChange: (s: Sky) => void }) {
    // The wheel only ever turns forward, so `turns` keeps counting past one day.
    const [turns, setTurns] = useState<number | null>(null);
    const [armed, setArmed] = useState(false);
    const index = sky ? SKIES.indexOf(sky) : 0;
    // If the sky moves on by itself (the sun set while the page was open), turn forward to it.
    const shown = turns === null ? index : turns + ((((index - turns) % SKIES.length) + SKIES.length) % SKIES.length);
    const next = SKIES[(index + 1) % SKIES.length];

    useEffect(() => {
        const id = requestAnimationFrame(() => setArmed(true));
        return () => cancelAnimationFrame(id);
    }, []);

    return (
        <button
            className="dial rise"
            style={{ ["--d" as string]: "320ms" }}
            data-armed={armed || undefined}
            aria-label={sky ? `Time of day in the drawing: ${SKY_NAME[sky]}. Change it to ${SKY_NAME[next]}.` : "Change the time of day in the drawing"}
            title="Change the time of day"
            onPointerEnter={() => warmCover(next)}
            onFocus={() => warmCover(next)}
            onClick={() => {
                setTurns(shown + 1);
                onChange(next);
                warmCover(SKIES[(index + 2) % SKIES.length]);
            }}
        >
            <svg viewBox="0 0 64 64" aria-hidden="true">
                <defs>
                    <clipPath id="dial-window">
                        <circle cx="32" cy="32" r="27" />
                    </clipPath>
                </defs>
                <circle cx="32" cy="32" r="27" className="dial-sky" />
                <g clipPath="url(#dial-window)">
                    <g className="dial-wheel" style={{ transform: `rotate(${shown * 72}deg)` }}>
                        {SKIES.map((s, k) => (
                            <g key={s} transform={`rotate(${-k * 72} 32 64)`}>
                                <Glyph sky={s} />
                            </g>
                        ))}
                    </g>
                    {/* Surat's rooftops along the horizon. */}
                    <path className="dial-roofs" d="M2 47h7v-4h5v4h4v-7h3v-2h3v2h2v7h5v-3h6v3h3v-6h5v6h3v-4h5v4h10V66H2z" />
                </g>
                <circle cx="32" cy="32" r="27.5" className="dial-rim" />
            </svg>
        </button>
    );
}

/** One sky on the dial's wheel, drawn at the top of the wheel (the wheel's pivot is at 32,64). */
function Glyph({ sky }: { sky: Sky }) {
    switch (sky) {
        case "day":
            return (
                <g>
                    <circle cx="32" cy="27" r="7.5" fill="#f7c948" stroke="#e0a21c" strokeWidth="1.2" />
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                        <line key={a} x1="32" y1="15.5" x2="32" y2="12.5" stroke="#f0b52c" strokeWidth="1.6" strokeLinecap="round" transform={`rotate(${a} 32 27)`} />
                    ))}
                </g>
            );
        case "dusk":
            return (
                <g>
                    <circle cx="32" cy="30" r="12" fill="#f8b26a" opacity="0.45" />
                    <circle cx="32" cy="30" r="8" fill="#f07c3e" stroke="#d9612a" strokeWidth="1.2" />
                </g>
            );
        case "night":
            return (
                <g>
                    <path d="M35.5 19.5a9 9 0 1 0 6 13.6a7.2 7.2 0 1 1-6-13.6z" fill="#fbf1d6" stroke="#e8d7a8" strokeWidth="1" />
                    <circle cx="20" cy="18" r="1.1" fill="#fbf1d6" />
                    <circle cx="44" cy="15" r="0.9" fill="#fbf1d6" />
                </g>
            );
        case "sleep":
            return (
                <g>
                    <path d="M30 20a8 8 0 1 0 5.5 12.2a6.4 6.4 0 1 1-5.5-12.2z" fill="#fbf1d6" stroke="#e8d7a8" strokeWidth="1" />
                    <path d="M38 16h5l-5 5h5" fill="none" stroke="#fbf1d6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M44.5 10.5h3l-3 3h3" fill="none" stroke="#fbf1d6" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </g>
            );
        case "dawn":
            return (
                <g>
                    <circle cx="32" cy="30" r="11" fill="#ffd9b0" opacity="0.6" />
                    <circle cx="32" cy="30" r="7" fill="#ffb877" stroke="#ec9a52" strokeWidth="1.2" />
                    {/* The two birds from the dawn drawing. */}
                    <path d="M15 20q2-2.2 4 0q2-2.2 4 0M40 15.5q1.6-1.8 3.2 0q1.6-1.8 3.2 0" fill="none" stroke="#3b3947" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                </g>
            );
    }
}

/** A drawing printed on photo paper, landing on the page at a slight angle. */
function Print({ art, tilt, delay = 0, className = "", sizes }: { art: string; tilt: number; delay?: number; className?: string; sizes: string }) {
    return (
        <span className={`print-land ${className}`} style={{ ["--tilt" as string]: `${tilt}deg`, ["--delay" as string]: `${delay}ms` }}>
            <span className="print">
                <Image src={`/site/art/${art}.webp`} alt="" width={768} height={768} sizes={sizes} />
            </span>
        </span>
    );
}

const STACK_TILT = [-7, 2, 8];

function Feature({ work, flip }: { work: Work; flip: boolean }) {
    const stack = work.art.length > 1;
    return (
        <article className="feature" data-flip={flip || undefined} data-reveal>
            <div className={stack ? "feature-art stack" : "feature-art"} aria-hidden="true">
                {work.art.map((a, i) => (
                    <Print key={a} art={a} tilt={stack ? STACK_TILT[i] : flip ? 3 : -3} delay={stack ? [90, 0, 170][i] : 0} className={stack ? `stack-${i}` : ""} sizes="(max-width: 719px) 70vw, 320px" />
                ))}
            </div>
            <div className="feature-text">
                <h3 className="work-title">
                    {work.title}
                    <span className="work-year">{work.year}</span>
                </h3>
                <p className="work-body">{work.body}</p>
                {work.parts && (
                    <ul className="parts">
                        {work.parts.map((p) => (
                            <li key={p.title}>
                                <a href={p.href} target="_blank" rel="noreferrer" className="part">
                                    <span className="part-title">{p.title}</span>
                                    <span className="part-body">{p.body}</span>
                                </a>
                            </li>
                        ))}
                    </ul>
                )}
                {work.links.length > 0 && (
                    <p className="work-links">
                        {work.links.map((l) => (
                            <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="ink-link">
                                {l.label}
                            </a>
                        ))}
                    </p>
                )}
            </div>
        </article>
    );
}

const MINOR_TILT = [-3, 2.5, -1.5];

function Minor({ work, index }: { work: Work; index: number }) {
    return (
        <li className="minor">
            <Print art={work.art[0]} tilt={MINOR_TILT[index % MINOR_TILT.length]} delay={[0, 70, 120][index] ?? 0} className="minor-art" sizes="(max-width: 719px) 30vw, 240px" />
            <div className="minor-text">
                <h3 className="work-title">
                    {work.title}
                    <span className="work-year">{work.year}</span>
                </h3>
                <p className="work-body">{work.body}</p>
                {work.links.length > 0 && (
                    <p className="work-links">
                        {work.links.map((l) => (
                            <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="ink-link">
                                {l.label}
                            </a>
                        ))}
                    </p>
                )}
            </div>
        </li>
    );
}

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;
const hfCounts = (h: HfProfile) => `${plural(h.models, "model")}, ${plural(h.datasets, "dataset")} and ${plural(h.spaces, "Space")}`;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function daysAgo(date: string, now: number) {
    const today = new Date(now);
    const d = Math.round((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.parse(`${date}T00:00:00Z`)) / 86_400_000);
    return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
}

function Lately({ now, clock }: { now: Now; clock: number }) {
    const a = now.activity;
    const recent = a?.recent;
    if (!a && !now.feed.length) return <p className="now-soft">GitHub and Hugging Face didn&apos;t answer just now. Try again in a minute.</p>;
    return (
        <div className="now">
            {a && <Calendar activity={a} clock={clock} />}
            <ul className="feed">
                {recent && recent.private > 0 && (
                    <li className="feed-row feed-private">
                        <span className="feed-when">past 30 days</span>
                        <span className="feed-what">
                            {recent.private} {recent.private === 1 ? "contribution" : "contributions"} to private repositories
                            {recent.languages.length > 0 && <span className="now-soft">, mostly {recent.languages.join(" and ")}</span>}
                        </span>
                    </li>
                )}
                {now.feed.map((h) => (
                    <li key={`${h.source}${h.verb}${h.target}${h.date}`}>
                        <FeedRow h={h} clock={clock} />
                    </li>
                ))}
            </ul>
        </div>
    );
}

function FeedRow({ h, clock }: { h: Happening; clock: number }) {
    return (
        <a href={h.href} target="_blank" rel="noreferrer" className="feed-row">
            <span className="feed-when">{clock ? ago(h.date, clock) : ""}</span>
            <span className="feed-what">
                {cap(h.verb)} <span className="now-strong">{h.target}</span>
                {h.detail && <span className="now-soft">: {h.detail}</span>}
                <span className="feed-source"> on {h.source}</span>
            </span>
        </a>
    );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Dot radius for each of GitHub's five levels: busier days are bigger dabs of paint. */
const DOT = [1.5, 2.6, 3.4, 4.2, 5];
/** Hugging Face has no levels of its own, so its commits get the same five steps. */
const hfLevel = (n: number) => (n >= 7 ? 4 : n >= 4 ? 3 : n >= 2 ? 2 : 1);

/**
 * The contribution year, painted: one dot a day in week columns, bigger and brighter the busier
 * the day. Yellow is GitHub, pink is Hugging Face; a day with both is pink, sized by the busier of
 * the two. Today has a ring. The dots arrive left to right when the section scrolls in.
 */
function Calendar({ activity, clock }: { activity: Activity; clock: number }) {
    const { days, total, privateTotal, hfTotal } = activity;
    const cell = 12;
    const cols = Math.ceil(days.length / 7);
    const width = cols * cell;
    const height = 7 * cell + 18;
    const scroller = useRef<HTMLDivElement>(null);
    const last = [...days].reverse().find((d) => d.count > 0 || d.hf);

    // On narrow screens the year scrolls sideways; start at today.
    useEffect(() => {
        const el = scroller.current;
        if (el) el.scrollLeft = el.scrollWidth;
    }, []);

    const months: { col: number; label: string }[] = [];
    days.forEach((d, i) => {
        // Skip a label that would hang off the right edge.
        if (d.date.endsWith("-01") && Math.floor(i / 7) < cols - 2) months.push({ col: Math.floor(i / 7), label: MONTHS[Number(d.date.slice(5, 7)) - 1] });
    });

    return (
        <figure className="year">
            <div className="year-scroll" ref={scroller}>
                <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={`${total} GitHub contributions in the last year`}>
                    {Array.from({ length: cols }, (_, c) => (
                        <g key={c} style={{ ["--c" as string]: c }}>
                            {days.slice(c * 7, c * 7 + 7).map((d, r) => {
                                const level = d.hf ? Math.max(d.level, hfLevel(d.hf)) : d.level;
                                const when = `${Number(d.date.slice(8))} ${MONTHS[Number(d.date.slice(5, 7)) - 1]}`;
                                const label = d.hf
                                    ? `${d.count ? `${plural(d.count, "contribution")} on GitHub and ` : ""}${plural(d.hf, "commit")} on Hugging Face, ${when}`
                                    : `${d.count === 0 ? "No" : d.count} contribution${d.count === 1 ? "" : "s"} on ${when}`;
                                return (
                                    <circle key={d.date} cx={c * cell + cell / 2} cy={r * cell + cell / 2} r={DOT[level] ?? DOT[4]} className={`dot l${level}${d.hf ? " hf" : ""}`}>
                                        <title>{label}</title>
                                    </circle>
                                );
                            })}
                        </g>
                    ))}
                    <circle cx={Math.floor((days.length - 1) / 7) * cell + cell / 2} cy={((days.length - 1) % 7) * cell + cell / 2} r={5.6} className="today" />
                    {months.map((m) => (
                        <text key={`${m.col}${m.label}`} x={m.col * cell + 1} y={7 * cell + 14} className="year-month">
                            {m.label}
                        </text>
                    ))}
                </svg>
            </div>
            <figcaption className="year-caption">
                <span className="key" aria-hidden="true" />
                <span className="now-strong">{total.toLocaleString("en-IN")}</span> contributions on GitHub in the last year
                {privateTotal ? `, ${privateTotal.toLocaleString("en-IN")} of them in private repositories` : ""}
                {hfTotal > 0 ? (
                    <>
                        , and <span className="key key-hf" aria-hidden="true" />
                        <span className="now-strong">{hfTotal.toLocaleString("en-IN")}</span> {hfTotal === 1 ? "commit" : "commits"} on Hugging Face
                    </>
                ) : null}
                .{last && clock ? ` The latest was ${daysAgo(last.date, clock)}.` : ""}
            </figcaption>
        </figure>
    );
}

const thumb = (v: Video) => ({ src: `https://i.ytimg.com/vi/${v.id}/oar2.jpg`, width: 1080, height: 1920 });

/** Delays for prints dealt out of a stack: quick at first, slowing as the hand runs out. */
const DEAL = [0, 60, 110, 150, 185, 215, 240, 260];

/**
 * Lets a mouse drag the reel sideways, the way a finger can. A drag that moves more than a few
 * pixels doesn't count as a click, so letting go over a video doesn't open it.
 */
function useDragScroll(ref: React.RefObject<HTMLElement | null>) {
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        let startX = 0;
        let startLeft = 0;
        let down = false;
        let moved = false;
        const onDown = (e: PointerEvent) => {
            if (e.pointerType !== "mouse" || e.button !== 0) return;
            down = true;
            moved = false;
            startX = e.clientX;
            startLeft = el.scrollLeft;
        };
        const onMove = (e: PointerEvent) => {
            if (!down) return;
            const dx = e.clientX - startX;
            if (!moved && Math.abs(dx) < 5) return;
            if (!moved) {
                moved = true;
                el.dataset.dragging = "";
                el.setPointerCapture(e.pointerId);
            }
            el.scrollLeft = startLeft - dx;
        };
        const onUp = () => {
            down = false;
            delete el.dataset.dragging;
        };
        const onClick = (e: MouseEvent) => {
            if (moved) {
                e.preventDefault();
                e.stopPropagation();
                moved = false;
            }
        };
        el.addEventListener("pointerdown", onDown);
        el.addEventListener("pointermove", onMove);
        el.addEventListener("pointerup", onUp);
        el.addEventListener("pointercancel", onUp);
        el.addEventListener("click", onClick, true);
        return () => {
            el.removeEventListener("pointerdown", onDown);
            el.removeEventListener("pointermove", onMove);
            el.removeEventListener("pointerup", onUp);
            el.removeEventListener("pointercancel", onUp);
            el.removeEventListener("click", onClick, true);
        };
    }, [ref]);
}

function Wonders({ now, clock }: { now: Now; clock: number }) {
    // Shorts only: they share one tall frame, and that is most of what the channel posts.
    const vids = now.videos.filter((v) => v.short).slice(0, 12);
    const reel = useRef<HTMLUListElement>(null);
    const [ends, setEnds] = useState({ start: true, end: false });
    useDragScroll(reel);

    useEffect(() => {
        const el = reel.current;
        if (!el) return;
        const check = () => setEnds({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 4 });
        const id = requestAnimationFrame(check);
        el.addEventListener("scroll", check, { passive: true });
        window.addEventListener("resize", check);
        return () => {
            cancelAnimationFrame(id);
            el.removeEventListener("scroll", check);
            window.removeEventListener("resize", check);
        };
    }, []);

    const page = (dir: 1 | -1) => {
        const el = reel.current;
        if (el) el.scrollBy({ left: dir * el.clientWidth * 0.75, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };

    return (
        <div className="wonders">
            <div className="channel">
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny, already square */}
                <img src="/site/iwondered.jpg" alt="" className="channel-logo" />
                <p className="channel-about">{channel.about}</p>
                <p className="channel-links">
                    <a href={channel.youtube} target="_blank" rel="noreferrer" className="ink-link">
                        YouTube
                    </a>
                    <a href={channel.instagram} target="_blank" rel="noreferrer" className="ink-link">
                        Instagram
                    </a>
                </p>
            </div>
            {vids.length > 0 && (
                <div className="reel-turns">
                    <button className="turn" onClick={() => page(-1)} disabled={ends.start} aria-label="Earlier videos">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M14.5 6.5 9 12l5.5 5.5" />
                        </svg>
                    </button>
                    <button className="turn" onClick={() => page(1)} disabled={ends.end} aria-label="More videos">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M9.5 6.5 15 12l-5.5 5.5" />
                        </svg>
                    </button>
                </div>
            )}
            {vids.length > 0 ? (
                <ul className="reel" data-reveal ref={reel}>
                    {vids.map((v, i) => {
                        const t = thumb(v);
                        return (
                            <li key={v.id} className="deal" style={{ ["--i" as string]: i, ["--delay" as string]: `${DEAL[i] ?? 260}ms`, ["--tilt" as string]: `${[-2, 1.5, -1, 2, -1.5, 1][i % 6]}deg` }}>
                                <a href={v.url} target="_blank" rel="noreferrer" className="clip">
                                    <span className="clip-frame">
                                        <Image src={t.src} alt="" width={t.width} height={t.height} sizes="160px" draggable={false} />
                                    </span>
                                    <span className="clip-title">{v.title}</span>
                                    <span className="clip-when">{clock ? ago(v.date, clock) : ""}</span>
                                </a>
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <p className="now-soft">The latest videos didn&apos;t load. They&apos;re all on YouTube.</p>
            )}
            {now.series.length > 0 && <SeriesList series={now.series} clock={clock} />}
        </div>
    );
}

const SERIES_TILT = [-8, 1.5, 7];

/** Each playlist as a little fan of its newest three thumbnails, with its title and size. */
function SeriesList({ series, clock }: { series: Series[]; clock: number }) {
    return (
        <ul className="series" data-reveal>
            {series.map((s, i) => {
                const newest = s.videos[0];
                return (
                    <li key={s.url}>
                        <a href={s.url} target="_blank" rel="noreferrer" className="series-item">
                            <span className="series-fan" aria-hidden="true">
                                {s.videos
                                    .slice(0, 3)
                                    .reverse()
                                    .map((v, k) => {
                                        const t = v.short ? thumb(v) : { src: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`, width: 480, height: 360 };
                                        return (
                                            <span key={v.id} className={`print-land fan-${k}`} style={{ ["--tilt" as string]: `${SERIES_TILT[k]}deg`, ["--delay" as string]: `${i * 90 + [140, 70, 0][k]}ms` }}>
                                                <span className="print">
                                                    <Image src={t.src} alt="" width={t.width} height={t.height} sizes="96px" draggable={false} />
                                                </span>
                                            </span>
                                        );
                                    })}
                            </span>
                            <span className="series-text">
                                <span className="series-title">{s.title}</span>
                                <span className="series-meta">
                                    {s.count ? plural(s.count, "video") : "A playlist"}
                                    {newest && clock ? `, the newest ${ago(newest.date, clock)}` : ""}
                                </span>
                            </span>
                        </a>
                    </li>
                );
            })}
        </ul>
    );
}
