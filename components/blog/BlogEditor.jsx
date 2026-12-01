"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    FiAlignCenter,
    FiArrowDown,
    FiArrowLeft,
    FiArrowUp,
    FiBookOpen,
    FiCheck,
    FiCheckCircle,
    FiEye,
    FiEdit3,
    FiImage,
    FiLayout,
    FiGrid,
    FiLoader,
    FiPlus,
    FiSave,
    FiTrash2,
    FiType,
    FiUpload,
    FiX,
} from "react-icons/fi";
import { useLang } from "../LanguageProvider";
import HighlightTextarea, { findQuote, locateQuotes } from "./HighlightTextarea";
import PostBody from "./PostBody";
import { CategoryTag } from "./ui";
import { BLOG_CATEGORIES, CATEGORY_KEYS, IMAGE_LAYOUTS, emptyBlock, formatDate, optimizedImage, slugify } from "@/lib/blog";
import { uploadImage } from "@/lib/uploadImage";
import { liveProjects } from "@/data/liveProjects";
import { BLOG_TEMPLATES } from "@/lib/blogTemplates";

const DRAFT_PREFIX = "blog-draft:";
const toDateInput = (v) => {
    const d = v ? new Date(v) : new Date();
    return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
};

function metaFrom(post) {
    return {
        title: post?.title || "",
        eventName: post?.eventName || "",
        slug: post?.slug || "",
        category: post?.category || "event",
        date: toDateInput(post?.date),
        location: post?.location || "",
        tags: (post?.tags || []).join(", "),
        cover: post?.cover || "",
        status: post?.status || "draft",
        relatedProject: post?.relatedProject || "",
        relatedCredential: post?.relatedCredential || "",
    };
}
const blocksFrom = (post) => (post?.blocks?.length ? post.blocks : [emptyBlock("paragraph")]);

const TYPE_LABEL = {
    paragraph: { icon: FiAlignCenter, label: "Text" },
    heading: { icon: FiType, label: "Heading" },
    quote: { icon: FiEdit3, label: "Quote" },
    image: { icon: FiImage, label: "Image" },
    gallery: { icon: FiGrid, label: "Gallery" },
};
const LAYOUT_LABEL = { full: "Full", wide: "Wide", left: "Left + text", right: "Right + text" };
const ISSUE_STYLE = {
    grammar: "bg-red-100 text-red-700",
    spelling: "bg-orange-100 text-orange-700",
    "word-choice": "bg-violet-100 text-violet-700",
    punctuation: "bg-sky-100 text-sky-700",
    style: "bg-gray-100 text-gray-600",
};

const input = "h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-[14px] text-primary outline-none transition-colors focus:border-brand-500";
const label = "mb-1 block text-[12px] font-medium text-gray-500";

// --- Pieces --------------------------------------------------------------

