"use client";

import { FiFilm, FiShare2, FiUser, FiMaximize2, FiArrowLeft, FiArrowUpRight, FiGithub } from "react-icons/fi";
import Link from "next/link";
import { ProjectTopBar, ProjectIntro, SectionHeading } from "@/components/ProjectDetail";
import { useLang } from "@/components/LanguageProvider";
import { liveProjects } from "@/data/liveProjects";
import { sideProjectPages } from "@/data/sideProjects";
import ExperienceBlocks, { blockNav } from "@/components/ExperienceBlocks";

// Detail page for a personal tool: recorded demo clips, what runs each part, and what I built.
// Same layout as the other /projects/* pages; content comes from data/sideProjects.js,
// or (for an Experience added from the site) from the `project` and `page` props. Empty sections are left out.
// An Experience made with the block editor has page.blocks, drawn by ExperienceBlocks in place of the fixed sections.

const filled = (v) => !!(v && (typeof v === "string" ? v : v.th || v.en));

const sectionNav = [
    { href: "#demo", label: { th: "เดโม", en: "Demo" }, icon: FiFilm },
    { href: "#how", label: { th: "ทำงานยังไง", en: "How it works" }, icon: FiShare2 },
    { href: "#built", label: { th: "สิ่งที่ผมทำ", en: "What I built" }, icon: FiUser },
];

function Clip({ clip }) {
    const { tx } = useLang();
    return (
        <figure className="flex flex-col gap-3">
            <a
                href={clip.src}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block overflow-hidden rounded-xl border border-gray-200 bg-[#0b0a12] shadow-[0_18px_50px_-24px_rgba(16,21,31,0.35)]"
            >
                {/* Plain <img> so the animated WebP keeps playing */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={clip.src} alt={tx(clip.title)} loading="lazy" width={1280} height={800} className="block h-auto w-full" />
                <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-[5px] bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    <FiMaximize2 className="h-4 w-4" />
                </span>
            </a>
            <figcaption className="flex flex-col gap-1">
                <span className="text-base font-semibold text-primary">{tx(clip.title)}</span>
                <span className="text-sm leading-6 text-gray-500">{tx(clip.caption)}</span>
            </figcaption>
        </figure>
    );
}

export default function SideProjectPage({ slug, project: givenProject, page: givenPage }) {
    const { tx } = useLang();
    const project = givenProject ?? liveProjects.find((item) => item.slug === slug);
    const page = givenPage ?? sideProjectPages[slug];
    const fromSite = !!givenPage;
    const blocks = fromSite && page.blocks?.length ? page.blocks : null;

    const clips = blocks ? [] : [...(page.clips ?? []), ...(page.stills ?? [])];
    const flow = blocks ? [] : (page.flow ?? []);
    const built = blocks ? [] : (page.built ?? []);
    const nav = blocks ? blockNav(blocks) : sectionNav.filter(({ href }) => (href === "#demo" ? clips.length : href === "#how" ? flow.length : built.length) > 0);
    const links = [
        project.repoUrl && { href: project.repoUrl, label: "GitHub", icon: FiGithub },
        project.demoUrl && { href: project.demoUrl, label: tx({ th: "เปิดเดโม", en: "Open demo" }), icon: FiArrowUpRight },
        project.url && { href: project.url, label: tx({ th: "เปิดเว็บจริง", en: "Visit site" }), icon: FiArrowUpRight },
    ].filter(Boolean);

    return (
        <main className="min-h-screen pb-24">
            <ProjectTopBar nav={nav} />
            <ProjectIntro project={project} note={!blocks && filled(page.note) ? page.note : null} />

            {links.length > 0 && (
                <div className="container mx-auto mt-6 flex flex-wrap gap-2">
                    {links.map(({ href, label, icon: Icon }) => (
                        <a
                            key={href}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-[5px] border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:border-primary hover:text-primary"
                        >
                            <Icon /> {label}
                        </a>
                    ))}
                </div>
            )}

            {project.features?.length > 0 && fromSite && (
                <section className="container mx-auto pt-12">
                    <ul className="grid max-w-3xl gap-x-10 gap-y-3 md:grid-cols-2">
                        {project.features.map((feature, i) => (
                            <li key={i} className="flex gap-3 text-[15px] leading-7 text-gray-600">
                                <span className="text-brand-500">✓</span>
                                <span>{tx(feature.text)}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {blocks && <ExperienceBlocks blocks={blocks} />}

            {clips.length > 0 && (
            <section id="demo" className="container mx-auto scroll-mt-20 pt-16">
                <SectionHeading
                    title={filled(page.clipsTitle) ? page.clipsTitle : fromSite ? { th: "ภาพและคลิปจากงานจริง", en: "From the real work" } : { th: "เดโมจากแอปจริง", en: "Recorded from the real app" }}
                    text={fromSite ? { th: "กดที่ภาพเพื่อเปิดขนาดเต็ม", en: "Click an image to open it full size" } : { th: "กดที่คลิปเพื่อเปิดขนาดเต็ม", en: "Click a clip to open it full size" }}
                />
                <div className="grid gap-10 md:grid-cols-2">
                    {clips.map((clip) => (
                        <Clip key={clip.src} clip={clip} />
                    ))}
                </div>
            </section>
            )}

            {flow.length > 0 && (
            <section id="how" className="container mx-auto scroll-mt-20 pt-20">
                <SectionHeading
                    title={filled(page.flowTitle) ? page.flowTitle : { th: "ทำงานยังไง", en: "How it works" }}
                    text={filled(page.flowText) ? page.flowText : undefined}
                />
                <ol className="grid gap-3 md:grid-cols-5">
                    {flow.map((step, i) => (
                        <li key={i} className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-4">
                            <span className="font-mono text-xs text-gray-400">{String(i + 1).padStart(2, "0")}</span>
                            <b className="text-sm text-primary">{tx(step.who)}</b>
                            <span className="text-sm leading-6 text-gray-500">{tx(step.text)}</span>
                        </li>
                    ))}
                </ol>
            </section>
            )}

            <section id="built" className="container mx-auto scroll-mt-20 pt-20">
                {built.length > 0 && (
                    <>
                        <SectionHeading
                            title={filled(page.builtTitle) ? page.builtTitle : { th: "สิ่งที่ผมทำ", en: "What I built" }}
                            text={filled(page.builtText) ? page.builtText : fromSite ? undefined : { th: "ทำคนเดียวทั้งหมด", en: "All of it, on my own" }}
                        />
                        <ul className="grid gap-x-10 gap-y-3 md:grid-cols-2">
                            {built.map((item, i) => (
                                <li key={i} className="flex gap-3 border-b border-gray-100 pb-3 text-[15px] leading-7 text-gray-600">
                                    <span className="text-gray-400">–</span>
                                    <span>{tx(item)}</span>
                                </li>
                            ))}
                        </ul>
                    </>
                )}

                <div className="mt-16 flex justify-center">
                    <Link
                        href="/experience"
                        className="inline-flex items-center gap-2 rounded-[5px] border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:border-primary hover:text-primary"
                    >
                        <FiArrowLeft /> {tx({ th: "กลับไปหน้าประสบการณ์", en: "Back to experience" })}
                    </Link>
                </div>
            </section>
        </main>
    );
}
