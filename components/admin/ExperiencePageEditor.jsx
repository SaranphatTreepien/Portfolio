"use client";

// Edit an Experience detail page on the page itself: everything is drawn with the same classes as the
// public page (components/ExperienceBlocks.jsx, ProjectIntro), and the text is typed in place. Blocks are
// added with "+", moved by dragging ⋮⋮, switched between types from the ⋮⋮ menu, and pictures are dropped
// straight into their box, or anywhere between blocks to add a new one. One language at a time (TH / EN).

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
    FiAlignLeft,
    FiArrowDown,
    FiArrowUp,
    FiCheck,
    FiChevronDown,
    FiColumns,
    FiCopy,
    FiImage,
    FiLayout,
    FiList,
    FiMessageSquare,
    FiMoreVertical,
    FiPlus,
    FiRefreshCw,
    FiSquare,
    FiTrash2,
    FiType,
    FiX,
} from "react-icons/fi";
import { PAGE, rowsOf, sectionId, sectionsOf } from "@/components/ExperienceBlocks";
import { BLOCK_LIMITS, EXPERIENCE_TEMPLATES, convertBlock, emptyBlock, newBlockId } from "@/lib/experienceBlocks";
import { imageValue } from "./ui";

// --- Editing language ----------------------------------------------------

const LANGS = { th: "ไทย", en: "EN" };
const otherLang = (lang) => (lang === "th" ? "en" : "th");
const EditLang = createContext("th");
export const EditLangProvider = EditLang.Provider;
export const useEditLang = () => useContext(EditLang);

export function LangToggle({ lang, onChange }) {
    return (
        <div role="tablist" aria-label="ภาษาที่กำลังแก้" className="flex rounded-[7px] bg-gray-100 p-0.5" title="ช่องที่เว้นว่างจะใช้ข้อความของอีกภาษาแทน">
            {Object.entries(LANGS).map(([key, label]) => (
                <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={lang === key}
                    onClick={() => onChange(key)}
                    className={`h-8 rounded-[5px] px-3.5 text-[13px] font-semibold transition-colors ${lang === key ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"}`}
                >
                    {label}
                </button>
            ))}
        </div>
    );
}

// Placeholder: the other language's text when there is one (that is what will show), else the guide
function hintFor(value, lang, guide) {
    const fallback = value?.[otherLang(lang)]?.trim();
    if (fallback) return fallback.replace(/\s+/g, " ");
    return guide?.[lang] || guide?.[otherLang(lang)] || "";
}

// --- Text typed in place -------------------------------------------------

const EDIT =
    "block w-full resize-none overflow-hidden rounded-[3px] border-0 bg-transparent p-0 outline-none transition-colors placeholder:text-gray-300 hover:bg-brand-50/60 focus:bg-brand-50/70 focus:ring-0";