function InsertBar({ onInsert, always = false }) {
    const [open, setOpen] = useState(always);
    if (!open) {
        return (
            <div className="group relative flex h-6 items-center justify-center">
                <div className="absolute inset-x-0 top-1/2 h-px bg-transparent transition-colors group-hover:bg-gray-200" />
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    aria-label="Insert block"
                    className="relative flex h-6 w-6 items-center justify-center rounded-[5px] border border-gray-200 bg-white text-gray-400 opacity-60 transition hover:border-brand-500 hover:text-brand-600 group-hover:opacity-100"
                >
                    <FiPlus className="h-3.5 w-3.5" />
                </button>
            </div>
        );
    }
    return (
        <div className="flex flex-wrap items-center justify-center gap-1.5 py-1">
            {Object.entries(TYPE_LABEL).map(([type, { icon: Icon, label: text }]) => (
                <button
                    key={type}
                    type="button"
                    onClick={() => {
                        onInsert(type);
                        if (!always) setOpen(false);
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[5px] border border-gray-200 bg-white px-3 text-[12px] font-medium text-gray-600 transition-colors hover:border-brand-500 hover:text-brand-600"
                >
                    <Icon className="h-3.5 w-3.5" /> {text}
                </button>
            ))}
            {!always && (
                <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-[5px] text-gray-400 hover:bg-gray-100">
                    <FiX className="h-3.5 w-3.5" />
                </button>
            )}
        </div>
    );
}

function UploadDrop({ multiple = false, onFiles, children, className = "" }) {
    const [over, setOver] = useState(false);
    const fileInput = useRef(null);
    return (
        <div
            onDragOver={(e) => {
                e.preventDefault();
                setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
                e.preventDefault();
                setOver(false);
                const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith("image/"));
                if (files.length) onFiles(multiple ? files : files.slice(0, 1));
            }}
            onClick={() => fileInput.current?.click()}
            className={`cursor-pointer rounded-xl border-2 border-dashed transition-colors ${over ? "border-brand-500 bg-brand-50" : "border-gray-200 hover:border-gray-300"} ${className}`}
        >
            <input
                ref={fileInput}
                type="file"
                accept="image/*"
                multiple={multiple}
                hidden
                onChange={(e) => {
                    const files = [...e.target.files];
                    e.target.value = "";
                    if (files.length) onFiles(files);
                }}
            />
            {children}
        </div>
    );
}

function ImageBlockEditor({ block, onChange, upload }) {
    const [busy, setBusy] = useState(false);
    const onFiles = async ([file]) => {
        setBusy(true);
        try {
            onChange({ url: await upload(file) });
        } finally {
            setBusy(false);
        }
    };
    return (
        <div className="space-y-3">
            {block.url ? (
                <div className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={optimizedImage(block.url, 1000)} alt="" className="max-h-[360px] w-full rounded-lg bg-gray-100 object-contain" />
                    <button type="button" onClick={() => onChange({ url: "" })} className="absolute right-2 top-2 rounded-[5px] bg-black/60 px-2.5 py-1 text-[12px] text-white hover:bg-black/80">
                        Replace
                    </button>
                </div>
            ) : (
                <UploadDrop onFiles={onFiles} className="flex h-36 flex-col items-center justify-center gap-2 text-[13px] text-gray-500">
                    {busy ? <FiLoader className="h-5 w-5 animate-spin" /> : <FiUpload className="h-5 w-5" />}
                    {busy ? "Uploading…" : "Drop an image here or click to choose"}
                </UploadDrop>
            )}
            <div className="flex flex-wrap gap-1.5">
                {IMAGE_LAYOUTS.map((layout) => (
                    <button
                        key={layout}
                        type="button"
                        onClick={() => onChange({ layout })}
                        className={`h-8 rounded-[5px] border px-3 text-[12px] font-medium transition-colors ${
                            block.layout === layout ? "border-brand-600 bg-brand-600 text-white" : "border-gray-200 text-gray-600 hover:border-gray-300"
                        }`}
                    >
                        {LAYOUT_LABEL[layout]}
                    </button>
                ))}
            </div>
            <input value={block.caption} onChange={(e) => onChange({ caption: e.target.value })} placeholder="Caption (optional, in English)" className={input} />
        </div>
    );
}

function GalleryBlockEditor({ block, onChange, upload }) {
    const [busy, setBusy] = useState(0);
    const images = block.images || [];
    const onFiles = async (files) => {
        setBusy(files.length);
        try {
            const urls = [];
            for (const file of files) {
                urls.push(await upload(file));
                setBusy((n) => n - 1);
            }
            onChange({ images: [...images, ...urls.map((url) => ({ url, caption: "" }))] });
        } finally {
            setBusy(0);
        }
    };
    const setImage = (i, patch) => onChange({ images: images.map((img, j) => (j === i ? { ...img, ...patch } : img)) });
    return (
        <div className="space-y-3">
            {images.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {images.map((img, i) => (
                        <div key={img.url + i} className="space-y-1.5">
                            <div className="relative">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={optimizedImage(img.url, 500)} alt="" className="aspect-[4/3] w-full rounded-lg bg-gray-100 object-cover" />
                                <button
                                    type="button"
                                    onClick={() => onChange({ images: images.filter((_, j) => j !== i) })}
                                    aria-label="Remove image"
                                    className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-[5px] bg-black/60 text-white hover:bg-black/80"
                                >
                                    <FiX className="h-3.5 w-3.5" />
                                </button>
                            </div>
                            <input value={img.caption} onChange={(e) => setImage(i, { caption: e.target.value })} placeholder="Caption" className={`${input} h-8 text-[12px]`} />
                        </div>
                    ))}
                </div>
            )}
            <UploadDrop multiple onFiles={onFiles} className="flex h-20 items-center justify-center gap-2 text-[13px] text-gray-500">
                {busy ? <FiLoader className="h-4 w-4 animate-spin" /> : <FiUpload className="h-4 w-4" />}
                {busy ? `Uploading ${busy}…` : "Add photos (drop several or click)"}
            </UploadDrop>
        </div>
    );
}

// A clearly marked place to type: labelled box with a border; clicking anywhere in it puts the cursor in the text
const FIELD = "block cursor-text rounded-[5px] border border-gray-300 bg-[rgb(var(--page))] px-3.5 py-3 transition-[border-color,box-shadow] hover:border-gray-400 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20";
const FIELD_LABEL = "mb-1.5 block text-[12px] font-medium text-gray-500";

function WriteField({ label, children }) {
    return (
        <label className="block">
            <span className={FIELD_LABEL}>{label}</span>
            <span className={FIELD}>{children}</span>
        </label>
    );
}

const FIELD_TEXT = {
    paragraph: { th: "พิมพ์ย่อหน้าตรงนี้ (ภาษาอังกฤษ)", en: "Type your paragraph here" },
    heading: { th: "พิมพ์หัวข้อตรงนี้", en: "Type the heading here" },
    quote: { th: "พิมพ์ข้อความที่อยากเน้นตรงนี้", en: "Type the quote here" },
};

const TEXT_STYLE = {
    paragraph: "min-h-[6rem] text-[16px] leading-7 text-gray-700",
    heading: "text-[22px] font-semibold leading-snug text-primary",
    quote: "border-l-[3px] border-brand-400 pl-4 font-serif text-[19px] italic leading-snug text-primary",
};
const PLACEHOLDER = {
    paragraph: "Write in English… (**bold**, *italic*, [link](https://…), - list)",
    heading: "Section heading",
    quote: "A quote or key takeaway",
};

