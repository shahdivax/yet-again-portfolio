"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Loader2, MessageCircle, X, RotateCcw, Terminal } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useTheme } from "next-themes";

interface Message {
    role: "user" | "model";
    parts: { text: string }[];
}


const ThinkingIndicator = ({ isDark }: { isDark: boolean }) => {
    const emojis = ["🤔", "🧐", "💭", "⚙️", "🔧", "(⌐■_■)", "(>_<)", "(-_-)", "(O_O)", "(•_•)", "¯\\_(ツ)_/¯", "🤖", "⚡", "🔍", "🧠"];
    const [emojiIndex, setEmojiIndex] = useState(0);
    const [dots, setDots] = useState("");

    useEffect(() => {
        setEmojiIndex(Math.floor(Math.random() * emojis.length));
        const emojiInterval = setInterval(() => {
            setEmojiIndex(Math.floor(Math.random() * emojis.length));
        }, 600);
        
        const dotInterval = setInterval(() => {
            setDots(prev => prev.length >= 3 ? "" : prev + ".");
        }, 200);

        return () => {
            clearInterval(emojiInterval);
            clearInterval(dotInterval);
        };
    }, []);

    return <span className={`font-mono ${isDark ? "text-amber-500/80" : "text-orange-600/80"}`}>{emojis[emojiIndex]}{dots}</span>;
};

