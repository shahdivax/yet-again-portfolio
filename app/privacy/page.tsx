import type { Metadata } from "next";
import Link from "next/link";
import { person } from "@/components/site/content";

export const metadata: Metadata = {
    title: "Privacy policy · Divax Shah",
    description: "What divaxshah.com collects, the chat assistant, cookies and advertising, and your choices.",
    alternates: { canonical: "/privacy" },
};

const A = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href} className="ink-link" rel="noopener">
        {children}
    </a>
);

export default function Privacy() {
    return (
        <main className="legal">
            <Link href="/" className="ink-link legal-back">← Back to divaxshah.com</Link>
            <h1>Privacy policy</h1>
            <p className="legal-meta">Last updated 15 December 2026</p>

            <p>This policy covers divaxshah.com, the personal website of Divax Shah. It applies to this site only; projects on their own subdomains, such as <A href="https://sticker.divaxshah.com/privacy">sticker.divaxshah.com</A>, have their own policies.</p>

            <h2>What this site collects</h2>
            <p>There are no accounts and no forms. To show the right sky for your time of day, the site works out your rough location (to about 11 km) and time zone from your IP address, using ipapi.co, ipwho.is or the hosting provider&apos;s location headers. That rough location is kept in your browser&apos;s local storage so the page looks right on your next visit, and the sky you pick on the dial is kept in session storage until you close the tab. Neither is sent anywhere else.</p>
            <p>Like most websites, the hosting provider, Vercel, keeps standard request logs (such as IP address, time and the page requested) for security and to keep the site running.</p>

            <h2>The chat assistant</h2>
            <p>If you use &ldquo;Ask my cat&rdquo;, the messages you type are sent to Google&apos;s Gemini API to generate replies. They aren&apos;t stored by this site. Please don&apos;t type anything sensitive.</p>

            <h2>Advertising</h2>
            <p>This site may show ads served by Google AdSense. Third-party vendors, including Google, use cookies to serve ads based on your previous visits to this and other websites. Google&apos;s use of advertising cookies enables it and its partners to serve ads based on your visits to this site and/or other sites on the internet.</p>
            <p>You can opt out of personalised advertising in <A href="https://adssettings.google.com">Google&apos;s Ads Settings</A>, or opt out of some third-party vendors&apos; use of cookies at <A href="https://www.aboutads.info/choices/">aboutads.info</A>. Visitors in the European Economic Area, the UK and Switzerland are asked for consent before personalised ads are shown. See <A href="https://policies.google.com/technologies/partner-sites">how Google uses data from sites that use its services</A>.</p>

            <h2>Children</h2>
            <p>This site isn&apos;t directed at children under 13, and doesn&apos;t knowingly collect personal information from them.</p>

            <h2>Your choices</h2>
            <ul>
                <li>You can block or delete cookies and site storage in your browser settings. The site still works without them.</li>
                <li>For any question about your data, email <A href={`mailto:${person.email}`}>{person.email}</A> or message <A href="https://x.com/divax_shah_">@divax_shah_</A> on X.</li>
            </ul>

            <h2>Changes</h2>
            <p>If this policy changes, this page and the date above will be updated.</p>
        </main>
    );
}
