import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { portfolioSystemPrompt } from "@/lib/portfolio-prompt";

const MAX_MESSAGES = 24;
const MAX_CHARS = 2000;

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
