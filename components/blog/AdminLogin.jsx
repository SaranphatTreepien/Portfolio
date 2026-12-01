"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { FiLock, FiLogOut, FiX } from "react-icons/fi";
import { useLang } from "../LanguageProvider";

// Password dialog. The server checks the password and sets an httpOnly cookie;
// the page then re-renders on the server with admin tools.
export function LoginDialog({ open, onClose, onSuccess }) {
    const { tx } = useLang();
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const input = useRef(null);
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);

    useEffect(() => {
        if (!open) return;
        setPassword("");
        setError("");
        const t = setTimeout(() => input.current?.focus(), 30);
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => {
            clearTimeout(t);
            window.removeEventListener("keydown", onKey);
        };
    }, [open, onClose]);

    // document.body exists only in the browser
    if (!open || !mounted) return null;

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            const res = await fetch("/api/admin-login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ password }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "Login failed");
            onSuccess?.();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
                <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-[17px] font-semibold text-primary">
                        <FiLock /> Admin
                    </h2>
                    <button type="button" onClick={onClose} aria-label="Close" className="rounded-[5px] p-1.5 text-gray-500 hover:bg-gray-100">
                        <FiX />
                    </button>
                </div>
                <p className="mt-1 text-[13px] text-gray-500">{tx({ th: "ใช้รหัสเดียวกับ admin ส่วนอื่น", en: "Same password as the other admin tools." })}</p>
                <input
                    ref={input}
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={tx({ th: "รหัสผ่าน", en: "Password" })}
                    className="mt-4 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-3 text-[15px] text-primary outline-none focus:border-brand-500"
                />
                {error && <p className="mt-2 text-[13px] text-red-500">{error}</p>}
                <button
                    type="submit"
                    disabled={busy || !password}
                    className="mt-4 h-11 w-full rounded-[5px] bg-brand-600 text-[15px] font-medium text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
                >
                    {busy ? "…" : tx({ th: "เข้าสู่ระบบ", en: "Log in" })}
                </button>
            </form>
        </div>,
        document.body
    );
}

// Small lock button (logged out) or "Admin · Log out" (logged in)
export function AdminToggle({ admin }) {
    const { tx } = useLang();
    const router = useRouter();
    const [open, setOpen] = useState(false);

    const logout = async () => {
        await fetch("/api/admin-login", { method: "DELETE" });
        router.refresh();
    };

    if (admin) {
        return (
            <button
                type="button"
                onClick={logout}
                className="inline-flex h-9 items-center gap-1.5 px-2 text-[13px] text-gray-500 underline-offset-4 transition-colors hover:text-primary hover:underline"
            >
                <FiLogOut /> {tx({ th: "ออกจาก Admin", en: "Log out" })}
            </button>
        );
    }
    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Admin login"
                title="Admin"
                className="flex h-9 w-9 items-center justify-center rounded-[5px] text-gray-400 transition-colors hover:bg-gray-100 hover:text-primary"
            >
                <FiLock />
            </button>
            <LoginDialog
                open={open}
                onClose={() => setOpen(false)}
                onSuccess={() => {
                    setOpen(false);
                    router.refresh();
                }}
            />
        </>
    );
}

// Shown on /blog/new and /blog/[slug]/edit without a session
export function AdminGate() {
    const { tx } = useLang();
    const router = useRouter();
    const [open, setOpen] = useState(true);
    return (
        <main className="container mx-auto max-w-[720px] py-32 text-center">
            <FiLock className="mx-auto h-8 w-8 text-gray-400" />
            <p className="mt-4 text-gray-500">{tx({ th: "หน้านี้สำหรับ admin", en: "This page is for the admin." })}</p>
            <button type="button" onClick={() => setOpen(true)} className="mt-6 h-10 rounded-[5px] bg-brand-600 px-5 text-[14px] font-medium text-white hover:bg-brand-700">
                {tx({ th: "เข้าสู่ระบบ", en: "Log in" })}
            </button>
            <LoginDialog open={open} onClose={() => setOpen(false)} onSuccess={() => router.refresh()} />
        </main>
    );
}