// A textarea that looks like the text around it (font, size and colour come from the parent) and grows with it
export function Editable({ value, onChange, placeholder, single = false, autoFocus = false, onEnter, onBackspaceEmpty, className = "", ariaLabel }) {
    const ref = useRef(null);
    const fit = () => {
        const el = ref.current;
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${el.scrollHeight}px`;
    };
    useLayoutEffect(fit, [value, placeholder]);
    useEffect(() => {
        window.addEventListener("resize", fit);
        return () => window.removeEventListener("resize", fit);
    }, []);
    useEffect(() => {
        if (autoFocus) ref.current?.focus();
    }, [autoFocus]);
    return (
        <textarea
            ref={ref}
            rows={1}
            value={value || ""}
            aria-label={ariaLabel || placeholder}
            placeholder={placeholder}
            spellCheck={false}
            onChange={(e) => onChange(single ? e.target.value.replace(/\n+/g, " ") : e.target.value)}
            onKeyDown={(e) => {
                if (e.key === "Enter" && (single || onEnter) && !e.shiftKey) {
                    e.preventDefault();
                    onEnter?.();
                } else if (e.key === "Backspace" && !value && onBackspaceEmpty) {
                    e.preventDefault();
                    onBackspaceEmpty();
                }
            }}
            className={`${EDIT} ${className}`}
        />
    );
}

// One {th, en} value typed in the current language
export function LangEditable({ value, onChange, guide, ...props }) {
    const lang = useEditLang();
    return <Editable value={value?.[lang] || ""} onChange={(v) => onChange({ ...(value || {}), [lang]: v })} placeholder={hintFor(value, lang, guide)} {...props} />;
}

// --- Block types and menus -------------------------------------------------

export const BLOCK_MENU = [
    { type: "h2", label: "หัวข้อใหญ่", text: "ขึ้นส่วนใหม่ + เป็นเมนูบนแถบด้านบน", icon: FiType },
    { type: "h3", label: "หัวข้อเล็ก", text: "หัวข้อย่อยในส่วน", icon: FiType, small: true },
    { type: "p", label: "ย่อหน้า", text: "ข้อความธรรมดา", icon: FiAlignLeft },
    { type: "list", label: "รายการ", text: "ทีละข้อ แบบ สิ่งที่ผมทำ", icon: FiList },
    { type: "steps", label: "ขั้นตอน", text: "การ์ด 01 02 03 เรียงแถว", icon: FiColumns },
    { type: "image", label: "ภาพ / คลิป", text: "วางรูปหรือ WebP/GIF ในกรอบ", icon: FiImage },
    { type: "quote", label: "หมายเหตุ / คำพูด", text: "กรอบเน้นข้อความ", icon: FiMessageSquare },
];

function useOutsideClose(open, close) {
    const ref = useRef(null);
    useEffect(() => {
        if (!open) return;
        const onDown = (e) => ref.current && !ref.current.contains(e.target) && close();
        const onKey = (e) => e.key === "Escape" && close();
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [open, close]);
    return ref;
}

const menuItem = "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-gray-700 transition-colors hover:bg-gray-100";

function Popover({ onClose, children, className = "" }) {
    const ref = useOutsideClose(true, onClose);
    return (
        <div ref={ref} role="menu" className={`absolute z-40 mt-1 w-64 rounded-xl border border-gray-200 bg-white p-1.5 text-left font-normal normal-case tracking-normal shadow-xl ${className}`}>
            {children}
        </div>
    );
}

function TypeList({ current, onPick, title }) {
    return (
        <>
            {title && <p className="px-2.5 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-400">{title}</p>}
            {BLOCK_MENU.map(({ type, label, text, icon: Icon, small }) => (
                <button key={type} type="button" role="menuitem" onClick={() => onPick(type)} className={`${menuItem} ${current === type ? "bg-brand-50" : ""}`}>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-500">
                        <Icon className={small ? "h-3 w-3" : "h-4 w-4"} />
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block font-medium text-gray-900">{label}</span>
                        <span className="block text-[11.5px] leading-snug text-gray-500">{text}</span>
                    </span>
                    {current === type && <FiCheck className="h-4 w-4 text-brand-600" />}
                </button>
            ))}
        </>
    );
}

// --- Template picker (top bar) ---------------------------------------------

export function TemplateMenu({ onPick }) {
    const [open, setOpen] = useState(false);
    return (
        <div className="relative">
            <button type="button" onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open} className="inline-flex h-9 items-center gap-2 rounded-[5px] border border-gray-200 bg-white px-3 text-[13.5px] font-medium text-gray-700 transition-colors hover:border-gray-400">
                <FiLayout className="h-4 w-4" /> Template <FiChevronDown className="h-3.5 w-3.5" />
            </button>
            {open && (
                <Popover onClose={() => setOpen(false)} className="right-0 max-h-[75vh] !w-[min(36rem,calc(100vw-2rem))] overflow-y-auto sm:left-0 sm:right-auto">
                    <p className="px-2.5 pb-1 pt-1 text-[11.5px] leading-snug text-gray-500">เลือกหน้าตาของหน้ารายละเอียด ใส่หัวข้อกับคำแนะนำจางๆ ให้ แล้วพิมพ์ทับหรือวางรูปได้เลย</p>
                    <div className="grid sm:grid-cols-2">
                    {EXPERIENCE_TEMPLATES.map((template) => (
                        <button
                            key={template.id}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                                setOpen(false);
                                onPick(template);
                            }}
                            className={`${menuItem} flex-col !items-start !gap-0.5 py-2`}
                        >
                            <span className="font-semibold text-gray-900">{template.name.th}</span>
                            <span className="text-[12px] leading-snug text-gray-500">{template.about.th}</span>
                        </button>
                    ))}
                    </div>
                </Popover>
            )}
        </div>
    );
}

// Big template cards shown on an empty page
function TemplateCards({ onPick }) {
    return (
        <div className="rounded-2xl border-2 border-dashed border-gray-200 p-6 text-center">
            <p className="text-[15px] font-semibold text-gray-800">เลือกหน้าตาของหน้านี้</p>
            <p className="mt-1 text-[13px] text-gray-500">หรือกด + ด้านล่างเพื่อเริ่มจากหน้าว่าง</p>
            <div className="mt-5 grid gap-3 text-left sm:grid-cols-2 xl:grid-cols-3">
                {EXPERIENCE_TEMPLATES.map((template) => (
                    <button key={template.id} type="button" onClick={() => onPick(template)} className="rounded-xl border border-gray-200 bg-white p-4 transition-colors hover:border-brand-500 hover:bg-brand-50/40">
                        <span className="block text-[14px] font-semibold text-gray-900">{template.name.th}</span>
                        <span className="mt-1 block text-[12.5px] leading-snug text-gray-500">{template.about.th}</span>
                    </button>
                ))}
            </div>
        </div>
    );
}

// --- Pictures ----------------------------------------------------------------

const imagesIn = (dataTransfer) => [...(dataTransfer?.files || [])].filter((file) => file.type.startsWith("image/"));
const fileImage = (file) => ({ url: "", file, preview: URL.createObjectURL(file) });
const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes("Files");

// Ctrl+V goes to the picture box under the mouse (or last clicked)
let pasteSlot = null;

function ImageSlot({ block, onChange, onExtraFiles, autoFocus }) {
    const [over, setOver] = useState(false);
    const idRef = useRef(Symbol("slot"));
    const inputRef = useRef(null);
    const shown = block.image?.preview || block.image?.url;

    const take = (files) => {
        if (!files.length) return;
        onChange({ image: fileImage(files[0]) });
        if (files.length > 1) onExtraFiles(files.slice(1));
    };
    const takeRef = useRef(take);
    takeRef.current = take;

    useEffect(() => {
        const id = idRef.current;
        const onPaste = (e) => {
            if (pasteSlot !== id) return;
            const file = [...(e.clipboardData?.items || [])].find((item) => item.type.startsWith("image/"))?.getAsFile();
            if (!file) return;
            e.preventDefault();
            takeRef.current([file]);
        };
        window.addEventListener("paste", onPaste);
        return () => {
            window.removeEventListener("paste", onPaste);
            if (pasteSlot === id) pasteSlot = null;
        };
    }, []);
    useEffect(() => {
        if (autoFocus) pasteSlot = idRef.current;
    }, [autoFocus]);

    const claim = () => (pasteSlot = idRef.current);
    const dropProps = {
        onMouseEnter: claim,
        // The event is marked so the block around this box does not also treat it as "drop between blocks"
        onDragOver: (e) => {
            if (!hasFiles(e)) return;
            e.preventDefault();
            e.nativeEvent.inSlot = true;
            setOver(true);
        },
        onDragLeave: () => setOver(false),
        onDrop: (e) => {
            if (!hasFiles(e)) return;
            e.preventDefault();
            e.nativeEvent.inSlot = true;
            setOver(false);
            take(imagesIn(e.dataTransfer));
        },
    };
    const guide = block.guide || {};
    const picker = <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => take([...(e.target.files || [])])} />;

    return (
        <figure className="flex flex-col gap-3">
            {shown ? (
                <div {...dropProps} className={`${PAGE.frame} ${over ? "ring-4 ring-brand-400" : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={shown} alt="" className="block h-auto w-full" />
                    <div className="absolute right-3 top-3 flex gap-1.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                        {[
                            ["full", "เต็มความกว้าง", FiSquare],
                            ["half", "ครึ่ง (2 ภาพต่อแถว)", FiColumns],
                        ].map(([layout, label, Icon]) => (
                            <button
                                key={layout}
                                type="button"
                                title={label}
                                aria-label={label}
                                aria-pressed={block.layout === layout}
                                onClick={() => onChange({ layout })}
                                className={`flex h-9 w-9 items-center justify-center rounded-[5px] text-white transition-colors ${block.layout === layout ? "bg-brand-600" : "bg-black/60 hover:bg-black/80"}`}
                            >
                                <Icon className="h-4 w-4" />
                            </button>
                        ))}
                        <button type="button" title="เปลี่ยนรูป" aria-label="เปลี่ยนรูป" onClick={() => inputRef.current?.click()} className="flex h-9 w-9 items-center justify-center rounded-[5px] bg-black/60 text-white hover:bg-black/80">
                            <FiRefreshCw className="h-4 w-4" />
                        </button>
                        <button type="button" title="เอารูปออก" aria-label="เอารูปออก" onClick={() => onChange({ image: imageValue() })} className="flex h-9 w-9 items-center justify-center rounded-[5px] bg-black/60 text-white hover:bg-red-600">
                            <FiX className="h-4 w-4" />
                        </button>
                    </div>
                    {picker}
                </div>
            ) : (
                <div
                    {...dropProps}
                    role="button"
                    tabIndex={0}
                    onClick={() => inputRef.current?.click()}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), inputRef.current?.click())}
                    onFocus={claim}
                    className={`flex aspect-[16/10] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 text-center transition-colors ${over ? "border-brand-500 bg-brand-50" : "border-gray-300 bg-gray-50/70 hover:border-brand-400 hover:bg-brand-50/40"}`}
                >
                    <FiImage className="h-7 w-7 text-gray-400" />
                    <span className="text-[14px] font-semibold text-gray-600">ลากรูปมาวางตรงนี้</span>
                    <span className="text-[12.5px] text-gray-400">คลิกเพื่อเลือกไฟล์ หรือชี้แล้วกด Ctrl+V · รูป, WebP, GIF</span>
                    <span className="mt-1 flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                        {[
                            ["full", "เต็มความกว้าง"],
                            ["half", "ครึ่ง"],
                        ].map(([layout, label]) => (
                            <button
                                key={layout}
                                type="button"
                                aria-pressed={block.layout === layout}
                                onClick={() => onChange({ layout })}
                                className={`rounded-[5px] border px-2.5 py-1 text-[12px] font-medium transition-colors ${block.layout === layout ? "border-brand-500 bg-white text-brand-700" : "border-gray-200 bg-white/70 text-gray-500 hover:border-gray-400"}`}
                            >
                                {label}
                            </button>
                        ))}
                    </span>
                    {picker}
                </div>
            )}
            <figcaption className="flex flex-col gap-1">
                <div className={PAGE.picTitle}>
                    <LangEditable single value={block.title} onChange={(title) => onChange({ title })} guide={guide.title || { th: "หัวข้อภาพ (ไม่บังคับ)", en: "Picture title (optional)" }} />
                </div>
                <div className={PAGE.picCaption}>
                    <LangEditable value={block.caption} onChange={(caption) => onChange({ caption })} guide={guide.caption || { th: "คำบรรยาย (ไม่บังคับ)", en: "Caption (optional)" }} />
                </div>
            </figcaption>
        </figure>
    );
}

