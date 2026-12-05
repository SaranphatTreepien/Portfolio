"use client";

// Add or edit an Experience from the site. The form follows the shape of the cards in data/liveProjects.js,
// so a new entry looks like the existing ones: the card on /experience (and the home page when featured),
// plus a detail page laid out like Scene English / AVA (intro, pictures, how it works, what I built).

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FiArrowDown, FiArrowLeft, FiArrowUp, FiPlus, FiStar, FiTrash2, FiX } from "react-icons/fi";
import ProjectCard from "@/components/projects/ProjectCard";
import { Field, ImageDrop, Toast, buttonClass, imageValue, inputClass, resolveImage } from "./ui";
import { CATEGORY_ORDER, PROJECT_CATEGORIES } from "@/lib/projectMeta";
import { useAdmin } from "@/lib/useAdmin";
import { dataChanged, openAdmin } from "@/lib/adminEvents";

const bi = (v) => ({ th: v?.th || "", en: v?.en || "" });
const filled = (v) => !!(v?.th?.trim() || v?.en?.trim());

const emptyForm = () => ({
    kind: "demo",
    category: "side",
    featured: false,
    name: "",
    slug: "",
    role: bi(),
    badge: bi(),
    tagline: bi(),
    description: bi(),
    poster: imageValue(),
    displayUrl: "",
    stats: [
        { value: "", label: bi() },
        { value: "", label: bi() },
        { value: "", label: bi() },
    ],
    tech: [],
    features: [],
    repoUrl: "",
    demoUrl: "",
    url: "",
    note: bi(),
    clips: [],
    flowTitle: bi(),
    flowText: bi(),
    flow: [],
    builtTitle: bi(),
    builtText: bi(),
    built: [],
});

function formFrom(experience) {
    const form = emptyForm();
    if (!experience) return form;
    const page = experience.page || {};
    const stats = (experience.stats || []).map((s) => ({ value: s.value || "", label: bi(s.label) }));
    while (stats.length < 3) stats.push({ value: "", label: bi() });
    return {
        ...form,
        kind: experience.kind === "live" ? "live" : "demo",
        category: experience.category || "side",
        featured: experience.featured === true,
        name: experience.name || "",
        slug: experience.slug || "",
        role: bi(experience.role),
        badge: bi(experience.badge),
        tagline: bi(experience.tagline),
        description: bi(experience.description),
        poster: imageValue(experience.poster),
        displayUrl: experience.displayUrl || "",
        stats,
        tech: experience.tech || [],
        features: (experience.features || []).map((f) => bi(f.text)),
        repoUrl: experience.repoUrl || "",
        demoUrl: experience.demoUrl || "",
        url: experience.url || "",
        note: bi(page.note),
        clips: (page.clips || []).map((c) => ({ image: imageValue(c.src), title: bi(c.title), caption: bi(c.caption) })),
        flowTitle: bi(page.flowTitle),
        flowText: bi(page.flowText),
        flow: (page.flow || []).map((step) => ({ who: bi(step.who), text: bi(step.text) })),
        builtTitle: bi(page.builtTitle),
        builtText: bi(page.builtText),
        built: (page.built || []).map(bi),
    };
}

const slugify = (value) =>
    String(value || "")
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80);

// Thai and English side by side; either may stay empty and then shows the other
function BiInput({ label, hint, value, onChange, multiline = false, rows = 3, required, placeholder = {} }) {
    const Tag = multiline ? "textarea" : "input";
    return (
        <div className="flex flex-col gap-1.5">
            {(label || hint) && (
                <span className="flex items-baseline justify-between gap-3 text-[13px] font-medium text-gray-700">
                    <span>
                        {label}
                        {required && <span className="text-red-500"> *</span>}
                    </span>
                    {hint && <span className="text-[12px] font-normal text-gray-400">{hint}</span>}
                </span>
            )}
            <div className="grid gap-2 md:grid-cols-2">
                {["th", "en"].map((lang) => (
                    <div key={lang} className="relative">
                        <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-[3px] bg-gray-200/70 px-1 font-mono text-[10px] font-bold uppercase text-gray-500">{lang}</span>
                        <Tag
                            className={`${inputClass} pl-10 ${multiline ? "resize-y leading-relaxed" : ""}`}
                            rows={multiline ? rows : undefined}
                            value={value[lang]}
                            placeholder={placeholder[lang] || ""}
                            onChange={(e) => onChange({ ...value, [lang]: e.target.value })}
                        />
                    </div>
                ))}
            </div>
        </div>
    );
}

