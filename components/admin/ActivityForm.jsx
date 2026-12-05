"use client";

// Add or edit one activity (the Activities page). Two tick boxes add a badge and/or a certificate,
// which then show up in the badge strip on the home page and link back to this activity.

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FiAward, FiFileText, FiStar } from "react-icons/fi";
import { Field, ImageDrop, LinkFill, Modal, StripPreview, ToggleCard, buttonClass, imageValue, inputClass, resolveImage } from "./ui";
import { dataChanged } from "@/lib/adminEvents";

const TOPICS = ["Cloud", "Network", "DevSecOps", "Event"];
const KNOWN_ISSUERS = ["Google Cloud", "AWS", "Databricks", "Microsoft", "Cisco", "Huawei", "Oracle", "IBM"];

const today = () => new Date().toISOString().slice(0, 10);
const thaiYear = (date) => String(Number(String(date).slice(0, 4)) + 543);

const topicsOf = (project) =>
    Array.from(
        new Set(
            [
                ...(Array.isArray(project.specialTopics) ? project.specialTopics : []),
                project.specialTopic,
                project.isCloud && "Cloud",
                project.isNetwork && "Network",
                project.isDevSecOps && "DevSecOps",
                project.isCertificate && "Certificate",
                (project.isEvent || project.isCommunity) && "Event",
            ]
                .filter(Boolean)
                .map((topic) => (topic === "Community" ? "Event" : topic))
        )
    );

function initialForm(project) {
    if (!project) {
        return {
            title: "",
            slug: "",
            createdAt: today(),
            link: "",
            topics: [],
            isBest: false,
            cover: imageValue(),
            hasBadge: false,
            badgeLink: "",
            badgeImage: imageValue(),
            badgeIssuer: "",
            badgeName: "",
            hasCertificate: false,
            certImage: imageValue(),
            certIssuer: "",
            certVerifyUrl: "",
        };
    }
    const topics = topicsOf(project);
    return {
        title: project.title || "",
        slug: project.slug || "",
        createdAt: project.createdAt ? new Date(project.createdAt).toISOString().slice(0, 10) : today(),
        link: project.link || "",
        topics: topics.filter((topic) => topic !== "Certificate"),
        isBest: project.isBest === true,
        cover: imageValue(project.img),
        hasBadge: !!project.badge?.image,
        badgeLink: "",
        badgeImage: imageValue(project.badge?.image),
        badgeIssuer: project.badge?.issuer || "",
        badgeName: project.badge?.name || "",
        hasCertificate: topics.includes("Certificate"),
        certImage: imageValue(project.certificate?.image),
        certIssuer: project.certificate?.issuer || "",
        certVerifyUrl: project.certificate?.verifyUrl || "",
    };
}

const slugFrom = (text) =>
    String(text || "")
        .toLowerCase()
        .normalize("NFKD") // é → e + accent; the accent is then dropped with everything else outside a-z 0-9
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/[\s-]+/g, "-")
        .slice(0, 80);

