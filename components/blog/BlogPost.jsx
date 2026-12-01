"use client";

import Link from "next/link";
import { FiArrowLeft, FiArrowRight, FiEdit2, FiExternalLink, FiMapPin } from "react-icons/fi";
import { useLang } from "../LanguageProvider";
import { AdminToggle } from "./AdminLogin";
import { BTN_PRIMARY, CategoryTag, Stamp } from "./ui";
import PostBody from "./PostBody";
import FontSizeSlider, { useFontSize } from "./FontSizeSlider";
import { formatDate, optimizedImage, readMinutes } from "@/lib/blog";
import { liveProjects } from "@/data/liveProjects";
import { projectHref } from "@/lib/projectMeta";

export default function BlogPost({ post, admin, newer, older }) {
    const { lang, tx } = useLang();
    const project = post.relatedProject ? liveProjects.find((p) => p.slug === post.relatedProject) : null;
    const lastReview = post.reviews?.[post.reviews.length - 1];
    const [fontSize, setFontSize] = useFontSize();

    return (
        <main className="container mx-auto max-w-[760px] pb-28 pt-10 lg:pt-14">
            <div className="flex items-center justify-between gap-3">
                <Link href="/blog" className="group inline-flex items-center gap-2 text-[14px] font-medium text-gray-500 transition-colors hover:text-primary">
                    <FiArrowLeft className="transition-transform duration-200 group-hover:-translate-x-0.5" /> Blog
                </Link>
                <div className="flex items-center gap-2">
                    {admin && (
                        <Link
                            href={`/blog/${post.slug}/edit`}
                            className={BTN_PRIMARY}
                        >
                            <FiEdit2 /> {tx({ th: "แก้ไข", en: "Edit" })}
                        </Link>
                    )}
                    <AdminToggle admin={admin} />
                </div>
            </div>

            {admin && (post.status !== "published" || lastReview) && (
                <div className="mt-6 flex flex-wrap gap-2 text-[12px]">
                    {post.status !== "published" && <Stamp tone="amber">Draft · {tx({ th: "คนอื่นยังมองไม่เห็น", en: "only you can see this" })}</Stamp>}
                    {lastReview && <Stamp>Grammar {lastReview.score}% ({lastReview.correct}/{lastReview.total})</Stamp>}
                </div>
            )}

            <header className="mt-8">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <CategoryTag category={post.category} />
                    {post.eventName && <span className="text-[14px] font-medium text-brand-600">{post.eventName}</span>}
                </div>
                <h1 className="mt-3 text-[34px] font-semibold leading-[1.12] tracking-[-0.03em] text-primary sm:text-[44px]">{post.title}</h1>
                <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[13px] text-gray-500">
                    <span>{formatDate(post.date, lang)}</span>
                    {post.location && (
                        <span className="inline-flex items-center gap-1">
                            <FiMapPin className="h-3.5 w-3.5" /> {post.location}
                        </span>
                    )}
                    <span>{readMinutes(post)} min read</span>
                </p>
            </header>

            {post.cover && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={optimizedImage(post.cover, 1800)} alt="" className="mt-8 aspect-[16/9] w-full rounded-2xl bg-gray-100 object-cover" />
            )}

            <article className="mt-10">
                <PostBody blocks={post.blocks} fontSize={fontSize} />
            </article>

            {(post.tags?.length > 0 || project || post.relatedCredential) && (
                <footer className="mt-14 space-y-4 border-t border-gray-200 pt-6">
                    {post.tags?.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {post.tags.map((tag) => (
                                <span key={tag} className="border-b border-gray-300 pb-px text-[13px] text-gray-600">
                                    #{tag}
                                </span>
                            ))}
                        </div>
                    )}
                    {(project || post.relatedCredential) && (
                        <div className="flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
                            {project && (
                                <Link href={projectHref(project)} className="inline-flex items-center gap-1.5 font-medium text-brand-600 hover:underline">
                                    {tx({ th: "โปรเจกต์ที่เกี่ยวข้อง", en: "Related project" })}: {project.name} <FiArrowRight />
                                </Link>
                            )}
                            {post.relatedCredential && (
                                <a href={post.relatedCredential} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-brand-600 hover:underline">
                                    {tx({ th: "ใบรับรอง", en: "Certificate" })} <FiExternalLink />
                                </a>
                            )}
                        </div>
                    )}
                </footer>
            )}

            {(newer || older) && (
                <nav className="mt-12 grid gap-3 sm:grid-cols-2">
                    {older ? (
                        <Link href={`/blog/${older.slug}`} className="rounded-xl border border-gray-200 p-4 transition-colors hover:border-gray-300">
                            <span className="text-[12px] text-gray-400">← {tx({ th: "ก่อนหน้า", en: "Older" })}</span>
                            <span className="mt-1 block font-medium text-primary">{older.title}</span>
                        </Link>
                    ) : (
                        <span />
                    )}
                    {newer && (
                        <Link href={`/blog/${newer.slug}`} className="rounded-xl border border-gray-200 p-4 text-right transition-colors hover:border-gray-300">
                            <span className="text-[12px] text-gray-400">{tx({ th: "ถัดไป", en: "Newer" })} →</span>
                            <span className="mt-1 block font-medium text-primary">{newer.title}</span>
                        </Link>
                    )}
                </nav>
            )}

            <FontSizeSlider size={fontSize} onChange={setFontSize} />
        </main>
    );
}