function BlockCard({ block, index, count, onChange, onMove, onRemove, upload, issues, activeIssueId, textRef }) {
    const { tx } = useLang();
    const { icon: Icon, label: text } = TYPE_LABEL[block.type];
    const textIssues = issues.filter((i) => i.field === "text");
    return (
        <div id={`block-${block.id}`} className="group/block rounded-2xl border border-gray-200 bg-white p-4 transition-colors focus-within:border-gray-300 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-400">
                    <Icon className="h-3.5 w-3.5" /> {text}
                    {issues.length > 0 && <span className="ml-1 rounded-[5px] bg-amber-100 px-1.5 py-px text-[10px] text-amber-700">{issues.length}</span>}
                </span>
                <span className="flex items-center gap-0.5 opacity-70 transition-opacity group-hover/block:opacity-100">
                    <button type="button" disabled={index === 0} onClick={() => onMove(-1)} aria-label="Move up" className="rounded-[5px] p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30">
                        <FiArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" disabled={index === count - 1} onClick={() => onMove(1)} aria-label="Move down" className="rounded-[5px] p-1.5 text-gray-500 hover:bg-gray-100 disabled:opacity-30">
                        <FiArrowDown className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={onRemove} aria-label="Delete block" className="rounded-[5px] p-1.5 text-gray-500 hover:bg-red-50 hover:text-red-600">
                        <FiTrash2 className="h-4 w-4" />
                    </button>
                </span>
            </div>
            {block.guide && (
                <div className="mb-3 flex items-start gap-2.5 border-l-2 border-gray-300 bg-gray-50 px-3 py-2 text-[12.5px] leading-5 text-gray-600">
                    <span className="shrink-0 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-gray-400">Guide</span>
                    <span className="flex-1">{block.guide}</span>
                    <button type="button" onClick={() => onChange({ guide: "" })} aria-label="Hide guide" title="Hide guide" className="text-gray-400 hover:text-primary">
                        <FiX className="h-3.5 w-3.5" />
                    </button>
                </div>
            )}
            {block.type === "image" ? (
                <ImageBlockEditor block={block} onChange={onChange} upload={upload} />
            ) : block.type === "gallery" ? (
                <GalleryBlockEditor block={block} onChange={onChange} upload={upload} />
            ) : (
                <WriteField label={tx(FIELD_TEXT[block.type])}>
                    <HighlightTextarea
                        ref={textRef}
                        value={block.text}
                        onChange={(e) => onChange({ text: e.target.value })}
                        issues={textIssues}
                        activeId={activeIssueId}
                        placeholder={block.starter || PLACEHOLDER[block.type]}
                        spellCheck={false}
                        className={`p-0 ${TEXT_STYLE[block.type]}`}
                    />
                </WriteField>
            )}
        </div>
    );
}

function ScoreSparkline({ scores }) {
    if (scores.length < 2) return null;
    const w = 220;
    const h = 44;
    const step = w / (scores.length - 1);
    const points = scores.map((s, i) => `${(i * step).toFixed(1)},${(h - (s / 100) * (h - 6) - 3).toFixed(1)}`).join(" ");
    return (
        <svg viewBox={`0 0 ${w} ${h}`} className="mt-3 h-11 w-full" aria-label={`Score history: ${scores.join(", ")}`}>
            <polyline points={points} fill="none" stroke="rgb(var(--b500))" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
            {scores.map((s, i) => (
                <circle key={i} cx={i * step} cy={h - (s / 100) * (h - 6) - 3} r="2.5" fill="rgb(var(--b600))" />
            ))}
        </svg>
    );
}

