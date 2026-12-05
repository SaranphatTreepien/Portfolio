"use client";

// A badge on its own, with no activity behind it (a Google Skills completion, a badge from a course…).
// Paste the badge page to fill the form, or add the picture and details by hand.

import { useEffect, useState } from "react";
import { Field, ImageDrop, LinkFill, Modal, StripPreview, buttonClass, imageValue, inputClass, resolveImage } from "./ui";
import { dataChanged } from "@/lib/adminEvents";

const KNOWN_ISSUERS = ["Google Cloud", "AWS", "Databricks", "Microsoft", "Cisco", "Huawei", "Oracle", "IBM"];
const today = () => new Date().toISOString().slice(0, 10);

const initialForm = (badge) => ({
    link: badge?.url || "",
    image: imageValue(badge?.image),
    name: badge?.name || "",
    issuer: badge?.issuer || "",
    issuedAt: badge?.issuedAt || today(),
    type: badge?.type === "completion" ? "completion" : "badge",
});

export default function BadgeForm({ open, badge, onClose, notify }) {
    const editing = !!badge;
    const [form, setForm] = useState(() => initialForm(badge));
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (open) setForm(initialForm(badge));
    }, [open, badge]);

    const update = (patch) => setForm((prev) => ({ ...prev, ...patch }));

    const fill = (data) =>
        update({
            image: data.image ? { url: data.image, file: null, preview: data.image, remote: true } : form.image,
            name: form.name || data.title || "",
            issuer: form.issuer || data.siteName || "",
        });

    const preview = form.image.preview || form.image.url;

    const save = async (e) => {
        e?.preventDefault();
        const missing = [!form.name.trim() && "ชื่อ", !form.issuer.trim() && "ผู้ออก", !form.issuedAt && "วันที่"].filter(Boolean);
        if (missing.length) {
            notify(`ยังขาด: ${missing.join(", ")}`, "error");
            return;
        }
        setSaving(true);
        try {
            const image = await resolveImage(form.image);
            const res = await fetch("/api/credentials/badges", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: badge?.id, name: form.name, issuer: form.issuer, issuedAt: form.issuedAt, image, url: form.link, type: form.type }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "บันทึกไม่สำเร็จ");
            dataChanged("credentials");
            notify(editing ? "แก้ไข Badge แล้ว" : "เพิ่ม Badge แล้ว");
            onClose();
        } catch (error) {
            notify(error.message || "บันทึกไม่สำเร็จ", "error");
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        if (!confirm(`ลบ Badge "${badge.name}" ใช่ไหม`)) return;
        setSaving(true);
        try {
            const res = await fetch(`/api/credentials/badges?id=${encodeURIComponent(badge.id)}`, { method: "DELETE" });
            if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "ลบไม่สำเร็จ");
            dataChanged("credentials");
            notify("ลบ Badge แล้ว");
            onClose();
        } catch (error) {
            notify(error.message, "error");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            open={open}
            onClose={saving ? undefined : onClose}
            title={editing ? "แก้ไข Badge" : "เพิ่ม Badge"}
            width="max-w-2xl"
            footer={
                <>
                    {editing && (
                        <button type="button" onClick={remove} disabled={saving} className={`${buttonClass.danger} mr-auto`}>
                            ลบ Badge
                        </button>
                    )}
                    <button type="button" onClick={onClose} disabled={saving} className={buttonClass.ghost}>
                        ยกเลิก
                    </button>
                    <button type="submit" form="badge-form" disabled={saving} className={buttonClass.primary}>
                        {saving ? "กำลังบันทึก…" : editing ? "บันทึกการแก้ไข" : "เพิ่ม Badge"}
                    </button>
                </>
            }
        >
            <form id="badge-form" onSubmit={save} className="grid gap-5 sm:grid-cols-[1fr_200px]">
                <div className="flex flex-col gap-4">
                    <Field label="ลิงก์หน้า Badge" hint="วางแล้วกดดึงข้อมูล · กดที่ Badge แล้วไปที่นี่">
                        <LinkFill value={form.link} onChange={(link) => update({ link })} onFilled={fill} />
                    </Field>

                    <div className="flex flex-col gap-1.5">
                        <span className="text-[13px] font-medium text-gray-700">แบบ</span>
                        <div className="inline-flex w-fit rounded-[7px] border border-gray-200 bg-white p-1">
                            {[
                                ["badge", "Badge มีรูป"],
                                ["completion", "Completion (ไม่มีรูป)"],
                            ].map(([value, label]) => (
                                <button
                                    key={value}
                                    type="button"
                                    aria-pressed={form.type === value}
                                    onClick={() => update({ type: value })}
                                    className={`h-8 rounded-[4px] px-3 text-[13px] font-medium transition-colors ${form.type === value ? "bg-brand-600 text-white" : "text-gray-600 hover:text-gray-900"}`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <ImageDrop
                        label="รูป Badge"
                        hint={form.type === "completion" ? "ไม่ใส่ก็ได้ ระบบวาดเหรียญให้" : "ไม่ใส่ก็ได้"}
                        value={form.image}
                        onChange={(image) => update({ image })}
                        aspect="aspect-[2/1]"
                        pasteDefault
                    />

                    <Field label="ชื่อ Badge" required>
                        <input className={inputClass} value={form.name} onChange={(e) => update({ name: e.target.value })} placeholder="เช่น Gemini for DevOps Engineers" />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="ผู้ออก" required>
                            <input className={inputClass} list="badge-issuer-list" value={form.issuer} onChange={(e) => update({ issuer: e.target.value })} placeholder="เช่น Google Cloud" />
                        </Field>
                        <Field label="วันที่ได้รับ" required>
                            <input type="date" className={inputClass} value={form.issuedAt} onChange={(e) => update({ issuedAt: e.target.value })} />
                        </Field>
                    </div>
                    <datalist id="badge-issuer-list">
                        {KNOWN_ISSUERS.map((issuer) => (
                            <option key={issuer} value={issuer} />
                        ))}
                    </datalist>
                </div>
                <div>
                    <StripPreview kind="badge" image={preview} name={form.name} issuer={form.issuer} date={form.issuedAt} />
                    <p className="mt-3 text-[12px] leading-relaxed text-gray-400">Badge ที่อยู่บน Credly ไม่ต้องเพิ่มเอง ระบบดึงมาให้วันละครั้ง</p>
                </div>
            </form>
        </Modal>
    );
}
