// Every claim here is checked against the model cards on Hugging Face and the product sites.

export const person = {
    name: "Divax Shah",
    email: "divax12345@gmail.com",
    resume: "https://huggingface.co/datasets/diabolic6045/divax-portfolio/resolve/main/public/resume.pdf",
};

export const links = [
    { label: "GitHub", href: "https://github.com/shahdivax" },
    { label: "Hugging Face", href: "https://huggingface.co/diabolic6045" },
    { label: "YouTube", href: "https://www.youtube.com/@iwondered-djs" },
    { label: "Instagram", href: "https://www.instagram.com/iwondered_djs/" },
    { label: "X", href: "https://x.com/divax_shah_" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/divax-shah/" },
    { label: "Résumé", href: "https://huggingface.co/datasets/diabolic6045/divax-portfolio/resolve/main/public/resume.pdf" },
];

export const channel = {
    name: "I Wondered",
    youtube: "https://www.youtube.com/@iwondered-djs",
    instagram: "https://www.instagram.com/iwondered_djs/",
    about: "Short videos about questions I couldn't leave alone: where idioms come from, how space and tech actually work, everyday whys, and the robot I'm building at home.",
};

export type Link = { label: string; href: string };
export type Part = { title: string; body: string; href: string };

export type Work = {
    title: string;
    year: string;
    /** Illustrations in /site/art, without the extension. More than one fans out as a stack. */
    art: string[];
    body: string;
    links: Link[];
    parts?: Part[];
};

/** The two things I'd show first. */
export const features: Work[] = [
    {
        title: "Otto",
        year: "building now",
        art: ["w-otto"],
        body: "A small walking robot I'm building at home. A Raspberry Pi 5 runs it, MG995 servos on a PCA9685 board move its 3D-printed legs, a Pi camera lets it see, and Gemma 3 1B through Ollama does the talking. I started with no electronics knowledge at all. The goal is something as expressive as EMO, and I'm filming every step.",
        links: [
            { label: "Watch the build", href: "https://www.youtube.com/playlist?list=PLYVUPlpHemvU" },
            { label: "The 3D printing series", href: "https://www.youtube.com/playlist?list=PLK2IHQTf3RuE" },
        ],
    },
    {
        title: "Sanskrit models",
        year: "2025",
        art: ["w-whisper", "w-ocr", "w-tokenizer"],
        body: "Most language models read Sanskrit badly. I've been building the pieces they're missing, one at a time.",
        links: [],
        parts: [
            {
                title: "Sanskrit OCR",
                body: "Qwen2.5-VL 7B, fine-tuned to read printed Sanskrit from images. 86% character accuracy on 314 test images.",
                href: "https://huggingface.co/diabolic6045/Sanskrit-Qwen2.5-VL-7B-Instruct-OCR",
            },
            {
                title: "GitaWhisper",
                body: "Whisper Tiny trained on 671 recited verses of the Bhagavad Gita. It writes what it hears in IAST, with about half the character errors of the original.",
                href: "https://huggingface.co/diabolic6045/GitaWhisper-tiny",
            },
            {
                title: "Sanskrit tokenizer",
                body: "A 120,000-token vocabulary for Sanskrit and English. A line that costs Qwen's tokenizer 36 tokens costs this one 8.",
                href: "https://huggingface.co/diabolic6045/Sanskrit-English-qwen2-tokenizer",
            },
            {
                title: "Sanskrit translation",
                body: "Qwen2.5 7B, tuned to translate between Sanskrit and English and to transliterate Devanagari into IAST.",
                href: "https://huggingface.co/diabolic6045/Sanskrit-qwen-7B-Translate-v2",
            },
        ],
    },
];

export const minors: Work[] = [
    {
        title: "The Last Diya",
        year: "2026",
        art: ["w-diya"],
        body: "A Souls-like action RPG from Indian folklore that runs free in the browser. You carry the last flame out of the Great Pyre, and dawn stops coming. Six regions with no loading screens, 15 bosses, 12 weapons, full voice acting and five endings, built in Phaser 4 and TypeScript.",
        links: [
            { label: "Play it", href: "https://the-last-diya.divaxshah.com/play" },
            { label: "▶ Watch the trailer", href: "/site/video/the-last-diya-trailer.mp4" },
        ],
    },
    {
        title: "peel.",
        year: "2026",
        art: ["w-peel"],
        body: "Turns any clip, GIF or X, Giphy or Tenor link into an animated WhatsApp sticker, made on your device. It went viral on launch day: about 1.28M views on X and 5,736 people on the site at once. 38,079 visitors in its first week.",
        links: [
            { label: "sticker.divaxshah.com", href: "https://sticker.divaxshah.com" },
            { label: "X video downloader", href: "https://sticker.divaxshah.com/x-video-downloader" },
            { label: "▶ Watch the launch night", href: "/site/video/peel-launch.mp4" },
        ],
    },
    {
        title: "Ion",
        year: "2025",
        art: ["w-ion"],
        body: "A 100M-parameter GPT I wrote and pretrained from scratch on FineWeb, with DeepSpeed ZeRO-2 so it fits on consumer GPUs. Twelve layers, a 512-token context.",
        links: [{ label: "Model", href: "https://huggingface.co/diabolic6045/Ion-LLM-Base" }],
    },
    {
        title: "Rented Souls",
        year: "2025",
        art: ["w-souls"],
        body: "Two AI products I built and run on my own. Avatars turns a photo into avatars in many styles, then into talking videos. Everything turns one prompt into an image, a video and music, paid from one credit wallet, and takes prompts in Hindi, Gujarati or Tamil.",
        links: [
            { label: "Everything", href: "https://rentedsouls.divaxshah.com" },
            { label: "Avatars", href: "https://soul.divaxshah.com" },
        ],
    },
    {
        title: "Flux sticker LoRA",
        year: "2024",
        art: ["w-sticker-lora"],
        body: "A LoRA that makes FLUX.1-dev draw die-cut stickers when a prompt ends with \"5t1cker 5ty1e\". It's my most-liked model: 31 likes, 9,261 downloads, and 65 Hugging Face Spaces use it.",
        links: [{ label: "Model", href: "https://huggingface.co/diabolic6045/Flux_Sticker_Lora" }],
    },
];

export const smaller = {
    text: "A Flux LoRA for wallpapers, a C-3PO voice for XTTS-v2, and a Gemma 2 adapter that plays chess.",
    href: "https://huggingface.co/diabolic6045",
};

export const path = [
    {
        place: "Avinyaa Edtech",
        role: "AI/ML developer",
        years: "2025 to now",
        body: "A grammar model trained from scratch, AI-text detection in six languages, humanizer models, and the GPU servers that run them.",
    },
    {
        place: "Thinkbiz Technology",
        role: "Python developer",
        years: "2024 to 2025",
        body: "For a team in Japan: OCR and LLM pipelines that read invoices and receipts, and a RAG chatbot built from 17 agents, with SQL access, permissions and citations.",
    },
    {
        place: "DMI Finance",
        role: "Synthetic data intern",
        years: "2024",
        body: "Synthetic structured data, with deduplication, embeddings and small Gradio tools for the team.",
    },
    {
        place: "Parul University",
        role: "B.Tech, computer science",
        years: "",
        body: "",
    },
];
