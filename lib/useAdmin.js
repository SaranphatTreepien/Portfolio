"use client";
import { useEffect, useSyncExternalStore } from "react";

// One shared admin state for every component: the server's session cookie is the real lock,
// this only decides which buttons to show. Logging in anywhere turns admin mode on everywhere.

let state = { checked: false, isAdmin: false };
const listeners = new Set();
let checking = null;

const set = (next) => {
    state = { ...state, ...next };
    listeners.forEach((listener) => listener());
};

const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

function check() {
    checking ??= fetch("/api/admin-login", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : { admin: false }))
        .then((data) => set({ checked: true, isAdmin: data.admin === true }))
        .catch(() => set({ checked: true }));
    return checking;
}

export async function adminLogin(password) {
    const res = await fetch("/api/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "รหัสผ่านไม่ถูกต้อง");
    set({ checked: true, isAdmin: true });
}

export async function adminLogout() {
    await fetch("/api/admin-login", { method: "DELETE" }).catch(() => {});
    set({ isAdmin: false });
}

const serverSnapshot = { checked: false, isAdmin: false };

export function useAdmin() {
    const snapshot = useSyncExternalStore(subscribe, () => state, () => serverSnapshot);
    useEffect(() => {
        check();
    }, []);
    return snapshot;
}