export function ChatBot() {
    const { theme } = useTheme();
    const [mounted, setMounted] = useState(false);
    const isDark = mounted && theme === "dark";

    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleNewChat = () => {
        setMessages([]);
    };

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMessage: Message = {
            role: "user",
            parts: [{ text: input }],
        };
        const history = [...messages, userMessage];

        setMessages([...history, { role: "model", parts: [{ text: "" }] }]);
        setInput("");
        setIsLoading(true);

        try {
            const response = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    messages: history.map((message) => ({
                        role: message.role,
                        text: message.parts[0].text,
                    })),
                }),
            });

            if (!response.ok || !response.body) {
                throw new Error("Chat request failed");
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let fullResponse = "";

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                fullResponse += decoder.decode(value, { stream: true });
                const nextText = fullResponse;
                setMessages(prevMessages => {
                    const newMessages = [...prevMessages];
                    const lastMessage = newMessages[newMessages.length - 1];
                    if (lastMessage && lastMessage.role === "model") {
                        lastMessage.parts[0].text = nextText;
                    }
                    return newMessages;
                });
            }
        } catch (error) {
            console.error("Error streaming response:", error);
            setMessages(prev => {
                const newMessages = [...prev];
                const lastMessage = newMessages[newMessages.length - 1];
                if (lastMessage && lastMessage.role === "model") {
                    lastMessage.parts[0].text = "SYSTEM ERROR. CONNECTION TERMINATED.";
                }
                return newMessages;
            });
        } finally {
            setIsLoading(false);
        }
    }

    const suggestedQuestions = [
        "What are his AI specializations?",
        "Details on the Sanskrit Qwen models?",
        "Tell me about Lore Keeper and World Sim.",
        "What is his experience in AI Infrastructure?",
    ];

    if (!mounted) return null;

    return (
        <>
            {/* Toggle Button */}
            <div className="fixed bottom-6 right-6 z-[100001] block">
                
                                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className={`flex items-center justify-center gap-2 p-3.5 sm:px-4 sm:py-3 rounded-[4px] transition-all relative z-10 backdrop-blur-md ${
                        isDark
                            ? "bg-white/50 text-black border border-white/30 shadow-[0_4px_14px_0_rgba(255,255,255,0.05)] hover:shadow-[0_6px_20px_rgba(255,255,255,0.1)] hover:-translate-y-0.5"
                            : "bg-black/50 text-white border border-black/30 shadow-[0_4px_14px_0_rgba(0,0,0,0.1)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.15)] hover:-translate-y-0.5"
                    }`}
                >
                    {isOpen ? (
                        <>
                            <X size={20} />
                            
                        </>
                    ) : (
                        <>
                            <Terminal size={20} />
                            
                        </>
                    )}
                </button>
            </div>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className={`fixed bottom-24 right-6 z-[100001] w-[min(500px,calc(100vw-48px))] h-[min(650px,calc(100vh-120px))] flex flex-col overflow-hidden transition-all duration-300 font-mono text-sm sm:text-base ${
                            isDark 
                                ? "bg-zinc-900/95 backdrop-blur-md border border-zinc-800 shadow-2xl rounded-[4px]" 
                                : "bg-zinc-50/95 backdrop-blur-md border border-zinc-200 shadow-xl rounded-[4px]"
                        }`}
                    >
                        {/* Terminal Window Header */}
                        <div className={`flex items-center justify-between px-4 py-2 select-none ${isDark ? "bg-zinc-900 border-b border-zinc-800" : "bg-zinc-100 border-b border-zinc-200"}`}>
                            <div className="flex space-x-2">
                                <div className="w-3 h-3 rounded-full bg-red-500 cursor-pointer hover:bg-red-600 transition-colors" onClick={() => setIsOpen(false)} title="Close" />
                                <div className="w-3 h-3 rounded-full bg-yellow-500 cursor-pointer hover:bg-yellow-600 transition-colors" onClick={handleNewChat} title="Clear Terminal" />
                                <div className="w-3 h-3 rounded-full bg-green-500" />
                            </div>
                            <div className={`text-xs ${isDark ? "text-zinc-500" : "text-zinc-500"}`}>
                                AI CoRE — bash — 80x24
                            </div>
                            <div className="w-10 flex justify-end">
                                {isLoading && <Loader2 size={14} className={`animate-spin ${isDark ? "text-zinc-500" : "text-zinc-500"}`} />}
                            </div>
                        </div>

                        {/* Terminal Body */}
                        <div 
                            className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-4 scrollbar-hide" 
                            onClick={() => document.getElementById("terminal-input")?.focus()}
                        >
                            {/* Startup text */}
                            <div className={`${isDark ? "text-zinc-400" : "text-zinc-500"} mb-2`}>
                                <p className="mb-1">AI CoRE [v.4.0.0-rc.2]</p>
                                
                                <p className="mb-2">Type your query to interact with the AI core, or select a prompt:</p>
                                <div className="flex flex-col gap-1.5 ml-2">
                                    {suggestedQuestions.map((q, i) => (
                                        <button 
                                            key={i} 
                                            onClick={() => setInput(q)} 
                                            className={`text-left w-fit transition-colors hover:underline ${isDark ? "text-emerald-400/80 hover:text-emerald-300" : "text-emerald-600/80 hover:text-emerald-700"}`}
                                        >
                                            &gt; {q}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Messages */}
                            {messages.map((m, i) => (
                                <div key={i} className="flex flex-col gap-1 w-full">
                                    <div className="flex flex-col sm:flex-row sm:gap-2">
                                        <span className={`shrink-0 ${m.role === "user" ? (isDark ? "text-emerald-400/80" : "text-emerald-600/80") : (isDark ? "text-amber-500/80" : "text-orange-600/80")}`}>
                                            {m.role === "user" ? "visitor@portfolio:~$" : "ai@divax:~#"}
                                        </span>
                                        {m.role === "user" ? (
                                            <span className={`flex-1 break-words whitespace-pre-wrap ${isDark ? "text-zinc-100" : "text-zinc-900"}`}>{m.parts[0].text}</span>
                                        ) : (
                                            <div className={`prose prose-sm max-w-none flex-1 font-mono break-words ${isDark ? "dark:prose-invert text-zinc-300" : "text-zinc-800"}`}>
                                                {m.parts[0].text ? (
                                                    <ReactMarkdown
                                                        remarkPlugins={[remarkGfm]}
                                                        components={{
                                                            p: ({node, ...props}) => <p className="m-0 leading-relaxed inline-block" {...props} />,
                                                            a: ({node, ...props}) => <a className={`${isDark ? "text-amber-500/80" : "text-orange-600/80"} hover:underline underline-offset-4 decoration-dashed`} target="_blank" rel="noopener noreferrer" {...props} />,
                                                            ul: ({node, ...props}) => <ul className="pl-4 m-0 list-square" {...props} />,
                                                            li: ({node, ...props}) => <li className="m-0 marker:text-zinc-500" {...props} />,
                                                            strong: ({node, ...props}) => <strong className={`${isDark ? "text-white" : "text-black"} font-bold`} {...props} />,
                                                            code: ({node, inline, className, children, ...props}: any) => {
                                                                const match = /language-(\w+)/.exec(className || '');
                                                                return inline ? (
                                                                    <code className={`${isDark ? "bg-zinc-800 text-green-300" : "bg-zinc-200 text-blue-700"} px-1.5 py-0.5 rounded-sm`} {...props}>
                                                                        {children}
                                                                    </code>
                                                                ) : (
                                                                    <pre className={`${isDark ? "bg-zinc-800/50 border-zinc-700" : "bg-zinc-100/50 border-zinc-200"} border p-3 rounded-md overflow-x-auto mt-2 mb-2`}>
                                                                        <code className={className} {...props}>
                                                                            {children}
                                                                        </code>
                                                                    </pre>
                                                                )
                                                            }
                                                        }}
                                                    >
                                                        {m.parts[0].text}
                                                    </ReactMarkdown>
                                                ) : (
                                                    <ThinkingIndicator isDark={isDark} />
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                            
                            {/* Input Line */}
                            <div className="flex flex-col sm:flex-row sm:gap-2 items-start sm:items-center mt-2">
                                <span className={`shrink-0 ${isDark ? "text-emerald-400/80" : "text-emerald-600/80"}`}>
                                    visitor@portfolio:~$
                                </span>
                                <form onSubmit={handleSubmit} className="flex-1 w-full flex">
                                    <textarea
                                        id="terminal-input"
                                        value={input}
                                        onChange={(e) => {
                                            setInput(e.target.value);
                                            e.target.style.height = 'auto';
                                            e.target.style.height = e.target.scrollHeight + 'px';
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && !e.shiftKey) {
                                                e.preventDefault();
                                                handleSubmit(e as any);
                                            }
                                        }}
                                        className={`flex-1 bg-transparent border-none outline-none w-full resize-none overflow-hidden ${isDark ? "text-zinc-100 placeholder:text-zinc-700" : "text-zinc-900 placeholder:text-zinc-400"}`}
                                        disabled={isLoading}
                                        autoComplete="off"
                                        spellCheck="false"

                                        rows={1}
                                        placeholder={isLoading ? "" : "..."}
                                        style={{ minHeight: "24px", paddingTop: "2px" }}
                                    />
                                </form>
                            </div>
                            <div ref={messagesEndRef} className="h-4 shrink-0" />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