// --- Block bodies (same markup as the public page, with text typed in place) ---

function ListBody({ block, onChange, autoFocus }) {
    const lang = useEditLang();
    const [focusAt, setFocusAt] = useState(autoFocus ? 0 : null);
    const guides = block.guide?.items || [];
    const setItem = (i, v) => onChange({ items: block.items.map((it, j) => (j === i ? v : it)) });
    const insertAfter = (i) => {
        if (block.items.length >= BLOCK_LIMITS.items) return;
        const items = [...block.items];
        items.splice(i + 1, 0, { th: "", en: "" });
        onChange({ items });
        setFocusAt(i + 1);
    };
    const remove = (i) => {
        if (block.items.length <= 1) return;
        onChange({ items: block.items.filter((_, j) => j !== i) });
        setFocusAt(Math.max(0, i - 1));
    };
    return (
        <ul className={PAGE.list}>
            {block.items.map((item, i) => (
                <li key={`${i}-${block.items.length}`} className={`group/item ${PAGE.listItem}`}>
                    <span className="text-gray-400">–</span>
                    <div className="min-w-0 flex-1">
                        <LangEditable
                            single
                            autoFocus={focusAt === i}
                            value={item}
                            onChange={(v) => setItem(i, v)}
                            guide={guides[i] || guides[guides.length - 1] || { th: "พิมพ์ทีละข้อ กด Enter เพื่อขึ้นข้อใหม่", en: "One item, Enter for the next" }}
                            onEnter={() => insertAfter(i)}
                            onBackspaceEmpty={!item[lang] && block.items.length > 1 ? () => remove(i) : undefined}
                        />
                    </div>
                </li>
            ))}
            {block.items.length < BLOCK_LIMITS.items && (
                <li className="flex">
                    <button type="button" onClick={() => insertAfter(block.items.length - 1)} className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[13px] text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700">
                        <FiPlus className="h-3.5 w-3.5" /> เพิ่มข้อ
                    </button>
                </li>
            )}
        </ul>
    );
}

