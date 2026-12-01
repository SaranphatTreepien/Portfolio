"use client";

import { useEffect, useState } from "react";
import { useLang } from "../LanguageProvider";

const KEY = "blog-font-size";
export const FONT_MIN = 14;
export const FONT_MAX = 26;
export const FONT_DEFAULT = 18;

// Reader's text size, remembered in localStorage across posts and visits
export function useFontSize() {
    const [size, setSize] = useState(FONT_DEFAULT);
    useEffect(() => {
        try {
            const saved = Number(localStorage.getItem(KEY));
            if (saved >= FONT_MIN && saved <= FONT_MAX) setSize(saved);
        } catch {}
    }, []);
    const update = (next) => {
        const clamped = Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round(next)));
        setSize(clamped);
        try {
            localStorage.setItem(KEY, String(clamped));
        } catch {}
    };
    return [size, update];
}

// A small bar pinned to the bottom of the screen: drag left for smaller text, right for bigger
export default function FontSizeSlider({ size, onChange }) {
    const { tx } = useLang();
    return (
        <div className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-[5px] border border-gray-200 bg-white/95 px-4 py-2 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.35)] backdrop-blur lg:left-auto lg:right-6 lg:translate-x-0">
            <button type="button" onClick={() => onChange(size - 1)} aria-label={tx({ th: "ตัวอักษรเล็กลง", en: "Smaller text" })} className="text-[13px] font-semibold text-gray-500 hover:text-primary">
                A
            </button>
            <input
                type="range"
                min={FONT_MIN}
                max={FONT_MAX}
                step={1}
                value={size}
                onChange={(e) => onChange(Number(e.target.value))}
                aria-label={tx({ th: "ขนาดตัวอักษร", en: "Text size" })}
                className="h-1.5 w-28 cursor-pointer accent-[rgb(var(--b600))] sm:w-36"
            />
            <button type="button" onClick={() => onChange(size + 1)} aria-label={tx({ th: "ตัวอักษรใหญ่ขึ้น", en: "Bigger text" })} className="text-[19px] font-semibold leading-none text-gray-500 hover:text-primary">
                A
            </button>
            <span className="w-7 text-right font-mono text-[11px] tabular-nums text-gray-400">{size}</span>
        </div>
    );
}
