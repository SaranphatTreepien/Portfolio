"use client";
import { useEffect, useRef } from "react";

// Small browser events that tie the admin tools together:
//   openAdmin("activity" | "badge" | "skills" | "chooser" | "login", payload) opens a form in the one AdminHost
//   dataChanged("activities" | "credentials" | "experiences") tells lists on the page to load again

const OPEN = "portfolio:admin-open";
const CHANGED = "portfolio:data-changed";

export const openAdmin = (type, payload = null) => window.dispatchEvent(new CustomEvent(OPEN, { detail: { type, payload } }));

export const dataChanged = (...kinds) => window.dispatchEvent(new CustomEvent(CHANGED, { detail: { kinds } }));

export function useAdminOpen(handler) {
    const ref = useRef(handler);
    ref.current = handler;
    useEffect(() => {
        const listener = (e) => ref.current(e.detail);
        window.addEventListener(OPEN, listener);
        return () => window.removeEventListener(OPEN, listener);
    }, []);
}

export function useDataChanged(kind, handler) {
    const ref = useRef(handler);
    ref.current = handler;
    useEffect(() => {
        const listener = (e) => {
            if (e.detail?.kinds?.includes(kind)) ref.current();
        };
        window.addEventListener(CHANGED, listener);
        return () => window.removeEventListener(CHANGED, listener);
    }, [kind]);
}