function StepsBody({ block, onChange, autoFocus }) {
    const guides = block.guide?.items || [];
    const setStep = (i, patch) => onChange({ items: block.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) });
    const canAdd = block.items.length < BLOCK_LIMITS.steps;
    return (
        <ol className={PAGE.steps(block.items.length + (canAdd ? 1 : 0))}>
            {block.items.map((step, i) => (
                <li key={`${i}-${block.items.length}`} className={`group/step relative ${PAGE.step}`}>
                    <span className={PAGE.stepNo}>{String(i + 1).padStart(2, "0")}</span>
                    <div className={PAGE.stepTitle}>
                        <LangEditable single autoFocus={autoFocus && i === 0} value={step.title} onChange={(title) => setStep(i, { title })} guide={guides[i]?.title || { th: "ชื่อขั้น", en: "Step name" }} />
                    </div>
                    <div className={PAGE.stepText}>
                        <LangEditable value={step.text} onChange={(text) => setStep(i, { text })} guide={guides[i]?.text || { th: "ขั้นนี้เกิดอะไรขึ้น", en: "What happens in this step" }} />
                    </div>
                    {block.items.length > 1 && (
                        <button
                            type="button"
                            onClick={() => onChange({ items: block.items.filter((_, j) => j !== i) })}
                            aria-label="ลบขั้นนี้"
                            className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-md text-gray-300 opacity-0 transition hover:bg-gray-100 hover:text-red-600 group-hover/step:opacity-100"
                        >
                            <FiX className="h-3.5 w-3.5" />
                        </button>
                    )}
                </li>
            ))}
            {canAdd && (
                <li>
                    <button
                        type="button"
                        onClick={() => onChange({ items: [...block.items, { title: { th: "", en: "" }, text: { th: "", en: "" } }] })}
                        className="flex h-full min-h-[110px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-gray-200 text-[13px] text-gray-400 transition-colors hover:border-gray-400 hover:text-gray-700"
                    >
                        <FiPlus className="h-4 w-4" /> เพิ่มขั้น
                    </button>
                </li>
            )}
        </ol>
    );
}

