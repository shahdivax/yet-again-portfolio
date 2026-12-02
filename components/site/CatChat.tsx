"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

type Message = { role: "user" | "model"; text: string };

const STARTERS = ["What has he built with Sanskrit?", "Why did he pretrain a GPT from scratch?", "What is Otto?", "How do I reach him?"];

export function CatChat({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [busy, setBusy] = useState(false);
    const endRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        endRef.current?.scrollIntoView({ block: "end" });
    }, [messages]);

    async function send(text: string) {
        const q = text.trim();
        if (!q || busy) return;
        const history: Message[] = [...messages, { role: "user", text: q }];
        setMessages([...history, { role: "model", text: "" }]);
        setInput("");
        setBusy(true);
        try {
            const res = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ messages: history.slice(-24) }),
            });
            if (res.status === 429) {
                setMessages((m) => [...m.slice(0, -1), { role: "model", text: "Too many questions at once. Wait a minute and ask again." }]);
                return;
            }
            if (!res.ok || !res.body) throw new Error(String(res.status));
            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let full = "";
            for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                full += decoder.decode(value, { stream: true });
                const snapshot = full;
                setMessages((m) => [...m.slice(0, -1), { role: "model", text: snapshot }]);
            }
        } catch {
            setMessages((m) => [
                ...m.slice(0, -1),
                { role: "model", text: `The chat isn't available right now. You can email Divax at divax12345@gmail.com.` },
            ]);
        } finally {
            setBusy(false);
        }
    }

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent side="right" className="w-full sm:max-w-md gap-0 p-0 border-[var(--line)] bg-[var(--bg)] text-[var(--text)]">
                <SheetHeader className="border-b border-[var(--line)] p-5">
                    <SheetTitle className="font-display text-2xl font-normal">Ask the cat</SheetTitle>
                    <SheetDescription className="text-[var(--dim)]">
                        It has read everything Divax has written about himself. It answers with an AI model, so check anything important with him.
                    </SheetDescription>
                </SheetHeader>

                <div className="flex-1 overflow-y-auto p-5 space-y-4 text-[15px] leading-relaxed">
                    {messages.length === 0 && (
                        <div className="flex flex-wrap gap-2">
                            {STARTERS.map((s) => (
                                <Button key={s} variant="outline" size="sm" className="h-auto py-1.5 whitespace-normal text-left border-[var(--line)] bg-transparent" onClick={() => send(s)}>
                                    {s}
                                </Button>
                            ))}
                        </div>
                    )}
                    {messages.map((m, i) => (
                        <div key={i} className={m.role === "user" ? "ml-10 rounded-2xl rounded-br-md bg-[var(--text)] px-4 py-2.5 text-[var(--bg)]" : "cat-reply mr-6"}>
                            {m.role === "user" ? (
                                m.text
                            ) : m.text ? (
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown>
                            ) : (
                                <span className="text-[var(--dim)]">Thinking…</span>
                            )}
                        </div>
                    ))}
                    <div ref={endRef} />
                </div>

                <form
                    className="flex gap-2 border-t border-[var(--line)] p-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        send(input);
                    }}
                >
                    <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about his work" maxLength={2000} className="h-10 border-[var(--line)]" aria-label="Your question" />
                    <Button type="submit" disabled={busy || !input.trim()} className="h-10 px-4 bg-[var(--text)] text-[var(--bg)] hover:bg-[var(--text)]/85">
                        Ask
                    </Button>
                </form>
            </SheetContent>
        </Sheet>
    );
}
