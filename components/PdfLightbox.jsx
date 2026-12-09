"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FaSearchMinus, FaSearchPlus, FaExternalLinkAlt, FaTimes } from "react-icons/fa";
import { loadPdfPage, redrawPage } from "@/lib/pdfPreview";

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const STEP = 1.5;
const clampZoom = (z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

// Full-screen view of page 1 of a PDF. It opens fitted to the screen and zooms up to 3x
// (the buttons, + and - keys, ctrl + mouse wheel or a trackpad pinch, or a click on the page).
// Every zoom level is drawn again from the PDF at the screen's real pixel density, so text stays sharp
// instead of being an enlarged picture.
// labels: { zoomIn, zoomOut, fit, open, close }
export default function PdfLightbox({ src, onClose, labels }) {
    const scrollRef = useRef(null);
    const canvasRef = useRef(null);
    const [page, setPage] = useState(null);
    const [aspect, setAspect] = useState(1.294); // height / width; A4 until the PDF is loaded
    const [fitWidth, setFitWidth] = useState(0);
    const [zoom, setZoom] = useState(1);
    const [ready, setReady] = useState(false);
    const zoomRef = useRef(1);
    zoomRef.current = zoom;
    // The point of the page (fractions fx, fy) to keep under the screen point (cx, cy) after a zoom
    const anchor = useRef(null);

    const cssWidth = Math.round(fitWidth * zoom);

    useEffect(() => {
        let cancelled = false;
        loadPdfPage(src)
            .then((p) => {
                if (cancelled) return;
                const { width, height } = p.getViewport({ scale: 1 });
                setAspect(height / width);
                setPage(p);
            })
            .catch((err) => console.error("PDF load error:", err));
        return () => {
            cancelled = true;
        };
    }, [src]);

    // Fitted size: the whole page on screen
    useEffect(() => {
        const fit = () =>
            setFitWidth(Math.floor(Math.min(window.innerWidth * 0.95, (window.innerHeight * 0.9) / aspect)));
        fit();
        window.addEventListener("resize", fit);
        return () => window.removeEventListener("resize", fit);
    }, [aspect]);

    // Draw for the current size. Never fewer pixels than twice the fitted size, so a phone's own pinch zoom
    // on the fitted page stays readable too.
    useEffect(() => {
        if (!page || !cssWidth) return;
        let cancelled = false;
        let task = null;
        const timer = setTimeout(async () => {
            const dpr = window.devicePixelRatio || 1;
            const pixelWidth = Math.round(Math.max(cssWidth, fitWidth * 2) * dpr);
            const canvas = canvasRef.current;
            if (!canvas || (canvas.width === pixelWidth && ready)) return;
            try {
                task = redrawPage(page, canvas, pixelWidth);
                await task.promise;
                if (!cancelled) setReady(true);
            } catch (err) {
                if (err?.name !== "RenderingCancelledException") console.error("PDF render error:", err);
            }
        }, ready ? 150 : 0);
        return () => {
            cancelled = true;
            clearTimeout(timer);
            task?.cancel();
        };
        // `ready` only picks the delay; leaving it out avoids drawing twice
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, cssWidth, fitWidth]);

    // After a zoom, scroll so the anchored point of the page is back under the pointer
    useLayoutEffect(() => {
        const a = anchor.current;
        const canvas = canvasRef.current;
        const box = scrollRef.current;
        if (!a || !canvas || !box) return;
        anchor.current = null;
        const r = canvas.getBoundingClientRect();
        box.scrollLeft += r.left + a.fx * r.width - a.cx;
        box.scrollTop += r.top + a.fy * r.height - a.cy;
    }, [cssWidth]);

    const zoomAt = (next, cx, cy) => {
        const z = clampZoom(next);
        if (z === zoomRef.current) return;
        const canvas = canvasRef.current;
        if (canvas) {
            if (cx === undefined) {
                cx = window.innerWidth / 2;
                cy = window.innerHeight / 2;
            }
            const r = canvas.getBoundingClientRect();
            const clamp01 = (v) => Math.min(1, Math.max(0, v));
            anchor.current = { fx: clamp01((cx - r.left) / r.width), fy: clamp01((cy - r.top) / r.height), cx, cy };
        }
        setZoom(z);
    };
    const zoomAtRef = useRef(zoomAt);
    zoomAtRef.current = zoomAt;
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    // Keys, and ctrl + wheel (also what a trackpad pinch sends); the page itself must not zoom or scroll
    useEffect(() => {
        const onKey = (e) => {
            if (e.key === "Escape") onCloseRef.current();
            else if (e.key === "+" || e.key === "=") zoomAtRef.current(zoomRef.current * STEP);
            else if (e.key === "-") zoomAtRef.current(zoomRef.current / STEP);
            else if (e.key === "0") zoomAtRef.current(1);
        };
        const box = scrollRef.current;
        const onWheel = (e) => {
            if (!e.ctrlKey && !e.metaKey) return;
            e.preventDefault();
            zoomAtRef.current(zoomRef.current * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
        };
        window.addEventListener("keydown", onKey);
        box?.addEventListener("wheel", onWheel, { passive: false });
        const { overflow } = document.body.style;
        document.body.style.overflow = "hidden";
        return () => {
            window.removeEventListener("keydown", onKey);
            box?.removeEventListener("wheel", onWheel);
            document.body.style.overflow = overflow;
        };
    }, []);

    const button =
        "flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-30 disabled:hover:bg-white/10";

    return (
        <div className="fixed inset-0 z-[100] bg-black/90" role="dialog" aria-modal="true">
            <div ref={scrollRef} className="absolute inset-0 overflow-auto overscroll-contain">
                {/* Clicking around the page closes; w-max lets a zoomed page scroll in every direction */}
                <div
                    className="flex min-h-full w-max min-w-full items-center justify-center p-4 pt-16 sm:pt-4"
                    onClick={(e) => e.target === e.currentTarget && onClose()}
                >
                    <canvas
                        ref={canvasRef}
                        onClick={(e) => zoomAt(zoom > 1 ? 1 : 2, e.clientX, e.clientY)}
                        className={`block rounded bg-white shadow-2xl ${zoom > 1 ? "cursor-zoom-out" : "cursor-zoom-in"}`}
                        style={{
                            width: cssWidth,
                            height: Math.round(cssWidth * aspect),
                            opacity: ready ? 1 : 0,
                            transition: "opacity 0.2s",
                        }}
                    />
                </div>
            </div>
            {!ready && (
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-white/70">
                    Loading…
                </span>
            )}

            <div className="absolute right-3 top-3 flex items-center gap-2 rounded-full bg-black/60 p-1.5 backdrop-blur">
                <button type="button" className={button} onClick={() => zoomAt(zoom / STEP)} disabled={zoom <= MIN_ZOOM} aria-label={labels.zoomOut} title={labels.zoomOut}>
                    <FaSearchMinus />
                </button>
                <button
                    type="button"
                    className="min-w-[3.5rem] rounded-full px-2 text-sm tabular-nums text-white/90 hover:bg-white/10"
                    onClick={() => zoomAt(1)}
                    aria-label={labels.fit}
                    title={labels.fit}
                >
                    {Math.round(zoom * 100)}%
                </button>
                <button type="button" className={button} onClick={() => zoomAt(zoom * STEP)} disabled={zoom >= MAX_ZOOM} aria-label={labels.zoomIn} title={labels.zoomIn}>
                    <FaSearchPlus />
                </button>
                {/* The browser's own PDF viewer draws text as text: sharp at any zoom */}
                <a href={src} target="_blank" rel="noopener noreferrer" className={button} aria-label={labels.open} title={labels.open}>
                    <FaExternalLinkAlt className="text-sm" />
                </a>
                <button type="button" className={button} onClick={onClose} aria-label={labels.close} title={labels.close}>
                    <FaTimes />
                </button>
            </div>
        </div>
    );
}