function BlockBody({ block, onChange, autoFocus, onEnterAfter, onExtraFiles }) {
    const guide = block.guide || {};
    switch (block.type) {
        case "h2":
            return (
                <div className={PAGE.h2Wrap}>
                    <div className={PAGE.h2}>
                        <LangEditable single autoFocus={autoFocus} value={block.text} onChange={(text) => onChange({ text })} guide={guide.text || { th: "หัวข้อใหญ่", en: "Section heading" }} onEnter={onEnterAfter} />
                    </div>
                    <div className={PAGE.h2Sub}>
                        <LangEditable single value={block.sub} onChange={(sub) => onChange({ sub })} guide={guide.sub || { th: "บรรทัดใต้หัวข้อ (ไม่บังคับ)", en: "Line under the heading (optional)" }} onEnter={onEnterAfter} />
                    </div>
                </div>
            );
        case "h3":
            return (
                <div className={PAGE.h3}>
                    <LangEditable single autoFocus={autoFocus} value={block.text} onChange={(text) => onChange({ text })} guide={guide.text || { th: "หัวข้อเล็ก", en: "Small heading" }} onEnter={onEnterAfter} />
                </div>
            );
        case "p":
        case "quote":
            return (
                <div className={block.type === "p" ? PAGE.p : PAGE.quote}>
                    <LangEditable
                        autoFocus={autoFocus}
                        value={block.text}
                        onChange={(text) => onChange({ text })}
                        guide={guide.text || (block.type === "p" ? { th: "พิมพ์ข้อความ…", en: "Write something…" } : { th: "หมายเหตุหรือคำพูด", en: "A note or a quote" })}
                    />
                </div>
            );
        case "list":
            return <ListBody block={block} onChange={onChange} autoFocus={autoFocus} />;
        case "steps":
            return <StepsBody block={block} onChange={onChange} autoFocus={autoFocus} />;
        case "image":
            return <ImageSlot block={block} onChange={onChange} onExtraFiles={onExtraFiles} autoFocus={autoFocus} />;
        default:
            return null;
    }
}