function Section({ title, text, children, id }) {
    return (
        <section id={id} className="scroll-mt-20 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 className="text-[17px] font-semibold text-gray-900">{title}</h2>
            {text && <p className="mt-1 text-[13px] leading-relaxed text-gray-500">{text}</p>}
            <div className="mt-5 flex flex-col gap-5">{children}</div>
        </section>
    );
}

// A list of rows the admin can add to, remove from and reorder
function RowList({ items, onChange, render, empty, addLabel, make, max = 12 }) {
    const move = (i, d) => {
        const next = [...items];
        const [item] = next.splice(i, 1);
        next.splice(i + d, 0, item);
        onChange(next);
    };
    const iconBtn = "flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 disabled:opacity-30";
    return (
        <div className="flex flex-col gap-3">
            {items.length === 0 && <p className="rounded-xl border border-dashed border-gray-200 px-4 py-5 text-center text-[13px] text-gray-400">{empty}</p>}
            {items.map((item, i) => (
                <div key={i} className="flex gap-2 rounded-xl border border-gray-100 bg-gray-50/50 p-3">
                    <span className="mt-2 w-5 shrink-0 text-center font-mono text-[11px] text-gray-400">{String(i + 1).padStart(2, "0")}</span>
                    <div className="min-w-0 flex-1">{render(item, (patch) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it))), i)}</div>
                    <div className="flex shrink-0 flex-col">
                        <button type="button" className={iconBtn} disabled={i === 0} onClick={() => move(i, -1)} aria-label="เลื่อนขึ้น">
                            <FiArrowUp className="h-4 w-4" />
                        </button>
                        <button type="button" className={iconBtn} disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="เลื่อนลง">
                            <FiArrowDown className="h-4 w-4" />
                        </button>
                        <button type="button" className={`${iconBtn} hover:text-red-600`} onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="ลบแถวนี้">
                            <FiTrash2 className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            ))}
            {items.length < max && (
                <button type="button" onClick={() => onChange([...items, make()])} className={`${buttonClass.outline} w-fit`}>
                    <FiPlus className="h-4 w-4" /> {addLabel}
                </button>
            )}
        </div>
    );
}

function TechInput({ value, onChange }) {
    const [draft, setDraft] = useState("");
    const add = () => {
        const parts = draft
            .split(",")
            .map((t) => t.trim())
            .filter((t) => t && !value.includes(t));
        if (parts.length) onChange([...value, ...parts].slice(0, 16));
        setDraft("");
    };
    return (
        <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-1.5">
                {value.map((tech) => (
                    <span key={tech} className="inline-flex items-center gap-1 rounded-[3px] border border-gray-200 bg-white py-0.5 pl-2.5 pr-1 text-[13px] text-gray-700">
                        {tech}
                        <button type="button" onClick={() => onChange(value.filter((t) => t !== tech))} aria-label={`เอา ${tech} ออก`} className="rounded p-0.5 text-gray-400 hover:text-red-600">
                            <FiX className="h-3.5 w-3.5" />
                        </button>
                    </span>
                ))}
            </div>
            <input
                className={inputClass}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        add();
                    }
                }}
                onBlur={add}
                placeholder="พิมพ์แล้วกด Enter เช่น Next.js, Docker"
            />
        </div>
    );
}

