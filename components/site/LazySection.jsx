"use client";

import { useEffect, useRef, useState } from "react";

// Holds a heavy home-page section back until it is needed, so the first load stays light.
// It mounts when the visitor scrolls near it, or once the browser is idle after load, whichever comes first,
// so the page has its full height before anyone jumps to it from the menu.
// Until then a placeholder of about the right height keeps the id, so /#Activities and the menu still find it.
// The section passed in must carry the same id itself.

const IDLE_FALLBACK_MS = 2500;

export default function LazySection({ id, minHeight = 800, children }) {
    const placeholderRef = useRef(null);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        if (mounted) return;
        const mount = () => setMounted(true);

        // Arriving with this section's hash: show it right away
        if (window.location.hash.slice(1) === id) return mount();

        const observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && mount(), {
            rootMargin: "1200px 0px",
        });
        if (placeholderRef.current) observer.observe(placeholderRef.current);

        const idle = window.requestIdleCallback
            ? window.requestIdleCallback(mount, { timeout: IDLE_FALLBACK_MS })
            : window.setTimeout(mount, IDLE_FALLBACK_MS);

        return () => {
            observer.disconnect();
            if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
            else window.clearTimeout(idle);
        };
    }, [id, mounted]);

    if (mounted) return children;
    return <div id={id} ref={placeholderRef} aria-hidden="true" className="scroll-mt-16 lg:scroll-mt-0" style={{ minHeight }} />;
}