// --- One block with its hover controls ---------------------------------------

const gutterBtn = "flex h-7 w-6 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-200/70 hover:text-gray-700";

function BlockShell({ block, index, count, drop, actions, children }) {
    const [menu, setMenu] = useState(null); // "add" | "block"
    const shellRef = useRef(null);
    return (
        <div ref={shellRef} className="group/blk relative" {...drop.zone(index)}>
            {drop.lineAt === index && <div className="pointer-events-none absolute inset-x-0 -top-4 z-30 h-1 -translate-y-1/2 rounded-full bg-brand-500" />}
            {drop.lineAt === index + 1 && index === count - 1 && <div className="pointer-events-none absolute inset-x-0 -bottom-4 z-30 h-1 translate-y-1/2 rounded-full bg-brand-500" />}
            <div
                className={`absolute -top-8 right-0 z-30 flex items-center rounded-lg bg-white/90 shadow-sm ring-1 ring-gray-200 transition-opacity sm:-left-[60px] sm:right-auto sm:top-0 sm:bg-transparent sm:shadow-none sm:ring-0 ${menu ? "opacity-100" : "opacity-0 group-hover/blk:opacity-100 group-focus-within/blk:opacity-100"}`}
            >
                <div className="relative">
                    <button type="button" onClick={() => setMenu(menu === "add" ? null : "add")} title="เพิ่มบล็อกด้านล่าง" aria-label="เพิ่มบล็อกด้านล่าง" className={gutterBtn}>
                        <FiPlus className="h-4 w-4" />
                    </button>
                    {menu === "add" && (
                        <Popover onClose={() => setMenu(null)} className="right-0 sm:left-0 sm:right-auto">
                            <TypeList
                                title="เพิ่มด้านล่าง"
                                onPick={(type) => {
                                    setMenu(null);
                                    actions.insert(index + 1, type);
                                }}
                            />
                        </Popover>
                    )}
                </div>
                <div className="relative">
                    {/* A span, not a button: Firefox does not start a drag from a button */}
                    <span
                        role="button"
                        tabIndex={0}
                        draggable
                        onDragStart={(e) => drop.start(e, index, shellRef.current)}
                        onDragEnd={drop.end}
                        onClick={() => setMenu(menu === "block" ? null : "block")}
                        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setMenu(menu === "block" ? null : "block"))}
                        title="ลากเพื่อย้าย · คลิกเพื่อเปลี่ยนชนิดหรือลบ"
                        aria-label="เมนูบล็อก"
                        aria-haspopup="menu"
                        className={`${gutterBtn} cursor-grab active:cursor-grabbing`}
                    >
                        <FiMoreVertical className="h-4 w-4" />
                        <FiMoreVertical className="-ml-2.5 h-4 w-4" />
                    </span>
                    {menu === "block" && (
                        <Popover onClose={() => setMenu(null)} className="right-0 sm:left-0 sm:right-auto">
                            <TypeList
                                title="เปลี่ยนเป็น"
                                current={block.type}
                                onPick={(type) => {
                                    setMenu(null);
                                    actions.convert(type);
                                }}
                            />
                            <div className="my-1.5 h-px bg-gray-100" />
                            {[
                                [FiArrowUp, "ย้ายขึ้น", () => actions.move(-1), index === 0],
                                [FiArrowDown, "ย้ายลง", () => actions.move(1), index === count - 1],
                                [FiCopy, "ทำซ้ำ", actions.duplicate, false],
                            ].map(([Icon, label, run, disabled]) => (
                                <button
                                    key={label}
                                    type="button"
                                    role="menuitem"
                                    disabled={disabled}
                                    onClick={() => {
                                        setMenu(null);
                                        run();
                                    }}
                                    className={`${menuItem} disabled:opacity-40`}
                                >
                                    <Icon className="h-4 w-4 text-gray-400" /> {label}
                                </button>
                            ))}
                            <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                    setMenu(null);
                                    actions.remove();
                                }}
                                className={`${menuItem} text-red-600 hover:bg-red-50`}
                            >
                                <FiTrash2 className="h-4 w-4" /> ลบบล็อก
                            </button>
                        </Popover>
                    )}
                </div>
            </div>
            {children}
        </div>
    );
}

