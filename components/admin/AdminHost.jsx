"use client";

// The one place every admin form opens from. Buttons anywhere on the site call openAdmin(type, payload);
// this component (mounted once in the site layout) shows the matching form.

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FiAward, FiBriefcase, FiCalendar, FiChevronRight, FiLogOut } from "react-icons/fi";
import { Field, Modal, Toast, buttonClass, inputClass } from "./ui";
import ActivityForm from "./ActivityForm";
import BadgeForm from "./BadgeForm";
import { adminLogin, adminLogout, useAdmin } from "@/lib/useAdmin";
import { dataChanged, useAdminOpen } from "@/lib/adminEvents";

const CHOICES = [
    {
        type: "activity",
        icon: FiCalendar,
        title: "Activity",
        text: "อีเวนต์ แล็บ คอร์ส · ติ๊กเพิ่ม Badge หรือใบเซอร์ในฟอร์มเดียวกันได้",
    },
    {
        type: "badge",
        icon: FiAward,
        title: "Badge อย่างเดียว",
        text: "Badge ที่ไม่มีกิจกรรมให้เล่า เช่น Completion ของ Google Skills",
    },
    {
        type: "experience",
        icon: FiBriefcase,
        title: "Experience",
        text: "สหกิจ ฟรีแลนซ์ โปรเจกต์ส่วนตัว งานวิชาเรียน · ได้การ์ดและหน้ารายละเอียด",
    },
];

function LoginModal({ open, onClose, onDone }) {
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (open) {
            setPassword("");
            setError("");
        }
    }, [open]);

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            await adminLogin(password);
            onDone();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal open={open} onClose={onClose} title="เข้าสู่ระบบแอดมิน" width="max-w-sm">
            <form onSubmit={submit} className="flex flex-col gap-4">
                <Field label="รหัสผ่าน">
                    <input type="password" autoFocus autoComplete="current-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
                </Field>
                {error && <p className="text-[13px] text-red-600">{error}</p>}
                <button type="submit" disabled={!password || busy} className={buttonClass.primary}>
                    {busy ? "กำลังตรวจ…" : "เข้าสู่ระบบ"}
                </button>
            </form>
        </Modal>
    );
}

function SkillsModal({ open, onClose, notify }) {
    const [form, setForm] = useState({ league: "", points: "" });
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!open) return;
        fetch("/api/credentials/profile", { cache: "no-store" })
            .then((res) => res.json())
            .then((data) => setForm({ league: data.league || "", points: String(data.points ?? "") }))
            .catch(() => {});
    }, [open]);

    const save = async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
            const res = await fetch("/api/credentials/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
            if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "บันทึกไม่สำเร็จ");
            dataChanged("skills");
            notify("อัปเดตแต้ม Google Skills แล้ว");
            onClose();
        } catch (error) {
            notify(error.message, "error");
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal open={open} onClose={onClose} title="แต้ม Google Skills" width="max-w-sm">
            <form onSubmit={save} className="flex flex-col gap-4">
                <Field label="ลีก">
                    <input className={inputClass} value={form.league} onChange={(e) => setForm({ ...form, league: e.target.value })} placeholder="Bronze League" />
                </Field>
                <Field label="แต้ม">
                    <input type="number" min="0" className={inputClass} value={form.points} onChange={(e) => setForm({ ...form, points: e.target.value })} />
                </Field>
                <button type="submit" disabled={busy} className={buttonClass.primary}>
                    {busy ? "กำลังบันทึก…" : "บันทึก"}
                </button>
            </form>
        </Modal>
    );
}

function Chooser({ open, onClose, onPick }) {
    return (
        <Modal open={open} onClose={onClose} title="เพิ่มอะไรดี" width="max-w-md">
            <div className="flex flex-col gap-2.5">
                {CHOICES.map(({ type, icon: Icon, title, text }) => (
                    <button
                        key={type}
                        type="button"
                        onClick={() => onPick(type)}
                        className="group flex items-center gap-4 rounded-xl border border-gray-200 p-4 text-left transition-colors hover:border-brand-500 hover:bg-brand-50"
                    >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[9px] bg-gray-100 text-gray-700 group-hover:bg-white group-hover:text-brand-700">
                            <Icon className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block text-[15px] font-semibold text-gray-900">{title}</span>
                            <span className="mt-0.5 block text-[13px] leading-snug text-gray-500">{text}</span>
                        </span>
                        <FiChevronRight className="shrink-0 text-gray-300 group-hover:text-brand-600" />
                    </button>
                ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-4">
                <button type="button" onClick={() => onPick("skills")} className="text-[13px] font-medium text-gray-500 transition-colors hover:text-gray-900">
                    แก้แต้ม Google Skills
                </button>
                <button type="button" onClick={() => onPick("logout")} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-gray-500 transition-colors hover:text-red-600">
                    <FiLogOut className="h-3.5 w-3.5" /> ออกจากระบบ
                </button>
            </div>
        </Modal>
    );
}

export default function AdminHost() {
    const router = useRouter();
    const { isAdmin } = useAdmin();
    const [view, setView] = useState({ type: null, payload: null });
    const [afterLogin, setAfterLogin] = useState(null);
    const [toast, setToast] = useState(null);

    const notify = useCallback((message, type = "success") => setToast({ message, type, at: Date.now() }), []);
    const close = useCallback(() => setView({ type: null, payload: null }), []);
    const clearToast = useCallback(() => setToast(null), []);

    const show = (type, payload = null) => {
        if (type === "experience") {
            close();
            router.push(payload?.slug ? `/experience/edit?slug=${encodeURIComponent(payload.slug)}` : "/experience/edit");
            return;
        }
        if (type === "logout") {
            close();
            adminLogout().then(() => notify("ออกจากระบบแล้ว"));
            return;
        }
        setView({ type, payload });
    };

    useAdminOpen(({ type, payload }) => {
        // Every form needs a session; without one the login opens first and the form follows.
        // openAdmin("login", { stay: true }) logs in and stays on the page without opening the chooser.
        if (type === "login") setAfterLogin(payload?.stay ? { type: null } : null);
        if (type !== "login" && !isAdmin) {
            setAfterLogin({ type, payload });
            setView({ type: "login", payload: null });
            return;
        }
        show(type, payload);
    });

    const loggedIn = () => {
        notify("เข้าสู่ระบบแล้ว");
        const next = afterLogin ?? { type: "chooser", payload: null };
        setAfterLogin(null);
        if (next.type) show(next.type, next.payload);
        else close();
    };

    return (
        <>
            <LoginModal open={view.type === "login"} onClose={close} onDone={loggedIn} />
            <Chooser open={view.type === "chooser"} onClose={close} onPick={(type) => show(type)} />
            <ActivityForm open={view.type === "activity"} project={view.type === "activity" ? view.payload : null} onClose={close} notify={notify} />
            <BadgeForm open={view.type === "badge"} badge={view.type === "badge" ? view.payload : null} onClose={close} notify={notify} />
            <SkillsModal open={view.type === "skills"} onClose={close} notify={notify} />
            <Toast toast={toast} onClose={clearToast} />
        </>
    );
}
