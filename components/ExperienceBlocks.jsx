"use client";

import { FiHash, FiMaximize2 } from "react-icons/fi";
import { SectionHeading } from "@/components/ProjectDetail";
import { useLang } from "@/components/LanguageProvider";
import { hasText, isBlockEmpty, pick } from "@/lib/experienceBlocks";

// The detail page of an Experience made with the page editor (page.blocks), drawn with the same pieces
// as the hand-built /projects/* pages. Each big heading opens a section and becomes an item in the top bar.
// The editor (components/admin/ExperiencePageEditor.jsx) uses the same classes and grouping, so what the
// admin sees while editing is what the page shows.

export const sectionId = (block) => `s-${block.id}`;

// Top-bar items: one per big heading that has text
export function blockNav(blocks = []) {
    return blocks.filter((block) => block.type === "h2" && hasText(block.text)).map((block) => ({ href: `#${sectionId(block)}`, label: block.text, icon: FiHash }));
}

const stepCols = ["", "md:grid-cols-1", "md:grid-cols-2", "md:grid-cols-3", "md:grid-cols-4", "md:grid-cols-5"];

export const PAGE = {
    section: (first) => `container mx-auto scroll-mt-20 ${first ? "pt-14" : "pt-20"}`,
    body: "flex flex-col gap-8",
    halfRow: "grid gap-10 md:grid-cols-2",
    h2Wrap: "mb-8 flex flex-col gap-1.5 border-b border-gray-200 pb-4",
    h2: "text-2xl font-semibold tracking-tight text-primary sm:text-[28px]",
    h2Sub: "max-w-2xl text-[15px] leading-6 text-gray-500",
    h3: "text-lg font-semibold text-primary",
    p: "max-w-3xl whitespace-pre-line text-[15px] leading-7 text-gray-600",
    quote: "max-w-3xl whitespace-pre-line border-l-2 border-brand-500 bg-gray-50 px-4 py-3 text-[14.5px] leading-7 text-gray-600",
    list: "grid gap-x-10 gap-y-3 md:grid-cols-2",
    listItem: "flex gap-3 border-b border-gray-100 pb-3 text-[15px] leading-7 text-gray-600",
    steps: (count) => `grid gap-3 sm:grid-cols-2 ${stepCols[Math.min(Math.max(count, 1), 5)]}`,
    step: "flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-4",
    stepNo: "font-mono text-xs text-gray-400",
    stepTitle: "text-sm font-bold text-primary",
    stepText: "text-sm leading-6 text-gray-500",
    frame: "group relative block overflow-hidden rounded-xl border border-gray-200 bg-[#0b0a12] shadow-[0_18px_50px_-24px_rgba(16,21,31,0.35)]",
    picTitle: "text-base font-semibold text-primary",
    picCaption: "text-sm leading-6 text-gray-500",
};

// What comes before the first big heading, then one section per big heading
export function sectionsOf(blocks) {
    const sections = [];
    for (const block of blocks) {
        if (block.type === "h2") sections.push({ heading: block, blocks: [] });
        else if (sections.length) sections[sections.length - 1].blocks.push(block);
        else sections.push({ heading: null, blocks: [block] });
    }
    return sections;
}

// Rows inside a section: two half-width pictures in a row share one line
export function rowsOf(blocks) {
    const out = [];
    for (const block of blocks) {
        const last = out[out.length - 1];
        const half = block.type === "image" && block.layout === "half";
        if (half && last?.half && last.items.length < 2) last.items.push(block);
        else out.push(half ? { half: true, items: [block] } : { block });
    }
    return out;
}

function Picture({ block, lang }) {
    const title = pick(block.title, lang);
    const caption = pick(block.caption, lang);
    return (
        <figure className="flex flex-col gap-3">
            <a href={block.src} target="_blank" rel="noopener noreferrer" className={PAGE.frame}>
                {/* Plain <img> so an animated WebP/GIF keeps playing */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={block.src} alt={title} loading="lazy" width={1280} height={800} className="block h-auto w-full" />
                <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-[5px] bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    <FiMaximize2 className="h-4 w-4" />
                </span>
            </a>
            {(title || caption) && (
                <figcaption className="flex flex-col gap-1">
                    {title && <span className={PAGE.picTitle}>{title}</span>}
                    {caption && <span className={PAGE.picCaption}>{caption}</span>}
                </figcaption>
            )}
        </figure>
    );
}

function Block({ block, lang }) {
    switch (block.type) {
        case "h3":
            return <h3 className={PAGE.h3}>{pick(block.text, lang)}</h3>;
        case "p":
            return <p className={PAGE.p}>{pick(block.text, lang)}</p>;
        case "quote":
            return <blockquote className={PAGE.quote}>{pick(block.text, lang)}</blockquote>;
        case "list":
            return (
                <ul className={PAGE.list}>
                    {block.items.filter(hasText).map((item, i) => (
                        <li key={i} className={PAGE.listItem}>
                            <span className="text-gray-400">–</span>
                            <span>{pick(item, lang)}</span>
                        </li>
                    ))}
                </ul>
            );
        case "steps": {
            const items = block.items.filter((step) => hasText(step.title) || hasText(step.text));
            return (
                <ol className={PAGE.steps(items.length)}>
                    {items.map((step, i) => (
                        <li key={i} className={PAGE.step}>
                            <span className={PAGE.stepNo}>{String(i + 1).padStart(2, "0")}</span>
                            <b className={PAGE.stepTitle}>{pick(step.title, lang)}</b>
                            <span className={PAGE.stepText}>{pick(step.text, lang)}</span>
                        </li>
                    ))}
                </ol>
            );
        }
        case "image":
            return <Picture block={block} lang={lang} />;
        default:
            return null;
    }
}

export default function ExperienceBlocks({ blocks = [] }) {
    const { lang } = useLang();
    const shown = blocks.filter((block) => !isBlockEmpty(block));

    return sectionsOf(shown).map(({ heading, blocks: items }, i) => (
        <section key={heading?.id || "intro"} id={heading ? sectionId(heading) : undefined} className={PAGE.section(i === 0)}>
            {heading && <SectionHeading title={pick(heading.text, lang)} text={hasText(heading.sub) ? pick(heading.sub, lang) : undefined} />}
            <div className={PAGE.body}>
                {rowsOf(items).map((row) =>
                    row.half ? (
                        <div key={row.items[0].id} className={PAGE.halfRow}>
                            {row.items.map((block) => (
                                <Picture key={block.id} block={block} lang={lang} />
                            ))}
                        </div>
                    ) : (
                        <Block key={row.block.id} block={row.block} lang={lang} />
                    )
                )}
            </div>
        </section>
    ));
}
