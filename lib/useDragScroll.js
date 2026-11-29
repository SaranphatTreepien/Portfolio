"use client";
import { useEffect } from "react";

// Mouse drag for a horizontal row: press and drag left / right, let go and it glides to a stop.
// Touch and trackpads already scroll the row natively, so only the mouse is handled here.
// A drag longer than a few pixels swallows the click, so letting go over a tile does not open it.

const DRAG_THRESHOLD = 5;
const FRICTION = 0.92;

export function useDragScroll(ref, deps = []) {
    useEffect(() => {
        const row = ref.current;
        if (!row) return;
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        let pointerId = null;
        let startX = 0;
        let startLeft = 0;
        let lastX = 0;
        let lastTime = 0;
        let velocity = 0;
        let dragged = false;
        let glide = 0;

        const stopGlide = () => cancelAnimationFrame(glide);

        const onDown = (event) => {
            if (event.pointerType !== "mouse" || event.button !== 0) return;
            stopGlide();
            pointerId = event.pointerId;
            startX = lastX = event.clientX;
            startLeft = row.scrollLeft;
            lastTime = performance.now();
            velocity = 0;
            dragged = false;
        };

        const onMove = (event) => {
            if (event.pointerId !== pointerId) return;
            const dx = event.clientX - startX;
            if (!dragged && Math.abs(dx) < DRAG_THRESHOLD) return;
            if (!dragged) {
                dragged = true;
                row.setPointerCapture(pointerId);
                row.classList.add("is-dragging");
            }
            row.scrollLeft = startLeft - dx;
            const now = performance.now();
            const dt = Math.max(now - lastTime, 1);
            velocity = (lastX - event.clientX) / dt; // px per ms, positive = moving right through the row
            lastX = event.clientX;
            lastTime = now;
        };

        const onUp = (event) => {
            if (event.pointerId !== pointerId) return;
            pointerId = null;
            row.classList.remove("is-dragging");
            if (!dragged || reduceMotion || performance.now() - lastTime > 80) return;
            // Keep the movement going and let it slow down, like a flick
            let speed = velocity * 16;
            const step = () => {
                speed *= FRICTION;
                if (Math.abs(speed) < 0.5) return;
                row.scrollLeft += speed;
                glide = requestAnimationFrame(step);
            };
            glide = requestAnimationFrame(step);
        };

        // A drag is not a click on the tile it ended on
        const onClick = (event) => {
            if (!dragged) return;
            event.preventDefault();
            event.stopPropagation();
            dragged = false;
        };

        // Links and images would otherwise start the browser's own drag-and-drop
        const onDragStart = (event) => event.preventDefault();

        row.addEventListener("pointerdown", onDown);
        row.addEventListener("pointermove", onMove);
        row.addEventListener("pointerup", onUp);
        row.addEventListener("pointercancel", onUp);
        row.addEventListener("click", onClick, true);
        row.addEventListener("dragstart", onDragStart);
        row.addEventListener("wheel", stopGlide, { passive: true });
        return () => {
            stopGlide();
            row.removeEventListener("pointerdown", onDown);
            row.removeEventListener("pointermove", onMove);
            row.removeEventListener("pointerup", onUp);
            row.removeEventListener("pointercancel", onUp);
            row.removeEventListener("click", onClick, true);
            row.removeEventListener("dragstart", onDragStart);
            row.removeEventListener("wheel", stopGlide);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);
}
