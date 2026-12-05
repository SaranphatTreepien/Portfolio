"use client";

// Building blocks shared by the admin forms (activity, badge, experience)

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiCheck, FiImage, FiLink, FiLoader, FiX } from "react-icons/fi";
import { uploadImage } from "@/lib/uploadImage";

export const inputClass =
    "w-full rounded-[7px] border border-gray-200 bg-gray-50 px-3 py-2.5 text-[14px] text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-brand-500 focus:bg-white";

export const buttonClass = {
    primary:
        "inline-flex items-center justify-center gap-2 rounded-[5px] bg-brand-600 px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50",
    ghost: "inline-flex items-center justify-center gap-2 rounded-[5px] px-4 py-2.5 text-[14px] font-medium text-gray-600 transition-colors hover:bg-gray-100",
    outline:
        "inline-flex items-center justify-center gap-2 rounded-[5px] border border-gray-200 bg-white px-4 py-2.5 text-[14px] font-medium text-gray-700 transition-colors hover:border-gray-400 disabled:opacity-50",
    danger: "inline-flex items-center justify-center gap-2 rounded-[5px] px-4 py-2.5 text-[14px] font-medium text-red-600 transition-colors hover:bg-red-50",
};

export function Modal({ open, onClose, title, children, footer, width = "max-w-xl" }) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e) => e.key === "Escape" && onClose?.();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    if (!open || typeof document === "undefined") return null;
    return createPortal(
        <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
            <div role="dialog" aria-modal="true" aria-label={title} className={`flex max-h-[94dvh] w-full ${width} flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl`}>
                <div className="flex items-center justify-between gap-4 border-b border-gray-100 px-5 py-4 sm:px-6">
                    <h2 className="text-[18px] font-semibold text-gray-900">{title}</h2>
                    <button type="button" onClick={onClose} aria-label="ปิด" className="flex h-9 w-9 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700">
                        <FiX className="h-5 w-5" />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
                {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-gray-100 px-5 py-3.5 sm:px-6">{footer}</div>}
            </div>
        </div>,
        document.body
    );
}

export function Field({ label, hint, required, children, className = "" }) {
    return (
        <label className={`flex flex-col gap-1.5 ${className}`}>
            <span className="flex items-baseline justify-between gap-3 text-[13px] font-medium text-gray-700">
                <span>
                    {label}
                    {required && <span className="text-red-500"> *</span>}
                </span>
                {hint && <span className="text-[12px] font-normal text-gray-400">{hint}</span>}
            </span>
            {children}
        </label>
    );
}

// A big tick box that opens its own section of the form
export function ToggleCard({ checked, onChange, title, text, icon: Icon }) {
    return (
        <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${checked ? "border-brand-500 bg-brand-50" : "border-gray-200 bg-white hover:border-gray-300"}`}
        >
            <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border ${checked ? "border-brand-600 bg-brand-600 text-white" : "border-gray-300 bg-white"}`}>
                {checked && <FiCheck className="h-3.5 w-3.5" />}
            </span>
            <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-[14px] font-semibold text-gray-900">
                    {Icon && <Icon className="h-4 w-4 text-gray-500" />}
                    {title}
                </span>
                {text && <span className="mt-0.5 block text-[12.5px] leading-snug text-gray-500">{text}</span>}
            </span>
        </button>
    );
}

// An image field holds either a saved URL or a file picked now: { url, file, preview }
export const imageValue = (url = "") => ({ url: url || "", file: null, preview: url || "" });

// Upload a picked file (or a remote image found from a link) and return the URL to save
export async function resolveImage(value, folder = "portfolio") {
    if (value?.file) return uploadImage(value.file, { folder });
    const url = value?.url || "";
    // An image found on another site is copied to Cloudinary, so it keeps working if that site changes
    if (/^https:\/\//.test(url) && !/res\.cloudinary\.com|images\.credly\.com/.test(url) && value?.remote) {
        try {
            return await uploadImage(url, { folder });
        } catch {
            return url;
        }
    }
    return url;
}

// Paste (Ctrl+V) goes to the image box that was last clicked or hovered in this form
let pasteTarget = null;