function ReviewPanel({ review, vocab, history, busy, error, onReview, onVocab, onJump, activeIssueId, blocks, tab, setTab }) {
    const { tx } = useLang();
    // Which issues still match the current text; the rest were probably fixed
    const stillThere = useMemo(() => {
        if (!review) return {};
        const byBlock = {};
        for (const issue of review.issues) (byBlock[issue.blockId] ||= []).push(issue);
        const live = {};
        for (const block of blocks) {
            const issues = byBlock[block.id];
            if (!issues) continue;
            const textIssues = issues.filter((i) => i.field === "text");
            const spots = locateQuotes(block.text || "", textIssues);
            for (const i of issues) live[i.id] = i.field !== "text" || !i.quote || Boolean(spots[i.id]);
        }
        return live;
    }, [review, blocks]);
    const openCount = review ? review.issues.filter((i) => stillThere[i.id]).length : 0;
    const scoreColor = !review ? "" : review.score >= 90 ? "text-emerald-600" : review.score >= 70 ? "text-amber-600" : "text-red-600";

    return (
        <div className="rounded-2xl border border-gray-200 bg-white">
            <div className="flex border-b border-gray-200 text-[13px] font-medium">
                {[
                    ["grammar", "Grammar"],
                    ["vocab", tx({ th: "คำศัพท์", en: "Vocabulary" })],
                ].map(([key, text]) => (
                    <button key={key} type="button" onClick={() => setTab(key)} className={`flex-1 py-3 transition-colors ${tab === key ? "border-b-2 border-brand-600 text-primary" : "text-gray-500 hover:text-primary"}`}>
                        {text}
                    </button>
                ))}
            </div>

            <div className="p-4">
                <button
                    type="button"
                    onClick={tab === "grammar" ? onReview : onVocab}
                    disabled={Boolean(busy)}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[5px] bg-brand-600 text-[14px] font-medium text-white transition-opacity hover:bg-brand-700 disabled:opacity-50"
                >
                    {busy === tab ? <FiLoader className="animate-spin" /> : <FiCheckCircle />}
                    {tab === "grammar" ? (review ? tx({ th: "ตรวจอีกครั้ง", en: "Review again" }) : tx({ th: "ตรวจ grammar", en: "Check grammar" })) : tx({ th: "แนะนำคำศัพท์", en: "Suggest words" })}
                </button>
                {error && <p className="mt-2 text-[12px] text-red-500">{error}</p>}
                <p className="mt-2 text-[11px] leading-4 text-gray-400">
                    {tab === "grammar"
                        ? tx({ th: "AI ชี้จุดและอธิบาย แต่ไม่เขียนคำตอบให้ ต้องแก้เอง", en: "AI points out mistakes and explains them — it never writes the fix for you." })
                        : tx({ th: "คำที่ลองหาอ่านเพิ่ม ไม่ได้แก้ประโยคให้", en: "Words worth looking up — your sentences stay yours." })}
                </p>

                {tab === "grammar" && review && (
                    <div className="mt-4">
                        <div className="flex items-end justify-between">
                            <div>
                                <p className={`text-[40px] font-semibold leading-none tracking-tight ${scoreColor}`}>{review.score}%</p>
                                <p className="mt-1 text-[12px] text-gray-500">
                                    {review.correct}/{review.total} {tx({ th: "ประโยคถูก", en: "sentences correct" })}
                                    {review.level && <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[11px]">CEFR {review.level}</span>}
                                </p>
                            </div>
                            <p className="text-right text-[12px] text-gray-500">
                                {openCount} {tx({ th: "จุดที่ยังเหลือ", en: "left to fix" })}
                            </p>
                        </div>
                        <ScoreSparkline scores={history} />
                        {review.summary && <p className="mt-3 rounded-lg bg-gray-50 p-3 text-[13px] leading-5 text-gray-600">{review.summary}</p>}

                        <ul className="mt-4 space-y-2">
                            {review.issues.map((issue) => {
                                const live = stillThere[issue.id] ?? true;
                                return (
                                    <li key={issue.id}>
                                        <button
                                            type="button"
                                            onClick={() => onJump(issue)}
                                            className={`w-full rounded-lg border p-3 text-left transition-colors ${
                                                activeIssueId === issue.id ? "border-amber-400 bg-amber-50/60" : "border-gray-200 hover:border-gray-300"
                                            } ${live ? "" : "opacity-50"}`}
                                        >
                                            <span className="flex items-center gap-2">
                                                <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${ISSUE_STYLE[issue.type]}`}>{issue.type}</span>
                                                {!live && (
                                                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600">
                                                        <FiCheck /> {tx({ th: "แก้แล้ว?", en: "changed" })}
                                                    </span>
                                                )}
                                            </span>
                                            {issue.quote && <span className={`mt-2 block font-mono text-[13px] text-primary ${live ? "" : "line-through"}`}>“{issue.quote}”</span>}
                                            <span className="mt-1 block text-[13px] leading-5 text-gray-600">{issue.why}</span>
                                            {issue.hint && <span className="mt-1 block text-[12px] leading-5 text-brand-700"><span className="font-semibold">Hint:</span> {issue.hint}</span>}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                        {review.issues.length === 0 && <p className="mt-4 text-center text-[13px] text-emerald-600">{tx({ th: "ไม่เจอจุดผิด เยี่ยม!", en: "No mistakes found. Nice!" })}</p>}
                    </div>
                )}

                {tab === "vocab" && vocab && (
                    <ul className="mt-4 space-y-2">
                        {vocab.map((w, i) => (
                            <li key={i}>
                                <button type="button" onClick={() => onJump({ blockId: w.blockId, field: w.field, quote: w.word })} className="w-full rounded-lg border border-gray-200 p-3 text-left hover:border-gray-300">
                                    <span className="font-mono text-[13px] text-primary">“{w.word}”</span>
                                    <span className="mt-1.5 flex flex-wrap gap-1.5">
                                        {w.suggestions.map((s) => (
                                            <span key={s} className="rounded-[5px] bg-brand-50 px-2 py-0.5 text-[12px] font-medium text-brand-700">
                                                {s}
                                            </span>
                                        ))}
                                    </span>
                                    <span className="mt-1.5 block text-[12px] leading-5 text-gray-600">{w.meaning}</span>
                                </button>
                            </li>
                        ))}
                        {vocab.length === 0 && <p className="text-center text-[13px] text-gray-500">{tx({ th: "ไม่มีคำแนะนำ", en: "No suggestions." })}</p>}
                    </ul>
                )}
            </div>
        </div>
    );
}

function TemplatePicker({ onPick, onClose }) {
    const { tx } = useLang();
    return (
        <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="flex items-center gap-2 text-[15px] font-semibold text-primary">
                        <FiLayout /> {tx({ th: "เริ่มจาก template", en: "Start from a template" })}
                    </h2>
                    <p className="mt-0.5 text-[12.5px] text-gray-500">
                        {tx({ th: "ใส่โครงหัวข้อ คำแนะนำแต่ละย่อหน้า และประโยคตั้งต้นให้ แล้วพิมพ์ทับเองได้เลย", en: "Adds sections, a guide for each paragraph and sentence starters to write over." })}
                    </p>
                </div>
                {onClose && (
                    <button type="button" onClick={onClose} aria-label="Close" className="rounded-[5px] p-1 text-gray-400 hover:bg-white hover:text-primary">
                        <FiX />
                    </button>
                )}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {BLOG_TEMPLATES.map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        onClick={() => onPick(t)}
                        className="rounded-lg border border-gray-200 bg-white p-4 text-left transition-colors hover:border-gray-500"
                    >
                        <CategoryTag category={t.category} />
                        <span className="mt-2 block text-[15px] font-semibold text-primary">{tx(t.name)}</span>
                        <span className="mt-1 block text-[12.5px] leading-5 text-gray-500">{tx(t.about)}</span>
                    </button>
                ))}
            </div>
        </section>
    );
}

const isBlank = (blocks) => blocks.every((b) => !b.text?.trim() && !b.url && !b.images?.length);

// --- Editor ---------------------------------------------------------------

export default function BlogEditor({ post }) {
    const { tx, lang } = useLang();
    const router = useRouter();
    const [originalSlug, setOriginalSlug] = useState(post?.slug || "");
    const [meta, setMeta] = useState(() => metaFrom(post));
    const [blocks, setBlocks] = useState(() => blocksFrom(post));
    const [slugEdited, setSlugEdited] = useState(Boolean(post?.slug));
    const [dirty, setDirty] = useState(false);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState(null); // { kind: "ok"|"error", text }
    const [restored, setRestored] = useState(null); // time of a draft restored from this browser
    const [preview, setPreview] = useState(false);
    const [review, setReview] = useState(() => post?.reviews?.[post.reviews.length - 1] || null);
    const [history, setHistory] = useState(() => (post?.reviews || []).map((r) => r.score));
    const [vocab, setVocab] = useState(null);
    const [busy, setBusy] = useState(null);
    const [reviewError, setReviewError] = useState("");
    const [activeIssueId, setActiveIssueId] = useState(null);
    const [tab, setTab] = useState("grammar");
    const textRefs = useRef({});
    const [coverBusy, setCoverBusy] = useState(false);
    const [showTemplates, setShowTemplates] = useState(!post);

    const applyTemplate = (template) => {
        if (!isBlank(blocks) && !window.confirm(tx({ th: "แทนที่เนื้อหาปัจจุบันด้วย template นี้?", en: "Replace the current content with this template?" }))) return;
        setBlocks(template.blocks());
        setMeta((m) => ({ ...m, category: template.category }));
        setDirty(true);
        setShowTemplates(false);
        setReview(null);
    };

    const draftKey = `${DRAFT_PREFIX}${post?.slug || "new"}`;

    // --- Local backup: every change is kept in this browser until it is saved to the server ---
    useEffect(() => {
        try {
            const saved = JSON.parse(localStorage.getItem(draftKey) || "null");
            if (!saved?.meta || !Array.isArray(saved.blocks)) return;
            const serverTime = post?.updatedAt ? new Date(post.updatedAt).getTime() : 0;
            if (saved.savedAt <= serverTime) {
                localStorage.removeItem(draftKey); // the server copy is newer
                return;
            }
            setMeta(saved.meta);
            setBlocks(saved.blocks);
            setSlugEdited(Boolean(saved.slugEdited));
            setDirty(true);
            setRestored(saved.savedAt);
        } catch {}
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!dirty) return;
        const t = setTimeout(() => {
            try {
                localStorage.setItem(draftKey, JSON.stringify({ meta, blocks, slugEdited, savedAt: Date.now() }));
            } catch {}
        }, 600);
        return () => clearTimeout(t);
    }, [meta, blocks, slugEdited, dirty, draftKey]);

    const discardLocal = () => {
        try {
            localStorage.removeItem(draftKey);
        } catch {}
        setMeta(metaFrom(post));
        setBlocks(blocksFrom(post));
        setSlugEdited(Boolean(post?.slug));
        setDirty(false);
        setRestored(null);
    };

    // Warn before leaving with changes that are not on the server yet (they are still in localStorage)
    useEffect(() => {
        if (!dirty) return;
        const onLeave = (e) => {
            e.preventDefault();
            e.returnValue = "";
        };
        window.addEventListener("beforeunload", onLeave);
        return () => window.removeEventListener("beforeunload", onLeave);
    }, [dirty]);

    const setField = (key, value) => {
        setMeta((m) => {
            const next = { ...m, [key]: value };
            if (key === "title" && !slugEdited) next.slug = slugify(value);
            return next;
        });
        setDirty(true);
    };

    const updateBlock = (id, patch) => {
        setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, ...patch } : b)));
        setDirty(true);
    };
    const insertBlock = (at, type) => {
        const block = emptyBlock(type);
        setBlocks((bs) => [...bs.slice(0, at), block, ...bs.slice(at)]);
        setDirty(true);
        if (["paragraph", "heading", "quote"].includes(type)) setTimeout(() => textRefs.current[block.id]?.focus(), 30);
    };
    const moveBlock = (index, dir) => {
        setBlocks((bs) => {
            const next = [...bs];
            const [b] = next.splice(index, 1);
            next.splice(index + dir, 0, b);
            return next;
        });
        setDirty(true);
    };
    const removeBlock = (id) => {
        const block = blocks.find((b) => b.id === id);
        const hasContent = block && (block.text?.trim() || block.url || block.images?.length);
        if (hasContent && !window.confirm(tx({ th: "ลบ block นี้?", en: "Delete this block?" }))) return;
        setBlocks((bs) => bs.filter((b) => b.id !== id));
        setDirty(true);
    };

    const upload = useCallback(async (file) => {
        try {
            return await uploadImage(file, { folder: "blog" });
        } catch (err) {
            setNotice({ kind: "error", text: `Upload failed: ${err.message}` });
            throw err;
        }
    }, []);

    const save = useCallback(
        async (statusOverride) => {
            if (saving) return;
            setSaving(true);
            setNotice(null);
            const payload = {
                ...meta,
                status: statusOverride || meta.status,
                tags: meta.tags.split(",").map((t) => t.trim()).filter(Boolean),
                blocks,
            };
            try {
                const res = await fetch(originalSlug ? `/api/posts/${originalSlug}` : "/api/posts", {
                    method: originalSlug ? "PUT" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error || "Save failed");
                try {
                    localStorage.removeItem(draftKey);
                } catch {}
                setMeta(metaFrom(data));
                setDirty(false);
                setRestored(null);
                setNotice({ kind: "ok", text: data.status === "published" ? tx({ th: "บันทึกและเผยแพร่แล้ว", en: "Saved and published" }) : tx({ th: "บันทึก draft แล้ว", en: "Draft saved" }) });
                if (data.slug !== originalSlug) {
                    setOriginalSlug(data.slug);
                    router.replace(`/blog/${data.slug}/edit`);
                }
            } catch (err) {
                setNotice({ kind: "error", text: err.message });
            } finally {
                setSaving(false);
            }
        },
        [saving, meta, blocks, originalSlug, draftKey, router, tx]
    );

    // Ctrl/Cmd + S saves
    useEffect(() => {
        const onKey = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                e.preventDefault();
                save();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [save]);

    const remove = async () => {
        if (!originalSlug || !window.confirm(tx({ th: "ลบโพสต์นี้ถาวร? ย้อนกลับไม่ได้", en: "Delete this post for good? This cannot be undone." }))) return;
        const res = await fetch(`/api/posts/${originalSlug}`, { method: "DELETE" });
        if (res.ok) {
            try {
                localStorage.removeItem(draftKey);
            } catch {}
            setDirty(false);
            router.push("/blog");
            router.refresh();
        } else {
            setNotice({ kind: "error", text: "Delete failed" });
        }
    };

    const runReview = async (mode) => {
        setBusy(mode);
        setReviewError("");
        try {
            const res = await fetch("/api/blog-review", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ blocks, slug: originalSlug || undefined, mode }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "Review failed");
            if (mode === "vocab") setVocab(data.words || []);
            else {
                setReview(data);
                setHistory((h) => [...h, data.score]);
                setActiveIssueId(null);
            }
        } catch (err) {
            setReviewError(err.message);
        } finally {
            setBusy(null);
        }
    };

    // Scroll to the block and select the quoted words in the textarea
    const jumpTo = (issue) => {
        if (issue.id) setActiveIssueId(issue.id);
        setPreview(false);
        setTimeout(() => {
            document.getElementById(`block-${issue.blockId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
            const el = textRefs.current[issue.blockId];
            if (el && issue.field === "text" && issue.quote) {
                const at = findQuote(el.value, issue.quote);
                if (at !== -1) {
                    el.focus({ preventScroll: true });
                    el.setSelectionRange(at, at + issue.quote.length);
                }
            }
        }, 30);
    };

    const issuesByBlock = useMemo(() => {
        const map = {};
        for (const issue of review?.issues || []) (map[issue.blockId] ||= []).push(issue);
        return map;
    }, [review]);

    const onCover = async (file) => {
        setCoverBusy(true);
        try {
            setField("cover", await upload(file));
        } catch {
        } finally {
            setCoverBusy(false);
        }
    };

    const previewPost = { ...meta, blocks };

    return (
        <main className="mx-auto max-w-[1240px] px-5 pb-32 pt-8 sm:px-8 lg:pt-10">
            {/* Top bar */}
            <div className="sticky top-14 z-20 -mx-5 mb-6 flex flex-wrap items-center gap-2 border-b border-gray-200 bg-[rgb(var(--page)/0.95)] px-5 py-3 backdrop-blur sm:-mx-8 sm:px-8 lg:top-0">
                <Link href={originalSlug ? `/blog/${originalSlug}` : "/blog"} className="mr-auto inline-flex items-center gap-2 text-[14px] font-medium text-gray-500 hover:text-primary">
                    <FiArrowLeft /> {originalSlug ? tx({ th: "ดูโพสต์", en: "View post" }) : "Blog"}
                </Link>
                <span className={`text-[12px] ${dirty ? "text-amber-600" : "text-gray-400"}`}>
                    {dirty ? tx({ th: "ยังไม่บันทึก · เก็บไว้ในเครื่องแล้ว", en: "Unsaved · kept in this browser" }) : originalSlug ? tx({ th: "บันทึกแล้ว", en: "Saved" }) : ""}
                </span>
                {!preview && (
                    <button
                        type="button"
                        onClick={() => setShowTemplates((v) => !v)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-[5px] border border-gray-200 px-3 text-[13px] font-medium text-gray-600 hover:text-primary"
                    >
                        <FiLayout /> Template
                    </button>
                )}
                <button
                    type="button"
                    onClick={() => setPreview((p) => !p)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[5px] border border-gray-200 px-3 text-[13px] font-medium text-gray-600 hover:text-primary"
                >
                    {preview ? <FiEdit3 /> : <FiEye />} {preview ? tx({ th: "แก้ไข", en: "Edit" }) : tx({ th: "ดูตัวอย่าง", en: "Preview" })}
                </button>
                {originalSlug && (
                    <button type="button" onClick={remove} aria-label="Delete post" className="flex h-9 w-9 items-center justify-center rounded-[5px] border border-gray-200 text-gray-500 hover:border-red-300 hover:text-red-600">
                        <FiTrash2 />
                    </button>
                )}
                <button
                    type="button"
                    onClick={() => save("draft")}
                    disabled={saving}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[5px] border border-gray-200 px-4 text-[13px] font-medium text-primary hover:border-gray-300 disabled:opacity-50"
                >
                    <FiSave /> {meta.status === "published" ? tx({ th: "เลิกเผยแพร่", en: "Unpublish" }) : tx({ th: "บันทึก draft", en: "Save draft" })}
                </button>
                <button
                    type="button"
                    onClick={() => save("published")}
                    disabled={saving}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[5px] bg-brand-600 px-4 text-[13px] font-medium text-white hover:bg-brand-700 disabled:opacity-50"
                >
                    {saving ? <FiLoader className="animate-spin" /> : <FiBookOpen />} {meta.status === "published" ? tx({ th: "บันทึก", en: "Save" }) : tx({ th: "เผยแพร่", en: "Publish" })}
                </button>
            </div>

            {restored && (
                <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800">
                    {tx({ th: "กู้งานที่ยังไม่ได้บันทึกจากเครื่องนี้แล้ว", en: "Restored unsaved work from this browser" })} ({new Date(restored).toLocaleString(lang === "th" ? "th-TH" : "en-GB")})
                    <button type="button" onClick={discardLocal} className="ml-auto font-medium underline underline-offset-2">
                        {tx({ th: "ทิ้ง ใช้ฉบับที่บันทึกไว้", en: "Discard, use saved version" })}
                    </button>
                </div>
            )}
            {notice && (
                <div className={`mb-4 rounded-xl px-4 py-3 text-[13px] ${notice.kind === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{notice.text}</div>
            )}

            <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
                <div className="min-w-0">
                    {preview ? (
                        <div className="mx-auto max-w-[760px]">
                            <div className="flex flex-wrap items-center gap-x-3">
                                <CategoryTag category={meta.category} />
                                {meta.eventName && <span className="text-[14px] font-medium text-brand-600">{meta.eventName}</span>}
                            </div>
                            <h1 className="mt-3 text-[34px] font-semibold leading-[1.12] tracking-[-0.03em] text-primary sm:text-[44px]">{meta.title || "Untitled"}</h1>
                            <p className="mt-4 font-mono text-[13px] text-gray-500">
                                {formatDate(meta.date, lang)}
                                {meta.location && ` · ${meta.location}`}
                            </p>
                            {meta.cover && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={optimizedImage(meta.cover, 1600)} alt="" className="mt-8 aspect-[16/9] w-full rounded-2xl object-cover" />
                            )}
                            <div className="mt-10">
                                <PostBody blocks={previewPost.blocks} />
                            </div>
                        </div>
                    ) : (
                        <>
                            {showTemplates && <TemplatePicker onPick={applyTemplate} onClose={() => setShowTemplates(false)} />}
                            {/* Post details */}
                            <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
                                <WriteField label={tx({ th: "ชื่องาน / ชื่อคอร์ส", en: "Event or course name" })}>
                                    <input
                                        value={meta.eventName}
                                        onChange={(e) => setField("eventName", e.target.value)}
                                        placeholder="Google I/O Extended Bangkok 2026"
                                        className="w-full bg-transparent text-[15px] font-medium text-brand-600 outline-none placeholder:text-gray-400"
                                    />
                                </WriteField>
                                <div className="mt-4">
                                    <WriteField label={tx({ th: "หัวข้อโพสต์ (ภาษาอังกฤษ)", en: "Post title" })}>
                                        <HighlightTextarea
                                            value={meta.title}
                                            onChange={(e) => setField("title", e.target.value.replace(/\n/g, " "))}
                                            placeholder="What I learned at …"
                                            className="p-0 text-[26px] font-semibold leading-tight tracking-[-0.02em] text-primary placeholder:text-gray-400"
                                        />
                                    </WriteField>
                                </div>
                                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                    <div>
                                        <span className={label}>{tx({ th: "หมวด", en: "Category" })}</span>
                                        <select value={meta.category} onChange={(e) => setField("category", e.target.value)} className={input}>
                                            {CATEGORY_KEYS.map((key) => (
                                                <option key={key} value={key}>
                                                    {tx(BLOG_CATEGORIES[key].label)}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <label>
                                        <span className={label}>{tx({ th: "วันที่", en: "Date" })}</span>
                                        <input type="date" value={meta.date} onChange={(e) => setField("date", e.target.value)} className={input} />
                                    </label>
                                    <label className="lg:col-span-2">
                                        <span className={label}>{tx({ th: "สถานที่", en: "Location" })}</span>
                                        <input value={meta.location} onChange={(e) => setField("location", e.target.value)} placeholder="Bangkok" className={input} />
                                    </label>
                                    <label className="sm:col-span-2">
                                        <span className={label}>Tags ({tx({ th: "คั่นด้วย ,", en: "comma separated" })})</span>
                                        <input value={meta.tags} onChange={(e) => setField("tags", e.target.value)} placeholder="AI, Cloud" className={input} />
                                    </label>
                                    <label className="sm:col-span-2">
                                        <span className={label}>URL slug</span>
                                        <input
                                            value={meta.slug}
                                            onChange={(e) => {
                                                setSlugEdited(true);
                                                setField("slug", slugify(e.target.value) || e.target.value.toLowerCase());
                                            }}
                                            placeholder="my-first-post"
                                            className={`${input} font-mono text-[13px]`}
                                        />
                                    </label>
                                    <label className="sm:col-span-2">
                                        <span className={label}>{tx({ th: "โปรเจกต์ที่เกี่ยวข้อง", en: "Related project" })}</span>
                                        <select value={meta.relatedProject} onChange={(e) => setField("relatedProject", e.target.value)} className={input}>
                                            <option value="">—</option>
                                            {liveProjects.map((p) => (
                                                <option key={p.slug} value={p.slug}>
                                                    {p.name}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="sm:col-span-2">
                                        <span className={label}>{tx({ th: "ลิงก์ใบรับรอง", en: "Certificate link" })}</span>
                                        <input value={meta.relatedCredential} onChange={(e) => setField("relatedCredential", e.target.value)} placeholder="https://www.credly.com/…" className={input} />
                                    </label>
                                </div>
                                <div className="mt-4">
                                    <span className={label}>{tx({ th: "รูปปก (ไม่ใส่ก็ได้ จะใช้รูปแรกในโพสต์)", en: "Cover (optional — the first photo is used otherwise)" })}</span>
                                    {meta.cover ? (
                                        <div className="relative w-fit">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={optimizedImage(meta.cover, 600)} alt="" className="h-28 rounded-lg object-cover" />
                                            <button type="button" onClick={() => setField("cover", "")} aria-label="Remove cover" className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-[5px] bg-black/60 text-white">
                                                <FiX className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    ) : (
                                        <UploadDrop onFiles={([f]) => onCover(f)} className="flex h-16 items-center justify-center gap-2 text-[13px] text-gray-500">
                                            {coverBusy ? <FiLoader className="animate-spin" /> : <FiUpload />} {coverBusy ? "Uploading…" : tx({ th: "เลือกรูปปก", en: "Choose a cover" })}
                                        </UploadDrop>
                                    )}
                                </div>
                            </section>

                            {/* Content blocks */}
                            <section className="mt-6 space-y-1">
                                <InsertBar onInsert={(type) => insertBlock(0, type)} />
                                {blocks.map((block, index) => (
                                    <div key={block.id}>
                                        <BlockCard
                                            block={block}
                                            index={index}
                                            count={blocks.length}
                                            onChange={(patch) => updateBlock(block.id, patch)}
                                            onMove={(dir) => moveBlock(index, dir)}
                                            onRemove={() => removeBlock(block.id)}
                                            upload={upload}
                                            issues={issuesByBlock[block.id] || []}
                                            activeIssueId={activeIssueId}
                                            textRef={(el) => {
                                                if (el) textRefs.current[block.id] = el;
                                                else delete textRefs.current[block.id];
                                            }}
                                        />
                                        {index < blocks.length - 1 && <InsertBar onInsert={(type) => insertBlock(index + 1, type)} />}
                                    </div>
                                ))}
                                <div className="pt-3">
                                    <InsertBar always onInsert={(type) => insertBlock(blocks.length, type)} />
                                </div>
                            </section>
                        </>
                    )}
                </div>

                <aside className="xl:sticky xl:top-[84px] xl:max-h-[calc(100vh-100px)] xl:self-start xl:overflow-y-auto">
                    <ReviewPanel
                        review={review}
                        vocab={vocab}
                        history={history}
                        busy={busy}
                        error={reviewError}
                        onReview={() => runReview("grammar")}
                        onVocab={() => runReview("vocab")}
                        onJump={jumpTo}
                        activeIssueId={activeIssueId}
                        blocks={blocks}
                        tab={tab}
                        setTab={setTab}
                    />
                    {!originalSlug && (
                        <p className="mt-2 px-1 text-[11px] text-gray-400">
                            {tx({ th: "บันทึกโพสต์ก่อน ประวัติคะแนนถึงจะถูกเก็บ", en: "Save the post first to keep a score history." })}
                        </p>
                    )}
                </aside>
            </div>
        </main>
    );
}
