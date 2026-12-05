"use client";

// Add or edit an Experience from the site, on a page that looks like the real one: pick a template from
// the bar on top, type over the faded guide text, drop pictures into their boxes, and what you save is
// what /projects/<slug> shows. The card settings (category, cover, links …) open from "ตั้งค่าการ์ด" with
// a live preview of the card, so the card keeps the same shape as the ones in data/liveProjects.js.

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FiArrowLeft, FiArrowUpRight, FiGithub, FiHash, FiPlus, FiSettings, FiStar, FiX } from "react-icons/fi";
import ProjectCard from "@/components/projects/ProjectCard";
import { Field, ImageDrop, Modal, Toast, buttonClass, imageValue, inputClass, resolveImage } from "./ui";
import ExperiencePageEditor, { EditLangProvider, Editable, LangEditable, LangToggle, TemplateMenu, toEditorBlock, useEditLang } from "./ExperiencePageEditor";
import { CATEGORY_ORDER, PROJECT_CATEGORIES } from "@/lib/projectMeta";
import { useAdmin } from "@/lib/useAdmin";
import { dataChanged, openAdmin } from "@/lib/adminEvents";
import { EXPERIENCE_TEMPLATES, isBlockEmpty, legacyToBlocks, pick } from "@/lib/experienceBlocks";

const bi = (v) => ({ th: v?.th || "", en: v?.en || "" });
const filled = (v) => !!(v?.th?.trim() || v?.en?.trim());
const imageOf = (block) => block.image?.preview || block.image?.url || "";
const blockEmpty = (block) => (block.type === "image" ? !imageOf(block) : isBlockEmpty(block));
const sideTemplate = () => EXPERIENCE_TEMPLATES[0].blocks().map(toEditorBlock);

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
    blocks: sideTemplate(),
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
        // Entries saved before the page editor (note, clips, flow, built) open as blocks
        blocks: (page.blocks?.length ? page.blocks : legacyToBlocks(page)).map(toEditorBlock),
    };
}

const slugify = (value) =>
    String(value || "")
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80);

// --- Card settings fields ------------------------------------------------------

function LangInput({ value, onChange, placeholder = {} }) {
    const lang = useEditLang();
    const other = lang === "th" ? "en" : "th";
    return <input className={inputClass} value={value[lang]} placeholder={value[other] || placeholder[lang] || ""} onChange={(e) => onChange({ ...value, [lang]: e.target.value })} />;
}

// --- The intro, typed in place (same markup as ProjectIntro) ----------------------

function TechEdit({ value, onChange }) {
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
        <ul className="mt-6 flex max-w-3xl flex-wrap items-center gap-1.5">
            {value.map((item) => (
                <li key={item} className="inline-flex items-center gap-1 rounded-md border border-gray-200 py-0.5 pl-2 pr-1 font-mono text-[12px] text-gray-600">
                    {item}
                    <button type="button" onClick={() => onChange(value.filter((t) => t !== item))} aria-label={`เอา ${item} ออก`} className="rounded text-gray-300 hover:text-red-600">
                        <FiX className="h-3 w-3" />
                    </button>
                </li>
            ))}
            <li>
                <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                            e.preventDefault();
                            add();
                        } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
                    }}
                    onBlur={add}
                    placeholder={value.length ? "+ tech" : "+ Tech เช่น Next.js (Enter) *"}
                    aria-label="เพิ่ม tech"
                    className="h-[26px] w-48 rounded-md border border-dashed border-gray-300 bg-transparent px-2 font-mono text-[12px] text-gray-600 outline-none placeholder:text-gray-400 focus:border-brand-500"
                />
            </li>
        </ul>
    );
}