// --- The page --------------------------------------------------------------------

// Editor state of a picture keeps the picked file until saving: { image: {url, file, preview} }
export const toEditorBlock = (block) => (block.type === "image" ? { ...block, image: block.image || imageValue(block.src) } : block);
const newEditorBlock = (type) => toEditorBlock(emptyBlock(type));
const imageBlock = (file, layout) => ({ ...newEditorBlock("image"), layout, image: fileImage(file) });

export default function ExperiencePageEditor({ blocks, onChange, onPickTemplate }) {
    const [drag, setDrag] = useState(null); // { kind: "block" | "files", from?, to }
    const [focusId, setFocusId] = useState(null);
    const full = blocks.length >= BLOCK_LIMITS.blocks;

    const insertBlocks = (index, items) => {
        const room = BLOCK_LIMITS.blocks - blocks.length;
        if (room <= 0) return;
        const next = [...blocks];
        next.splice(index, 0, ...items.slice(0, room));
        onChange(next);
        setFocusId(items[0].id);
    };
    const insert = (index, type) => insertBlocks(index, [newEditorBlock(type)]);
    const insertFiles = (index, files, layout) => insertBlocks(index, files.map((file) => imageBlock(file, layout || (files.length > 1 ? "half" : "full"))));
    const setBlock = (id, patch) => onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
    const move = (from, to) => {
        if (to > from) to -= 1;
        if (to === from || to < 0 || to >= blocks.length) return;
        const next = [...blocks];
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item);
        onChange(next);
    };

    const drop = {
        lineAt: drag && !(drag.kind === "block" && (drag.to === drag.from || drag.to === drag.from + 1)) ? drag.to : null,
        start: (e, index, el) => {
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", String(index));
            if (el) e.dataTransfer.setDragImage(el, 20, 20);
            setDrag({ kind: "block", from: index, to: index });
        },
        end: () => setDrag(null),
        // Upper half of a block = before it, lower half = after it. Picture files from the computer work the same.
        zone: (index) => ({
            onDragOver: (e) => {
                if (e.nativeEvent.inSlot) return drag?.kind === "files" && setDrag(null);
                const files = hasFiles(e);
                if (!files && drag?.kind !== "block") return;
                e.preventDefault();
                const rect = e.currentTarget.getBoundingClientRect();
                const to = e.clientY < rect.top + rect.height / 2 ? index : index + 1;
                if (!drag || drag.to !== to || (files && drag.kind !== "files")) setDrag(files ? { kind: "files", to } : { ...drag, to });
            },
            onDrop: (e) => {
                if (!drag || e.nativeEvent.inSlot) return;
                e.preventDefault();
                if (drag.kind === "block") move(drag.from, drag.to);
                else insertFiles(drag.to, imagesIn(e.dataTransfer));
                setDrag(null);
            },
        }),
    };

    const actionsFor = (block, index) => ({
        insert,
        convert: (type) => onChange(blocks.map((b) => (b.id === block.id ? toEditorBlock(convertBlock(b, type)) : b))),
        move: (d) => move(index, d > 0 ? index + 2 : index - 1),
        duplicate: () => insertBlocks(index + 1, [{ ...structuredClone({ ...block, image: undefined }), image: block.image, id: newBlockId() }]),
        remove: () => onChange(blocks.filter((b) => b.id !== block.id)),
    });

    const indexOf = new Map(blocks.map((block, i) => [block.id, i]));
    const shell = (block) => {
        const index = indexOf.get(block.id);
        return (
            <BlockShell key={block.id} block={block} index={index} count={blocks.length} drop={drop} actions={actionsFor(block, index)}>
                <BlockBody
                    block={block}
                    autoFocus={focusId === block.id}
                    onChange={(patch) => setBlock(block.id, patch)}
                    onEnterAfter={() => insert(index + 1, "p")}
                    onExtraFiles={(files) => insertFiles(index + 1, files, block.layout)}
                />
            </BlockShell>
        );
    };

    return (
        <div
            onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && drag?.kind === "files" && setDrag(null)}
            onDrop={() => setDrag(null)}
        >
            {blocks.length === 0 && (
                <section className={PAGE.section(true)}>
                    <TemplateCards onPick={onPickTemplate} />
                </section>
            )}

            {sectionsOf(blocks).map(({ heading, blocks: items }, i) => (
                <section key={heading?.id || "intro"} id={heading ? sectionId(heading) : undefined} className={PAGE.section(i === 0)}>
                    {heading && shell(heading)}
                    {items.length > 0 && (
                        <div className={PAGE.body}>
                            {rowsOf(items).map((row) =>
                                row.half ? (
                                    <div key={row.items[0].id} className={PAGE.halfRow}>
                                        {row.items.map(shell)}
                                    </div>
                                ) : (
                                    shell(row.block)
                                )
                            )}
                        </div>
                    )}
                </section>
            ))}

            {/* End of the page: add a block, or drop pictures here */}
            <section className="container mx-auto pt-10">
                <div
                    onDragOver={(e) => {
                        if (!hasFiles(e) && drag?.kind !== "block") return;
                        e.preventDefault();
                        if (!drag || drag.to !== blocks.length) setDrag(hasFiles(e) ? { kind: "files", to: blocks.length } : { ...drag, to: blocks.length });
                    }}
                    onDrop={(e) => {
                        e.preventDefault();
                        if (drag?.kind === "block") move(drag.from, blocks.length);
                        else insertFiles(blocks.length, imagesIn(e.dataTransfer));
                        setDrag(null);
                    }}
                    className={`flex flex-wrap items-center gap-2 rounded-xl border-2 border-dashed px-4 py-3 transition-colors ${drag && drag.to === blocks.length ? "border-brand-500 bg-brand-50" : "border-gray-200"}`}
                >
                    <AddBlock disabled={full} onPick={(type) => insert(blocks.length, type)} />
                    <span className="text-[12.5px] text-gray-400">หรือลากรูปจากเครื่องมาวางตรงไหนก็ได้บนหน้า · ชี้ที่บล็อกแล้วใช้ + กับ ⋮⋮ ทางซ้ายเพื่อเพิ่ม ย้าย เปลี่ยนชนิด หรือลบ</span>
                </div>
            </section>
        </div>
    );
}

function AddBlock({ onPick, disabled }) {
    const [open, setOpen] = useState(false);
    return (
        <div className="relative">
            <button type="button" disabled={disabled} onClick={() => setOpen((v) => !v)} className="inline-flex h-9 items-center gap-1.5 rounded-[5px] border border-gray-200 bg-white px-3 text-[13.5px] font-medium text-gray-700 transition-colors hover:border-gray-400 disabled:opacity-40">
                <FiPlus className="h-4 w-4" /> เพิ่มบล็อก
            </button>
            {open && (
                <Popover onClose={() => setOpen(false)} className="bottom-full left-0 mb-1">
                    <TypeList
                        onPick={(type) => {
                            setOpen(false);
                            onPick(type);
                        }}
                    />
                </Popover>
            )}
        </div>
    );
}
