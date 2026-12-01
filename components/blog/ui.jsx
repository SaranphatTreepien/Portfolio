"use client";

import { useLang } from "../LanguageProvider";
import { BLOG_CATEGORIES } from "@/lib/blog";

// Shared button looks for the blog: plain rectangles in the daily accent colour
export const BTN = "inline-flex h-9 items-center gap-1.5 rounded-[5px] px-3.5 text-[13px] font-medium transition-colors disabled:opacity-50";
export const BTN_PRIMARY = `${BTN} bg-brand-600 text-white hover:bg-brand-700`;
export const BTN_SECONDARY = `${BTN} border border-gray-200 bg-white text-primary hover:border-brand-500 hover:text-brand-700`;

export function CategoryTag({ category, className = "" }) {
    const { tx } = useLang();
    const meta = BLOG_CATEGORIES[category];
    if (!meta) return null;
    return (
        <span className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-gray-500 ${className}`}>
            <span className="h-2 w-[3px]" style={{ background: meta.color }} />
            {tx(meta.label)}
        </span>
    );
}

// Small square-cornered label (Draft, Grammar score)
export const Stamp = ({ children, tone = "gray" }) => (
    <span
        className={`inline-flex items-center border px-1.5 py-px font-mono text-[10.5px] uppercase tracking-[0.08em] ${
            tone === "amber" ? "border-amber-300 text-amber-700" : "border-gray-300 text-gray-500"
        }`}
    >
        {children}
    </span>
);