function FeaturesEdit({ value, onChange }) {
    const lang = useEditLang();
    const [focusAt, setFocusAt] = useState(null);
    const items = value.length ? value : [bi()];
    const insertAfter = (i) => {
        if (items.length >= 8) return;
        const next = [...items];
        next.splice(i + 1, 0, bi());
        onChange(next);
        setFocusAt(i + 1);
    };
    const remove = (i) => {
        onChange(items.filter((_, j) => j !== i));
        setFocusAt(Math.max(0, i - 1));
    };
    return (
        <section className="container mx-auto pt-12">
            <ul className="grid max-w-3xl gap-x-10 gap-y-3 md:grid-cols-2">
                {items.map((feature, i) => (
                    <li key={`${i}-${items.length}`} className="flex gap-3 text-[15px] leading-7 text-gray-600">
                        <span className="text-brand-500">✓</span>
                        <div className="min-w-0 flex-1">
                            <LangEditable
                                single
                                autoFocus={focusAt === i}
                                value={feature}
                                onChange={(v) => onChange(items.map((it, j) => (j === i ? v : it)))}
                                guide={{ th: "จุดเด่น (ไม่บังคับ) กด Enter เพื่อเพิ่มข้อ", en: "Highlight (optional), Enter for another" }}
                                onEnter={() => insertAfter(i)}
                                onBackspaceEmpty={!feature[lang] && items.length > 1 ? () => remove(i) : undefined}
                            />
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function IntroEdit({ form, update, setName }) {
    const setStat = (i, patch) => update({ stats: form.stats.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
    return (
        <section className="container mx-auto pt-12">
            <div className="flex max-w-3xl flex-col gap-4">
                <div className="text-sm text-gray-500">
                    <LangEditable single value={form.badge} onChange={(badge) => update({ badge })} guide={{ th: "บรรทัดบนชื่อ เช่น โปรเจกต์ส่วนตัว · เว็บฝึกภาษา", en: "Line above the name, e.g. Side project · Language app" }} />
                </div>
                <div className="text-3xl font-semibold tracking-tight text-primary sm:text-4xl xl:text-[44px]">
                    <Editable single value={form.name} onChange={setName} placeholder="ชื่อ Experience *" />
                </div>
                <div className="text-lg leading-relaxed text-gray-700">
                    <LangEditable value={form.tagline} onChange={(tagline) => update({ tagline })} guide={{ th: "Tagline หนึ่งประโยค บอกว่าคืออะไร *", en: "One-line tagline: what it is *" }} />
                </div>
                <div className="text-[15px] leading-7 text-gray-600">
                    <LangEditable value={form.description} onChange={(description) => update({ description })} guide={{ th: "คำอธิบาย 2–4 ประโยค: ทำอะไร ใครใช้ ทำไมถึงทำ *", en: "Description in 2–4 sentences: what it does, who uses it, why you built it *" }} />
                </div>
            </div>

            <dl className="mt-8 flex max-w-3xl flex-wrap gap-x-10 gap-y-4 border-t border-gray-200 pt-6">
                {form.stats.map((stat, i) => (
                    <div key={i} className="w-40">
                        <dd className="text-xl font-semibold tabular-nums text-primary">
                            <Editable single value={stat.value} onChange={(value) => setStat(i, { value })} placeholder={["100,000+", "4", "1–3 s"][i]} ariaLabel={`ตัวเลขเด่นที่ ${i + 1}`} />
                        </dd>
                        <dd className="text-[13px] text-gray-500">
                            <LangEditable single value={stat.label} onChange={(label) => setStat(i, { label })} guide={{ th: "คำอธิบายตัวเลข", en: "What the number is" }} />
                        </dd>
                    </div>
                ))}
            </dl>

            <TechEdit value={form.tech} onChange={(tech) => update({ tech })} />
        </section>
    );
}

// Copy of the page's top bar: one item per big heading
function NavPreview({ blocks }) {
    const lang = useEditLang();
    const items = blocks.filter((b) => b.type === "h2" && filled(b.text));
    return (
        <div className="border-b border-gray-200">
            <div className="container mx-auto flex h-12 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
                <span className="mr-2 shrink-0 text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-400">แถบเมนู</span>
                {items.length === 0 && <span className="text-[12.5px] text-gray-400">หัวข้อใหญ่จะขึ้นเป็นเมนูตรงนี้</span>}
                {items.map((b) => (
                    <a key={b.id} href={`#s-${b.id}`} className="inline-flex shrink-0 items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100 hover:text-primary">
                        <FiHash className="h-4 w-4" /> {pick(b.text, lang)}
                    </a>
                ))}
            </div>
        </div>
    );
}

// --- The form ----------------------------------------------------------------------

export default function ExperienceForm({ slug }) {
    const router = useRouter();
    const { checked, isAdmin } = useAdmin();
    const editing = !!slug;
    const [form, setForm] = useState(emptyForm);
    const [loadState, setLoadState] = useState(editing ? "loading" : "ready");
    const [slugTouched, setSlugTouched] = useState(editing);
    const [saving, setSaving] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [toast, setToast] = useState(null);
    const [lang, setLang] = useState("th");

    const notify = (message, type = "success") => setToast({ message, type, at: Date.now() });
    const clearToast = useCallback(() => setToast(null), []);
    const closeSettings = useCallback(() => setSettingsOpen(false), []);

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

    // Ask before leaving with unsaved changes
    useEffect(() => {
        if (!dirty || saving) return;
        const warn = (e) => e.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty, saving]);

    const update = (patch) => {
        setForm((prev) => ({ ...prev, ...patch }));
        setDirty(true);
    };
    const setName = (name) => update(slugTouched ? { name } : { name, slug: slugify(name) });

    const firstImage = form.blocks.find((b) => b.type === "image" && imageOf(b));
    const posterShown = form.poster.preview || form.poster.url || (firstImage ? imageOf(firstImage) : "");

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
            poster: posterShown || "/assets/work/thumb-1.png",
            displayUrl: form.displayUrl || (form.kind === "live" ? form.url.replace(/^https?:\/\//, "") : `${form.slug || "project"} · demo`),
            repoUrl: form.repoUrl,
            demoUrl: form.demoUrl,
            url: form.url,
            detailHref: "#",
        }),
        [form, posterShown]
    );

    const pickTemplate = (template) => {
        const hasContent = form.blocks.some((b) => !blockEmpty(b));
        if (hasContent && !window.confirm(`ใช้ template "${template.name.th}"? เนื้อหาในหน้า (ใต้ส่วนหัว) จะถูกแทนที่ ส่วนหัวกับการ์ดยังอยู่เหมือนเดิม`)) return;
        update({ blocks: template.blocks().map(toEditorBlock) });
        notify(`ใช้ template ${template.name.th} แล้ว พิมพ์ทับข้อความจางๆ หรือวางรูปในกรอบได้เลย`);
    };

    const save = async () => {
        const missing = [
            !form.name.trim() && "ชื่อ",
            !form.slug.trim() && "Slug (ตั้งค่าการ์ด)",
            !filled(form.tagline) && "Tagline",
            !filled(form.description) && "คำอธิบาย",
            !posterShown && "รูปปก (ตั้งค่าการ์ด หรือวางรูปในหน้าอย่างน้อย 1 รูป)",
            form.tech.length === 0 && "Tech",
            form.kind === "live" && !form.url.trim() && "ลิงก์เว็บจริง (ตั้งค่าการ์ด)",
        ].filter(Boolean);
        if (missing.length) {
            notify(`ยังขาด: ${missing.join(", ")}`, "error");
            return;
        }
        setSaving(true);
        try {
            const imageBlocks = form.blocks.filter((b) => b.type === "image" && imageOf(b));
            const [poster, ...imageSrcs] = await Promise.all([resolveImage(form.poster), ...imageBlocks.map((b) => resolveImage(b.image))]);
            const srcOf = new Map(imageBlocks.map((b, i) => [b.id, imageSrcs[i]]));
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
                // No cover picked: the first picture on the page becomes the card's cover
                poster: poster || (firstImage ? srcOf.get(firstImage.id) : ""),
                displayUrl: form.displayUrl || previewProject.displayUrl,
                stats: form.stats,
                tech: form.tech,
                features: form.features.filter(filled).map((text) => ({ text })),
                repoUrl: form.repoUrl,
                demoUrl: form.demoUrl,
                url: form.url,
                page: {
                    // Guide text and picked files stay here; the server keeps only the block fields
                    blocks: form.blocks.map(({ guide, image, ...block }) => (block.type === "image" ? { ...block, src: srcOf.get(block.id) || "" } : block)),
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
    const links = [
        form.repoUrl && { href: form.repoUrl, label: "GitHub", icon: FiGithub },
        form.demoUrl && { href: form.demoUrl, label: lang === "th" ? "เปิดเดโม" : "Open demo", icon: FiArrowUpRight },
        form.url && { href: form.url, label: lang === "th" ? "เปิดเว็บจริง" : "Visit site", icon: FiArrowUpRight },
    ].filter(Boolean);
    const cardMissing = !form.slug || (!isDemo && !form.url);

    return (
        <EditLangProvider value={lang}>
            <main className="min-h-screen pb-32">
                {/* Admin bar */}
                <header className="bar sticky top-14 z-40 border-b border-gray-200 lg:top-0">
                    <div className="container mx-auto flex flex-wrap items-center gap-2 py-2.5">
                        <Link href="/experience" aria-label="กลับหน้า Experience" className="inline-flex h-9 items-center rounded-[5px] px-2 text-gray-500 transition-colors hover:text-primary">
                            <FiArrowLeft className="h-4 w-4" />
                        </Link>
                        <span className="mr-auto min-w-0 truncate text-[14px] font-semibold text-gray-800">{editing ? `แก้ไข ${form.name || "Experience"}` : "เพิ่ม Experience"}</span>
                        {isDemo && <TemplateMenu onPick={pickTemplate} />}
                        <LangToggle lang={lang} onChange={setLang} />
                        <button type="button" onClick={() => setSettingsOpen(true)} className="relative inline-flex h-9 items-center gap-2 rounded-[5px] border border-gray-200 bg-white px-3 text-[13.5px] font-medium text-gray-700 transition-colors hover:border-gray-400">
                            <FiSettings className="h-4 w-4" /> ตั้งค่าการ์ด
                            {cardMissing && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-red-500" />}
                        </button>
                        <button type="button" onClick={save} disabled={saving} className={`${buttonClass.primary} h-9 py-0`}>
                            {saving ? "กำลังบันทึก…" : "บันทึก"}
                        </button>
                    </div>
                </header>

                {isDemo ? (
                    <NavPreview blocks={form.blocks} />
                ) : (
                    <p className="container mx-auto pt-6 text-[13.5px] text-amber-700">ประเภท “เว็บที่ใช้งานจริง”: กดการ์ดแล้วเปิดเว็บจริง จึงไม่มีหน้ารายละเอียด เปลี่ยนได้ใน ตั้งค่าการ์ด</p>
                )}

                <IntroEdit form={form} update={update} setName={setName} />

                <div className="container mx-auto mt-6 flex flex-wrap gap-2">
                    {links.map(({ href, label, icon: Icon }) => (
                        <span key={href} className="inline-flex items-center gap-2 rounded-[5px] border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700">
                            <Icon /> {label}
                        </span>
                    ))}
                    <button type="button" onClick={() => setSettingsOpen(true)} className="inline-flex items-center gap-1.5 rounded-[5px] border border-dashed border-gray-300 px-3 py-2 text-[13px] text-gray-400 transition-colors hover:border-gray-400 hover:text-gray-700">
                        <FiPlus className="h-3.5 w-3.5" /> {links.length ? "แก้ลิงก์" : "ลิงก์ GitHub / เดโม"}
                    </button>
                </div>

                {isDemo && (
                    <>
                        <FeaturesEdit value={form.features} onChange={(features) => update({ features })} />
                        <ExperiencePageEditor blocks={form.blocks} onChange={(blocks) => update({ blocks })} onPickTemplate={pickTemplate} />
                    </>
                )}
            </main>

            <Modal
                open={settingsOpen}
                onClose={closeSettings}
                title="ตั้งค่าการ์ด"
                width="max-w-4xl"
                footer={
                    <button type="button" onClick={closeSettings} className={buttonClass.primary}>
                        เสร็จ
                    </button>
                }
            >
                <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_320px]">
                    <div className="flex flex-col gap-5">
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
                                ["demo", "มีหน้ารายละเอียด", "กดการ์ดแล้วเปิดหน้านี้"],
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
                        <Field label={`บทบาท (${lang.toUpperCase()})`} hint="บรรทัดเล็กข้างหมวดบนการ์ด">
                            <LangInput value={form.role} onChange={(role) => update({ role })} placeholder={{ th: "ทำเอง · ใช้เองทุกวัน", en: "Solo · Personal tool" }} />
                        </Field>
                        <ImageDrop label="รูปปก" hint="ไม่ใส่ = ใช้ภาพแรกในหน้า" value={form.poster} onChange={(poster) => update({ poster })} pasteDefault fit="object-cover" />
                        <Field label="ข้อความบนแถบเบราว์เซอร์ของรูปปก" hint="ไม่บังคับ">
                            <input className={inputClass} value={form.displayUrl} onChange={(e) => update({ displayUrl: e.target.value })} placeholder={previewProject.displayUrl} />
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
                    </div>
                    <aside className="md:sticky md:top-0 md:self-start">
                        <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.14em] text-gray-400">ตัวอย่างการ์ด</p>
                        <div className="pointer-events-none">
                            <ProjectCard project={previewProject} />
                        </div>
                        <p className="mt-3 text-[12px] leading-snug text-gray-400">ชื่อ Tagline ตัวเลขเด่น และ Tech แก้บนหน้าได้เลย</p>
                    </aside>
                </div>
            </Modal>
            <Toast toast={toast} onClose={clearToast} />
        </EditLangProvider>
    );
}
