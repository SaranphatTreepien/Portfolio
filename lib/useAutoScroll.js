"use client";
import { useEffect } from "react";

// Slowly drifts a horizontal row on its own, back and forth (it turns around at each end after a short pause).
// Anything the visitor does wins: hovering, pressing, dragging, swiping, the wheel or the arrow buttons pause it,
// and it picks up again from wherever they left the row a few seconds after they stop.
// Off when the row fits, when the tab is hidden, and for visitors who prefer reduced motion.

const RESUME_MS = 3000;
const TURN_PAUSE_MS = 1500;

export function useAutoScroll(ref, { speed = 22, deps = [] } = {}) {
    useEffect(() => {
        const row = ref.current;
        if (!row || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        let frame = 0;
        let last = 0;
        let pos = row.scrollLeft; // kept as a float: scrollLeft alone rounds away slow movement
        let dir = 1;
        let pausedUntil = performance.now() + 1200;
        let hovering = false;
        let pressing = false;
        let expected = -1; // the scrollLeft we set, to tell our own scroll events from the visitor's

        const pauseFor = (ms) => {
            pausedUntil = Math.max(pausedUntil, performance.now() + ms);
        };

        const step = (now) => {
            frame = requestAnimationFrame(step);
            const dt = last ? Math.min(now - last, 64) : 0;
            last = now;
            const max = row.scrollWidth - row.clientWidth;
            if (max <= 4 || hovering || pressing || row.classList.contains("is-dragging") || now < pausedUntil) {
                pos = row.scrollLeft;
                return;
            }
            pos += (dir * speed * dt) / 1000;
            if (pos >= max) {
                pos = max;
                dir = -1;
                pauseFor(TURN_PAUSE_MS);
            } else if (pos <= 0) {
                pos = 0;
                dir = 1;
                pauseFor(TURN_PAUSE_MS);
            }
            const next = Math.round(pos);
            if (next !== row.scrollLeft) {
                expected = next;
                row.scrollLeft = next;
            }
        };

        // A scroll we did not cause (arrow buttons, swipe, wheel, keyboard) means the visitor is driving
        const onScroll = () => {
            if (Math.abs(row.scrollLeft - expected) <= 1) return;
            pos = row.scrollLeft;
            pauseFor(RESUME_MS);
        };
        const onEnter = (e) => {
            if (e.pointerType === "mouse") hovering = true;
        };
        const onLeave = () => {
            hovering = false;
            pauseFor(800);
        };
        const onDown = () => {
            pressing = true;
        };
        const onUp = () => {
            if (!pressing) return;
            pressing = false;
            pauseFor(RESUME_MS);
        };
        const onFocus = () => pauseFor(RESUME_MS * 2);
        const onVisibility = () => {
            last = 0;
        };

        row.addEventListener("scroll", onScroll, { passive: true });
        row.addEventListener("pointerenter", onEnter);
        row.addEventListener("pointerleave", onLeave);
        row.addEventListener("pointerdown", onDown);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
        row.addEventListener("focusin", onFocus);
        document.addEventListener("visibilitychange", onVisibility);
        frame = requestAnimationFrame(step);

        return () => {
            cancelAnimationFrame(frame);
            row.removeEventListener("scroll", onScroll);
            row.removeEventListener("pointerenter", onEnter);
            row.removeEventListener("pointerleave", onLeave);
            row.removeEventListener("pointerdown", onDown);
            window.removeEventListener("pointerup", onUp);
            window.removeEventListener("pointercancel", onUp);
            row.removeEventListener("focusin", onFocus);
            document.removeEventListener("visibilitychange", onVisibility);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);
}
