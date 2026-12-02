import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { portfolioSystemPrompt } from "@/lib/portfolio-prompt";

const MAX_MESSAGES = 24;
const MAX_CHARS = 2000;
const MAX_TOTAL_CHARS = 16000;

/**
 * The Gemini key never leaves the server, but anyone can call this route and spend its quota.
 * Two cheap guards: requests must come from this site's own pages, and each visitor gets a
 * handful of questions a minute. The counter lives in memory, so it's per server instance and
 * resets on deploys: it stops casual abuse, not a determined attacker. The real backstop is a
 * spending limit on the key in Google AI Studio.
 */
const WINDOW_MS = 60_000;
const PER_WINDOW = 8;
const seen = new Map<string, number[]>();

function tooMany(ip: string) {
    const now = Date.now();
    const recent = (seen.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
    recent.push(now);
    seen.set(ip, recent);
    if (seen.size > 5000) for (const [k, v] of seen) if (now - v[v.length - 1] > WINDOW_MS) seen.delete(k);
    return recent.length > PER_WINDOW;
}

function fromThisSite(request: Request) {
    const origin = request.headers.get("origin");
    if (!origin) return false;
    try {
        return new URL(origin).host === request.headers.get("host");
    } catch {
        return false;
    }
}

type ChatMessage = {
    role: "user" | "model";
    text: string;
};

function isChatMessage(value: unknown): value is ChatMessage {
    if (!value || typeof value !== "object") return false;
    const message = value as ChatMessage;
    return (
        (message.role === "user" || message.role === "model") &&
        typeof message.text === "string" &&
        message.text.length > 0 &&
        message.text.length <= MAX_CHARS
    );
}

export async function POST(request: Request) {
    if (!fromThisSite(request)) {
        return NextResponse.json({ error: "Requests must come from divaxshah.com." }, { status: 403 });
    }
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown";
    if (tooMany(ip)) {
        return NextResponse.json({ error: "Too many questions at once. Wait a minute and ask again." }, { status: 429, headers: { "Retry-After": "60" } });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return NextResponse.json(
            { error: "Gemini API key is not configured on the server." },
            { status: 500 }
        );
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const messages = (body as { messages?: unknown }).messages;
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
        return NextResponse.json({ error: "Invalid message history." }, { status: 400 });
    }
    if (!messages.every(isChatMessage) || messages[messages.length - 1].role !== "user") {
        return NextResponse.json({ error: "Invalid message history." }, { status: 400 });
    }
    if (messages.reduce((n, m) => n + m.text.length, 0) > MAX_TOTAL_CHARS) {
        return NextResponse.json({ error: "This conversation is too long. Start a new one." }, { status: 413 });
    }

    const ai = new GoogleGenAI({ apiKey });

    try {
        const stream = await ai.models.generateContentStream({
            model: "gemini-2.5-flash",
            contents: messages.map((message) => ({
                role: message.role,
                parts: [{ text: message.text }],
            })),
            config: {
                systemInstruction: portfolioSystemPrompt,
                thinkingConfig: { thinkingBudget: 0 },
            },
        });

        const encoder = new TextEncoder();
        const readable = new ReadableStream({
            async start(controller) {
                try {
                    for await (const chunk of stream) {
                        const text = chunk.text;
                        if (text) controller.enqueue(encoder.encode(text));
                    }
                    controller.close();
                } catch (error) {
                    controller.error(error);
                }
            },
        });

        return new Response(readable, {
            headers: {
                "Content-Type": "text/plain; charset=utf-8",
                "Cache-Control": "no-store",
            },
        });
    } catch (error) {
        console.error("[Chat API] Error:", error);
        return NextResponse.json({ error: "Chat request failed." }, { status: 502 });
    }
}
