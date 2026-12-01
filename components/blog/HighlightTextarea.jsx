"use client";

import { forwardRef, useRef } from "react";

const isWordChar = (ch) => Boolean(ch) && /[A-Za-z0-9'’]/.test(ch);

// First whole-word match of quote in text from `from` (case-insensitive): "go" must not match inside "Google"
export function findQuote(text, quote, from = 0) {
    const lower = String(text || "").toLowerCase();
    const q = String(quote || "").toLowerCase();
    if (!q) return -1;
    let at = lower.indexOf(q, from);
    while (at !== -1) {
        const okStart = !isWordChar(q[0]) || !isWordChar(lower[at - 1]);
        const okEnd = !isWordChar(q[q.length - 1]) || !isWordChar(lower[at + q.length]);
        if (okStart && okEnd) return at;
        at = lower.indexOf(q, at + 1);
    }
    return -1;
}

// Where each quote sits in the current text (first match, case-insensitive, no overlaps).
// A quote that can no longer be found was probably fixed.
export function locateQuotes(text, issues) {
    const taken = [];
    const found = {};
    for (const issue of issues) {
        const q = issue.quote;
        if (!q) continue;
        let from = 0;
        let at = -1;
        while ((at = findQuote(text, q, from)) !== -1) {
            const end = at + q.length;
            if (!taken.some(([s, e]) => at < e && end > s)) break;
            from = at + 1;
        }
        if (at === -1) continue;
        taken.push([at, at + q.length]);
        found[issue.id] = { start: at, end: at + q.length };
    }
    return found;
}

// A textarea that grows with its text (no measuring: the copy behind it sets the height) and can underline ranges.
// The marks are drawn on a copy of the text behind the (transparent) textarea, so typing stays native.
const HighlightTextarea = forwardRef(function HighlightTextarea({ value, onChange, issues = [], activeId, className = "", ...rest }, ref) {
    const inner = useRef(null);
    const setRefs = (el) => {
        inner.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref) ref.current = el;
    };

    const spots = locateQuotes(value, issues);
    const ranges = Object.entries(spots)
        .map(([id, r]) => ({ id, ...r }))
        .sort((a, b) => a.start - b.start);

    const parts = [];
    let pos = 0;
    for (const r of ranges) {
        if (r.start > pos) parts.push(value.slice(pos, r.start));
        parts.push(
            <mark key={r.id} className={`rounded-sm text-transparent ${r.id === activeId ? "bg-amber-300/80" : "bg-amber-200/60 dark:bg-amber-400/30"} [box-shadow:inset_0_-2px_0_rgb(245_158_11)]`}>
                {value.slice(r.start, r.end)}
            </mark>
        );
        pos = r.end;
    }
    // The trailing space keeps a final empty line tall; an empty field takes the placeholder's height
    parts.push((value ? value.slice(pos) : rest.placeholder || "") + " ");

    const shared = `w-full whitespace-pre-wrap break-words ${className}`;
    return (
        <div className="relative">
            {/* The copy sits in the flow and sets the height; the textarea lies on top of it */}
            <div aria-hidden="true" className={`${shared} pointer-events-none border-transparent text-transparent`}>
                {parts}
            </div>
            <textarea ref={setRefs} value={value} onChange={onChange} rows={1} className={`${shared} absolute inset-0 block h-full resize-none overflow-hidden bg-transparent outline-none`} {...rest} />
        </div>
    );
});

export default HighlightTextarea;