export function ImageDrop({ value, onChange, label = "รูป", hint, aspect = "aspect-[16/10]", fit = "object-contain", pasteDefault = false }) {
    const [dragging, setDragging] = useState(false);
    const idRef = useRef(Symbol("drop"));
    const inputRef = useRef(null);

    const take = (file) => {
        if (!file || !file.type.startsWith("image/")) return;
        onChange({ url: "", file, preview: URL.createObjectURL(file) });
    };

    const takeRef = useRef(take);
    takeRef.current = take;

    useEffect(() => {
        const id = idRef.current;
        if (pasteDefault && !pasteTarget) pasteTarget = id;
        const onPaste = (e) => {
            if (pasteTarget !== id) return;
            const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith("image/"));
            if (item) {
                e.preventDefault();
                takeRef.current(item.getAsFile());
            }
        };
        window.addEventListener("paste", onPaste);
        return () => {
            window.removeEventListener("paste", onPaste);
            if (pasteTarget === id) pasteTarget = null;
        };
    }, [pasteDefault]);

    const claim = () => {
        pasteTarget = idRef.current;
    };

    const shown = value?.preview || value?.url;

    return (
        <div className="flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between gap-3 text-[13px] font-medium text-gray-700">
                {label}
                {hint && <span className="text-[12px] font-normal text-gray-400">{hint}</span>}
            </span>
            <div
                onMouseEnter={claim}
                onFocus={claim}
                onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    take(e.dataTransfer.files?.[0]);
                }}
                className={`group relative overflow-hidden rounded-xl border-2 border-dashed transition-colors ${dragging ? "border-brand-500 bg-brand-50" : "border-gray-200 bg-gray-50 hover:border-gray-300"}`}
            >
                <button type="button" onClick={() => inputRef.current?.click()} className={`relative flex w-full items-center justify-center ${aspect}`}>
                    {shown ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={shown} alt="" className={`h-full w-full ${fit} p-2`} />
                    ) : (
                        <span className="flex flex-col items-center gap-1.5 px-4 text-center text-[13px] text-gray-400">
                            <FiImage className="h-6 w-6" />
                            <span>
                                <b className="text-brand-600">คลิกเลือกรูป</b> ลากมาวาง หรือ Ctrl+V
                            </span>
                        </span>
                    )}
                </button>
                {shown && (
                    <button
                        type="button"
                        onClick={() => onChange({ url: "", file: null, preview: "" })}
                        aria-label="เอารูปออก"
                        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-md bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                    >
                        <FiX className="h-4 w-4" />
                    </button>
                )}
                <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => take(e.target.files?.[0])} />
            </div>
        </div>
    );
}

// Paste a badge or certificate page; the server reads its title, image and site name
export function LinkFill({ value, onChange, onFilled, placeholder = "https://…" }) {
    const [state, setState] = useState({ loading: false, error: "", done: false });

    const run = async () => {
        if (!value) return;
        setState({ loading: true, error: "", done: false });
        try {
            const res = await fetch("/api/link-preview", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ url: value }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "อ่านลิงก์ไม่ได้");
            onFilled?.(data);
            setState({ loading: false, error: data.image || data.title ? "" : "หน้านี้ไม่มีข้อมูลให้ดึง กรอกเองได้เลย", done: true });
        } catch (error) {
            setState({ loading: false, error: `${error.message} กรอกเองได้เลย`, done: false });
        }
    };

    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex gap-2">
                <div className="relative min-w-0 flex-1">
                    <FiLink className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        inputMode="url"
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.preventDefault();
                                run();
                            }
                        }}
                        placeholder={placeholder}
                        className={`${inputClass} pl-9`}
                    />
                </div>
                <button type="button" onClick={run} disabled={!value || state.loading} className={buttonClass.outline}>
                    {state.loading ? <FiLoader className="h-4 w-4 animate-spin" /> : "ดึงข้อมูล"}
                </button>
            </div>
            {state.error && <p className="text-[12.5px] text-amber-700">{state.error}</p>}
            {state.done && !state.error && <p className="text-[12.5px] text-brand-700">ดึงข้อมูลแล้ว ตรวจดูก่อนบันทึก</p>}
        </div>
    );
}

// What the tile will look like in the strip on the home page
export function StripPreview({ kind, image, name, issuer, date }) {
    const certificate = kind === "certificate";
    return (
        <div className="flex flex-col items-center rounded-xl border border-gray-100 bg-gray-50/60 px-3 pb-3 pt-4 text-center">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400">ตัวอย่างในแถบ</span>
            <span className="mt-3 flex h-[120px] items-center justify-center">
                {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={image}
                        alt=""
                        className={certificate ? "h-[104px] w-[150px] rounded-lg object-cover shadow-md ring-1 ring-black/5" : "h-[116px] w-[116px] rounded-[20px] object-contain drop-shadow-md"}
                    />
                ) : (
                    <span className="flex h-[104px] w-[104px] items-center justify-center rounded-full border border-gray-200 bg-white text-[12px] text-gray-400">ไม่มีรูป</span>
                )}
            </span>
            <span className="mt-3 line-clamp-2 text-[13.5px] font-semibold leading-snug text-gray-900">{name || "ชื่อ"}</span>
            <span className="mt-1 text-[12px] text-gray-500">
                {issuer || "ผู้ออก"}
                {date ? ` · ${date}` : ""}
            </span>
        </div>
    );
}

// Short-lived message in the corner
export function Toast({ toast, onClose }) {
    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(onClose, 3200);
        return () => clearTimeout(timer);
    }, [toast, onClose]);
    if (!toast || typeof document === "undefined") return null;
    return createPortal(
        <div role="status" className="fixed bottom-6 right-6 z-[10001] max-w-sm">
            <div className={`rounded-xl border px-4 py-3 text-[14px] shadow-xl ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-brand-200 bg-white text-gray-800"}`}>{toast.message}</div>
        </div>,
        document.body
    );
}