export default function ActivityForm({ open, project, onClose, notify }) {
    const editing = !!project;
    const router = useRouter();
    const [form, setForm] = useState(() => initialForm(project));
    const [slugTouched, setSlugTouched] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (open) {
            setForm(initialForm(project));
            setSlugTouched(!!project);
        }
    }, [open, project]);

    const update = (patch) => setForm((prev) => ({ ...prev, ...patch }));

    const setTitle = (title) => update(slugTouched ? { title } : { title, slug: slugFrom(title) });

    const toggleTopic = (topic) => update({ topics: form.topics.includes(topic) ? form.topics.filter((t) => t !== topic) : [...form.topics, topic] });

    const fillBadgeFromLink = (data) => {
        update({
            badgeImage: data.image ? { url: data.image, file: null, preview: data.image, remote: true } : form.badgeImage,
            badgeIssuer: form.badgeIssuer || data.siteName || "",
            badgeName: form.badgeName || (data.title && data.title !== form.title ? data.title : ""),
        });
    };

    const coverPreview = form.cover.preview || form.cover.url;
    const badgePreviewImage = form.badgeImage.preview || form.badgeImage.url;
    const certPreviewImage = form.certImage.preview || form.certImage.url || coverPreview;

    const errors = useMemo(() => {
        const list = [];
        if (!form.title.trim()) list.push("ชื่อกิจกรรม");
        if (!form.slug.trim()) list.push("Slug");
        if (!form.createdAt) list.push("วันที่");
        if (!coverPreview) list.push("รูปปก");
        if (form.hasBadge && !badgePreviewImage) list.push("รูป Badge");
        return list;
    }, [form, badgePreviewImage, coverPreview]);

    const save = async (e) => {
        e?.preventDefault();
        if (errors.length) {
            notify(`ยังขาด: ${errors.join(", ")}`, "error");
            return;
        }
        setSaving(true);
        try {
            const [img, badgeImage, certImage] = await Promise.all([
                resolveImage(form.cover),
                form.hasBadge ? resolveImage(form.badgeImage) : "",
                form.hasCertificate ? resolveImage(form.certImage) : "",
            ]);
            const topics = [...form.topics, ...(form.hasCertificate ? ["Certificate"] : [])];
            const payload = {
                title: form.title.trim(),
                slug: form.slug.trim(),
                createdAt: form.createdAt,
                category: thaiYear(form.createdAt),
                link: form.link.trim(),
                img,
                isBest: form.isBest,
                specialTopics: topics,
                specialTopic: topics[0] || "",
                isCloud: topics.includes("Cloud"),
                isNetwork: topics.includes("Network"),
                isDevSecOps: topics.includes("DevSecOps"),
                isCertificate: topics.includes("Certificate"),
                isEvent: topics.includes("Event"),
                isCommunity: false,
                badge: form.hasBadge ? { image: badgeImage, issuer: form.badgeIssuer.trim(), name: form.badgeName.trim() } : null,
                certificate: form.hasCertificate ? { image: certImage, issuer: form.certIssuer.trim(), verifyUrl: form.certVerifyUrl.trim() } : null,
            };
            if (editing) payload.originalSlug = project.slug;

            const res = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "บันทึกไม่สำเร็จ");

            // Renamed while reading its own page: follow it to the new address
            if (editing && payload.slug !== project.slug && window.location.pathname === `/work/${project.slug}`) router.replace(`/work/${payload.slug}`);
            dataChanged("activities", "credentials");
            notify(editing ? "แก้ไขกิจกรรมแล้ว" : "เพิ่มกิจกรรมแล้ว");
            onClose();
        } catch (error) {
            notify(error.message || "บันทึกไม่สำเร็จ", "error");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            open={open}
            onClose={saving ? undefined : onClose}
            title={editing ? "แก้ไขกิจกรรม" : "เพิ่มกิจกรรม"}
            width="max-w-2xl"
            footer={
                <>
                    <button type="button" onClick={onClose} disabled={saving} className={buttonClass.ghost}>
                        ยกเลิก
                    </button>
                    <button type="submit" form="activity-form" disabled={saving} className={buttonClass.primary}>
                        {saving ? "กำลังบันทึก…" : editing ? "บันทึกการแก้ไข" : "เพิ่มกิจกรรม"}
                    </button>
                </>
            }
        >
            <form id="activity-form" onSubmit={save} className="flex flex-col gap-5">
                <Field label="ชื่อกิจกรรม" required>
                    <input className={inputClass} value={form.title} onChange={(e) => setTitle(e.target.value)} placeholder="เช่น AWS Community Day Thailand 2026" autoFocus />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="วันที่" required hint={form.createdAt ? `ปี ${thaiYear(form.createdAt)}` : ""}>
                        <input type="date" className={inputClass} value={form.createdAt} onChange={(e) => update({ createdAt: e.target.value })} />
                    </Field>
                    <Field label="Slug (URL)" required hint="ภาษาอังกฤษ ไม่มีช่องว่าง">
                        <input
                            className={inputClass}
                            value={form.slug}
                            onChange={(e) => {
                                setSlugTouched(true);
                                update({ slug: e.target.value.replace(/\s+/g, "-").toLowerCase() });
                            }}
                            placeholder="aws-community-day-2026"
                        />
                    </Field>
                </div>

                <div className="flex flex-col gap-1.5">
                    <span className="text-[13px] font-medium text-gray-700">หัวข้อ</span>
                    <div className="flex flex-wrap gap-2">
                        {TOPICS.map((topic) => {
                            const on = form.topics.includes(topic);
                            return (
                                <button
                                    key={topic}
                                    type="button"
                                    aria-pressed={on}
                                    onClick={() => toggleTopic(topic)}
                                    className={`h-9 rounded-[5px] border px-3.5 text-[13.5px] font-medium transition-colors ${on ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"}`}
                                >
                                    {topic}
                                </button>
                            );
                        })}
                        <button
                            type="button"
                            aria-pressed={form.isBest}
                            onClick={() => update({ isBest: !form.isBest })}
                            className={`inline-flex h-9 items-center gap-1.5 rounded-[5px] border px-3.5 text-[13.5px] font-medium transition-colors ${form.isBest ? "border-amber-400 bg-amber-50 text-amber-700" : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"}`}
                        >
                            <FiStar className="h-3.5 w-3.5" /> Best
                        </button>
                    </div>
                </div>

                <ImageDrop label="รูปปก *" value={form.cover} onChange={(cover) => update({ cover })} pasteDefault fit="object-cover" />

                <Field label="ลิงก์โพสต์ต้นทาง" hint="ไม่บังคับ">
                    <input type="url" className={inputClass} value={form.link} onChange={(e) => update({ link: e.target.value })} placeholder="https://…" />
                </Field>

                {/* Badge and certificate: each opens its own section */}
                <div className="flex flex-col gap-3 border-t border-gray-100 pt-5">
                    <p className="text-[13px] font-medium text-gray-700">กิจกรรมนี้ได้อะไรมาด้วยไหม</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <ToggleCard icon={FiAward} checked={form.hasBadge} onChange={(hasBadge) => update({ hasBadge })} title="มี Badge" text="ขึ้นในแถบ Badges บนหน้าแรก" />
                        <ToggleCard icon={FiFileText} checked={form.hasCertificate} onChange={(hasCertificate) => update({ hasCertificate })} title="มีใบเซอร์" text="ขึ้นในแถบใบรับรอง และตัวกรอง Certificate" />
                    </div>
                </div>

                {form.hasBadge && (
                    <section className="grid gap-4 rounded-xl border border-gray-200 p-4 sm:grid-cols-[1fr_190px]">
                        <div className="flex flex-col gap-4">
                            <h3 className="text-[14px] font-semibold text-gray-900">Badge</h3>
                            <Field label="ลิงก์หน้า Badge" hint="วางแล้วกดดึงข้อมูล">
                                <LinkFill value={form.badgeLink} onChange={(badgeLink) => update({ badgeLink })} onFilled={fillBadgeFromLink} />
                            </Field>
                            <ImageDrop label="รูป Badge" hint="จำเป็น" value={form.badgeImage} onChange={(badgeImage) => update({ badgeImage })} aspect="aspect-[2/1]" />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field label="ผู้ออก">
                                    <input className={inputClass} list="issuer-list" value={form.badgeIssuer} onChange={(e) => update({ badgeIssuer: e.target.value })} placeholder="เช่น AWS" />
                                </Field>
                                <Field label="ชื่อ Badge" hint="เว้นว่าง = ชื่อกิจกรรม">
                                    <input className={inputClass} value={form.badgeName} onChange={(e) => update({ badgeName: e.target.value })} />
                                </Field>
                            </div>
                        </div>
                        <StripPreview kind="badge" image={badgePreviewImage} name={form.badgeName || form.title} issuer={form.badgeIssuer || "Badge"} date={form.createdAt} />
                    </section>
                )}

                {form.hasCertificate && (
                    <section className="grid gap-4 rounded-xl border border-gray-200 p-4 sm:grid-cols-[1fr_190px]">
                        <div className="flex flex-col gap-4">
                            <h3 className="text-[14px] font-semibold text-gray-900">ใบเซอร์</h3>
                            <ImageDrop label="รูปใบเซอร์" hint="เว้นว่าง = ใช้รูปปก" value={form.certImage} onChange={(certImage) => update({ certImage })} aspect="aspect-[3/2]" />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field label="ผู้ออก" hint="ไม่บังคับ">
                                    <input className={inputClass} list="issuer-list" value={form.certIssuer} onChange={(e) => update({ certIssuer: e.target.value })} placeholder="Certificate" />
                                </Field>
                                <Field label="ลิงก์ตรวจสอบ (verify)" hint="ไม่บังคับ">
                                    <input type="url" className={inputClass} value={form.certVerifyUrl} onChange={(e) => update({ certVerifyUrl: e.target.value })} placeholder="https://…" />
                                </Field>
                            </div>
                        </div>
                        <StripPreview kind="certificate" image={certPreviewImage} name={form.title} issuer={form.certIssuer || "Certificate"} date={form.createdAt} />
                    </section>
                )}

                <datalist id="issuer-list">
                    {KNOWN_ISSUERS.map((issuer) => (
                        <option key={issuer} value={issuer} />
                    ))}
                </datalist>
            </form>
        </Modal>
    );
}