export default function ExperienceForm({ slug }) {
    const router = useRouter();
    const { checked, isAdmin } = useAdmin();
    const editing = !!slug;
    const [form, setForm] = useState(emptyForm);
    const [loadState, setLoadState] = useState(editing ? "loading" : "ready");
    const [slugTouched, setSlugTouched] = useState(editing);
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState(null);

    const notify = (message, type = "success") => setToast({ message, type, at: Date.now() });
    const clearToast = useCallback(() => setToast(null), []);

    useEffect(() => {
        if (!editing) return;
        fetch(`/api/experiences?slug=${encodeURIComponent(slug)}`, { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : Promise.reject(new Error("not found"))))
            .then((data) => {
                setForm(formFrom(data));
                setLoadState("ready");
            })
            .catch(() => setLoadState("missing"));
    }, [editing, slug]);

    const update = (patch) => setForm((prev) => ({ ...prev, ...patch }));
    const setName = (name) => update(slugTouched ? { name } : { name, slug: slugify(name) });

    // The card preview uses the same component as the real page
    const previewProject = useMemo(
        () => ({
            kind: form.kind,
            slug: form.slug || "preview",
            category: form.category,
            name: form.name || "ชื่อ Experience",
            role: form.role,
            tagline: filled(form.tagline) ? form.tagline : { th: "Tagline หนึ่งบรรทัด", en: "One-line tagline" },
            stats: form.stats.filter((s) => s.value && filled(s.label)),
            tech: form.tech.length ? form.tech : ["Tech"],
            poster: form.poster.preview || form.poster.url || "/assets/work/thumb-1.png",
            displayUrl: form.displayUrl || (form.kind === "live" ? form.url.replace(/^https?:\/\//, "") : `${form.slug || "project"} · demo`),
            repoUrl: form.repoUrl,
            demoUrl: form.demoUrl,
            url: form.url,
            detailHref: "#",
        }),
        [form]
    );

    const save = async () => {
        const missing = [
            !form.name.trim() && "ชื่อ",
            !form.slug.trim() && "Slug",
            !filled(form.tagline) && "Tagline",
            !filled(form.description) && "คำอธิบาย",
            !(form.poster.preview || form.poster.url) && "รูปปก",
            form.tech.length === 0 && "Tech",
            form.kind === "live" && !form.url.trim() && "ลิงก์เว็บจริง",
        ].filter(Boolean);
        if (missing.length) {
            notify(`ยังขาด: ${missing.join(", ")}`, "error");
            return;
        }
        setSaving(true);
        try {
            const [poster, ...clipSrcs] = await Promise.all([resolveImage(form.poster), ...form.clips.map((clip) => resolveImage(clip.image))]);
            const payload = {
                originalSlug: editing ? slug : undefined,
                kind: form.kind,
                category: form.category,
                featured: form.featured,
                name: form.name,
                slug: form.slug,
                role: form.role,
                badge: form.badge,
                tagline: form.tagline,
                description: form.description,
                poster,
                displayUrl: form.displayUrl || previewProject.displayUrl,
                stats: form.stats,
                tech: form.tech,
                features: form.features.map((text) => ({ text })),
                repoUrl: form.repoUrl,
                demoUrl: form.demoUrl,
                url: form.url,
                page: {
                    note: form.note,
                    clips: form.clips.map((clip, i) => ({ src: clipSrcs[i], title: clip.title, caption: clip.caption })),
                    flowTitle: form.flowTitle,
                    flowText: form.flowText,
                    flow: form.flow,
                    builtTitle: form.builtTitle,
                    builtText: form.builtText,
                    built: form.built,
                },
            };
            const res = await fetch("/api/experiences", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "บันทึกไม่สำเร็จ");
            dataChanged("experiences");
            notify(editing ? "บันทึกการแก้ไขแล้ว" : "เพิ่ม Experience แล้ว");
            router.push(data.kind === "demo" ? `/projects/${data.slug}` : "/experience");
        } catch (error) {
            notify(error.message || "บันทึกไม่สำเร็จ", "error");
            setSaving(false);
        }
    };

    if (!checked) return <p className="container mx-auto py-32 text-center text-[14px] text-gray-400">กำลังโหลด…</p>;
    if (!isAdmin) {
        return (
            <main className="container mx-auto flex flex-col items-center gap-4 py-32 text-center">
                <p className="text-[15px] text-gray-600">หน้านี้สำหรับแอดมิน</p>
                <button type="button" onClick={() => openAdmin("login", { stay: true })} className={buttonClass.primary}>
                    เข้าสู่ระบบ
                </button>
            </main>
        );
    }
    if (loadState === "loading") return <p className="container mx-auto py-32 text-center text-[14px] text-gray-400">กำลังโหลด…</p>;
    if (loadState === "missing") {
        return (
            <main className="container mx-auto flex flex-col items-center gap-4 py-32 text-center">
                <p className="text-[15px] text-gray-600">ไม่พบ Experience นี้ (แก้ได้เฉพาะอันที่เพิ่มจากหน้าเว็บ)</p>
                <Link href="/experience" className={buttonClass.outline}>
                    กลับหน้า Experience
                </Link>
            </main>
        );
    }

    const isDemo = form.kind === "demo";

    return (
        <main className="container mx-auto pb-32 pt-10">
            <Link href="/experience" className="inline-flex items-center gap-2 text-[14px] font-medium text-gray-500 transition-colors hover:text-primary">
                <FiArrowLeft /> Experience
            </Link>
            <h1 className="mt-5 text-[32px] font-semibold tracking-[-0.03em] text-primary">{editing ? `แก้ไข ${form.name || "Experience"}` : "เพิ่ม Experience"}</h1>
            <p className="mt-2 max-w-2xl text-[15px] text-gray-500">กรอกตามช่อง แล้วการ์ดกับหน้ารายละเอียดจะออกมาหน้าตาเดียวกับของเดิม ช่องภาษาไทยหรืออังกฤษเว้นว่างได้ ระบบใช้อีกภาษาแทน</p>

            <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_400px]">
                <div className="flex min-w-0 flex-col gap-6">
                    <Section title="1. ประเภท">
                        <div className="flex flex-col gap-1.5">
                            <span className="text-[13px] font-medium text-gray-700">หมวด</span>
                            <div className="flex flex-wrap gap-2">
                                {CATEGORY_ORDER.map((category) => {
                                    const meta = PROJECT_CATEGORIES[category];
                                    const on = form.category === category;
                                    return (
                                        <button
                                            key={category}
                                            type="button"
                                            aria-pressed={on}
                                            onClick={() => update({ category })}
                                            className={`inline-flex h-9 items-center gap-2 rounded-[5px] border px-3.5 text-[13.5px] font-medium transition-colors ${on ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"}`}
                                        >
                                            <span className="h-2.5 w-[3px]" style={{ background: on ? "#fff" : meta.color }} />
                                            {meta.label.th}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {[
                                ["demo", "มีหน้ารายละเอียด", "กดการ์ดแล้วเปิดหน้ารายละเอียด (ภาพ คลิป วิธีทำงาน สิ่งที่ทำ)"],
                                ["live", "เว็บที่ใช้งานจริง", "กดการ์ดแล้วเปิดเว็บจริงแบบเต็มจอ"],
                            ].map(([kind, title, text]) => (
                                <button
                                    key={kind}
                                    type="button"
                                    aria-pressed={form.kind === kind}
                                    onClick={() => update({ kind })}
                                    className={`rounded-xl border p-3.5 text-left transition-colors ${form.kind === kind ? "border-brand-500 bg-brand-50" : "border-gray-200 hover:border-gray-300"}`}
                                >
                                    <span className="block text-[14px] font-semibold text-gray-900">{title}</span>
                                    <span className="mt-0.5 block text-[12.5px] leading-snug text-gray-500">{text}</span>
                                </button>
                            ))}
                        </div>
                        <button
                            type="button"
                            aria-pressed={form.featured}
                            onClick={() => update({ featured: !form.featured })}
                            className={`inline-flex w-fit items-center gap-2 rounded-[5px] border px-3.5 py-2 text-[13.5px] font-medium transition-colors ${form.featured ? "border-amber-400 bg-amber-50 text-amber-700" : "border-gray-200 text-gray-600 hover:border-gray-300"}`}
                        >
                            <FiStar className="h-4 w-4" /> แสดงเป็นการ์ดใหญ่บนหน้าแรก
                        </button>
                    </Section>

                    <Section title="2. การ์ด" text="ส่วนที่เห็นบนหน้า Experience และหน้าแรก">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="ชื่อ" required>
                                <input className={inputClass} value={form.name} onChange={(e) => setName(e.target.value)} placeholder="เช่น FoodRoll BKK" />
                            </Field>
                            <Field label="Slug (URL)" required hint={isDemo ? `/projects/${form.slug || "…"}` : `/live/${form.slug || "…"}`}>
                                <input
                                    className={inputClass}
                                    value={form.slug}
                                    onChange={(e) => {
                                        setSlugTouched(true);
                                        update({ slug: slugify(e.target.value) });
                                    }}
                                />
                            </Field>
                        </div>
                        <BiInput label="บทบาท" hint="บรรทัดเล็กข้างหมวด" value={form.role} onChange={(role) => update({ role })} placeholder={{ th: "ทำเอง · ใช้เองทุกวัน", en: "Solo · Personal tool" }} />
                        <BiInput label="Tagline" required hint="หนึ่งประโยค บอกว่าคืออะไร" value={form.tagline} onChange={(tagline) => update({ tagline })} multiline rows={2} />
                        <ImageDrop label="รูปปก (ภาพหน้าจอ)" hint="แนวนอน 16:10" value={form.poster} onChange={(poster) => update({ poster })} pasteDefault fit="object-cover" />
                        <Field label="ข้อความบนแถบเบราว์เซอร์ของรูปปก" hint="ไม่บังคับ">
                            <input className={inputClass} value={form.displayUrl} onChange={(e) => update({ displayUrl: e.target.value })} placeholder={previewProject.displayUrl} />
                        </Field>

                        <div className="flex flex-col gap-2">
                            <span className="text-[13px] font-medium text-gray-700">ตัวเลขเด่น (สูงสุด 3)</span>
                            {form.stats.map((stat, i) => (
                                <div key={i} className="grid gap-2 md:grid-cols-[120px_1fr]">
                                    <input
                                        className={inputClass}
                                        value={stat.value}
                                        onChange={(e) => update({ stats: form.stats.map((s, j) => (j === i ? { ...s, value: e.target.value } : s)) })}
                                        placeholder={["100,000+", "4", "1–3 s"][i]}
                                    />
                                    <BiInput label="" value={stat.label} onChange={(label) => update({ stats: form.stats.map((s, j) => (j === i ? { ...s, label } : s)) })} placeholder={{ th: "ร้านจาก Google Maps", en: "places from Google Maps" }} />
                                </div>
                            ))}
                        </div>

                        <Field label="Tech" required>
                            <TechInput value={form.tech} onChange={(tech) => update({ tech })} />
                        </Field>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="GitHub" hint="ไม่บังคับ">
                                <input type="url" className={inputClass} value={form.repoUrl} onChange={(e) => update({ repoUrl: e.target.value })} placeholder="https://github.com/…" />
                            </Field>
                            <Field label="ลิงก์เดโม" hint="ไม่บังคับ">
                                <input type="url" className={inputClass} value={form.demoUrl} onChange={(e) => update({ demoUrl: e.target.value })} placeholder="https://…" />
                            </Field>
                            {!isDemo && (
                                <Field label="ลิงก์เว็บจริง" required className="sm:col-span-2">
                                    <input type="url" className={inputClass} value={form.url} onChange={(e) => update({ url: e.target.value })} placeholder="https://…" />
                                </Field>
                            )}
                        </div>
                    </Section>

                    <Section title={isDemo ? "3. หน้ารายละเอียด: ส่วนหัว" : "3. รายละเอียด"} text="บรรทัดบนหัวข้อ คำอธิบายยาว และจุดเด่น">
                        <BiInput label="บรรทัดบนชื่อ" hint="เช่น โปรเจกต์ส่วนตัว · เว็บฝึกภาษา" value={form.badge} onChange={(badge) => update({ badge })} />
                        <BiInput label="คำอธิบาย" required value={form.description} onChange={(description) => update({ description })} multiline rows={5} />
                        <div className="flex flex-col gap-2">
                            <span className="text-[13px] font-medium text-gray-700">จุดเด่น (features)</span>
                            <RowList
                                items={form.features}
                                onChange={(features) => update({ features })}
                                make={bi}
                                max={8}
                                addLabel="เพิ่มจุดเด่น"
                                empty="ยังไม่มีจุดเด่น"
                                render={(item, patch) => <BiInput label="" value={item} onChange={(v) => patch(v)} />}
                            />
                        </div>
                        {isDemo && <BiInput label="หมายเหตุใต้ส่วนหัว" hint="ไม่บังคับ เช่น ทำไมไม่มีลิงก์ดาวน์โหลด" value={form.note} onChange={(note) => update({ note })} multiline rows={2} />}
                    </Section>

                    {isDemo && (
                        <>
                            <Section title="4. ภาพและคลิป" text="ภาพหน้าจอหรือไฟล์ WebP/GIF ที่อัดจากงานจริง พร้อมหัวข้อและคำบรรยาย">
                                <RowList
                                    items={form.clips}
                                    onChange={(clips) => update({ clips })}
                                    make={() => ({ image: imageValue(), title: bi(), caption: bi() })}
                                    addLabel="เพิ่มภาพ"
                                    empty="ยังไม่มีภาพ ส่วนนี้จะถูกซ่อน"
                                    render={(clip, patch) => (
                                        <div className="grid gap-3 lg:grid-cols-[220px_1fr]">
                                            <ImageDrop label="ภาพ" value={clip.image} onChange={(image) => patch({ image })} />
                                            <div className="flex flex-col gap-3">
                                                <BiInput label="หัวข้อ" value={clip.title} onChange={(title) => patch({ title })} />
                                                <BiInput label="คำบรรยาย" value={clip.caption} onChange={(caption) => patch({ caption })} multiline rows={2} />
                                            </div>
                                        </div>
                                    )}
                                />
                            </Section>

                            <Section title="5. ทำงานยังไง" text="ขั้นตอนเรียงจากซ้ายไปขวา ไม่ใส่ก็ได้">
                                <BiInput label="หัวข้อ" hint="เว้นว่าง = ทำงานยังไง" value={form.flowTitle} onChange={(flowTitle) => update({ flowTitle })} />
                                <BiInput label="คำอธิบายสั้น" value={form.flowText} onChange={(flowText) => update({ flowText })} />
                                <RowList
                                    items={form.flow}
                                    onChange={(flow) => update({ flow })}
                                    make={() => ({ who: bi(), text: bi() })}
                                    max={8}
                                    addLabel="เพิ่มขั้นตอน"
                                    empty="ยังไม่มีขั้นตอน ส่วนนี้จะถูกซ่อน"
                                    render={(step, patch) => (
                                        <div className="flex flex-col gap-3">
                                            <BiInput label="ชื่อขั้น" value={step.who} onChange={(who) => patch({ who })} />
                                            <BiInput label="รายละเอียด" value={step.text} onChange={(text) => patch({ text })} multiline rows={2} />
                                        </div>
                                    )}
                                />
                            </Section>

                            <Section title="6. สิ่งที่ผมทำ" text="สิ่งที่รับผิดชอบหรือสร้างเอง ทีละข้อ">
                                <div className="grid gap-4">
                                    <BiInput label="หัวข้อ" hint="เว้นว่าง = สิ่งที่ผมทำ" value={form.builtTitle} onChange={(builtTitle) => update({ builtTitle })} />
                                    <BiInput label="คำอธิบายสั้น" hint="เช่น ทีม 4 คน ผมดูแล Dashboard" value={form.builtText} onChange={(builtText) => update({ builtText })} />
                                </div>
                                <RowList
                                    items={form.built}
                                    onChange={(built) => update({ built })}
                                    make={bi}
                                    addLabel="เพิ่มข้อ"
                                    empty="ยังไม่มีรายการ ส่วนนี้จะถูกซ่อน"
                                    render={(item, patch) => <BiInput label="" value={item} onChange={(v) => patch(v)} multiline rows={2} />}
                                />
                            </Section>
                        </>
                    )}
                </div>

                <aside className="xl:sticky xl:top-6 xl:self-start">
                    <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.14em] text-gray-400">ตัวอย่างการ์ด</p>
                    <div className="pointer-events-none">
                        <ProjectCard project={previewProject} />
                    </div>
                    <div className="mt-5 flex flex-wrap gap-2">
                        <button type="button" onClick={save} disabled={saving} className={`${buttonClass.primary} flex-1`}>
                            {saving ? "กำลังบันทึก…" : editing ? "บันทึกการแก้ไข" : "เพิ่ม Experience"}
                        </button>
                        <Link href="/experience" className={buttonClass.ghost}>
                            ยกเลิก
                        </Link>
                    </div>
                </aside>
            </div>
            <Toast toast={toast} onClose={clearToast} />
        </main>
    );
}
