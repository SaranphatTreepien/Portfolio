"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FiArrowLeft, FiList, FiPlus, FiShare2 } from "react-icons/fi";
import { useLang } from "../LanguageProvider";
import { AdminToggle } from "./AdminLogin";
import { BTN_PRIMARY, CategoryTag, Stamp } from "./ui";
import BlogGraph from "./BlogGraph";
import BlogTimeline from "./BlogTimeline";
import { BLOG_CATEGORIES, CATEGORY_KEYS, coverOf, excerptOf, formatDate, optimizedImage, readMinutes } from "@/lib/blog";

export { BTN, BTN_PRIMARY, BTN_SECONDARY, CategoryTag, Stamp } from "./ui";

// One row of the journal: date column, text, thumbnail
function PostRow({ post, admin }) {
    const { lang } = useLang();
    const cover = coverOf(post);
    const lastScore = post.reviews?.[post.reviews.length - 1]?.score;
    return (
        <article className="group relative grid gap-4 py-8 sm:grid-cols-[132px_minmax(0,1fr)_200px] sm:gap-8">
            <div className="flex flex-row items-baseline gap-3 sm:flex-col sm:gap-2">
                <time className="font-mono text-[13px] text-gray-500">{formatDate(post.date, lang)}</time>
                <CategoryTag category={post.category} />
            </div>

            <div className="min-w-0">
                {post.eventName && <p className="text-[13px] font-medium text-gray-500">{post.eventName}</p>}
                <h2 className="mt-1 text-[22px] font-semibold leading-snug tracking-[-0.015em] text-primary">
                    <Link href={`/blog/${post.slug}`} className="decoration-gray-300 decoration-1 underline-offset-[5px] after:absolute after:inset-0 after:content-[''] group-hover:underline">
                        {post.title}
                    </Link>
                </h2>
                <p className="mt-2 line-clamp-2 text-[15px] leading-7 text-gray-600">{excerptOf(post, 220)}</p>
                <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-gray-400">
                    {post.location && <span>{post.location}</span>}
                    {post.location && <span aria-hidden="true">·</span>}
                    <span>{readMinutes(post)} min read</span>
                    {admin && post.status !== "published" && <Stamp tone="amber">Draft</Stamp>}
                    {admin && typeof lastScore === "number" && <Stamp>Grammar {lastScore}%</Stamp>}
                </p>
            </div>

            {cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={optimizedImage(cover, 600)} alt="" loading="lazy" className="order-first aspect-[16/10] w-full rounded-sm bg-gray-100 object-cover sm:order-none" />
            ) : (
                <span className="hidden sm:block" />
            )}
        </article>
    );
}

export default function BlogIndex({ posts, admin }) {
    const { tx } = useLang();
    const router = useRouter();
    const params = useSearchParams();
    const [cat, setCat] = useState(CATEGORY_KEYS.includes(params.get("cat")) ? params.get("cat") : "all");

    const [view, setView] = useState(params.get("view") === "map" ? "map" : "list");
    const [peekYear, setPeekYear] = useState(null);

    // Keep ?cat= and ?view= in the address so the page can be shared as seen (other params stay)
    useEffect(() => {
        const next = new URLSearchParams(window.location.search);
        if (cat === "all") next.delete("cat");
        else next.set("cat", cat);
        if (view === "list") next.delete("view");
        else next.set("view", view);
        const query = next.toString();
        if (query === window.location.search.replace(/^\?/, "")) return;
        router.replace(query ? `/blog?${query}` : "/blog", { scroll: false });
    }, [cat, view, router]);

    const jumpToYear = (year) => document.getElementById(`year-${year}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

    const shown = cat === "all" ? posts : posts.filter((p) => p.category === cat);
    const tabs = [
        { value: "all", label: tx({ th: "ทั้งหมด", en: "All" }), count: posts.length },
        ...CATEGORY_KEYS.map((key) => ({ value: key, label: tx(BLOG_CATEGORIES[key].label), count: posts.filter((p) => p.category === key).length })),
    ];

    return (
        <main className={`container mx-auto pb-28 pt-10 lg:pt-14 ${view === "map" ? "max-w-[1240px]" : "max-w-[1000px]"}`}>
            <div className="flex items-center justify-between gap-3">
                <Link href="/" className="group inline-flex items-center gap-2 text-[14px] font-medium text-gray-500 transition-colors hover:text-primary">
                    <FiArrowLeft className="transition-transform duration-200 group-hover:-translate-x-0.5" /> Portfolio
                </Link>
                <div className="flex items-center gap-2">
                    {admin && (
                        <Link href="/blog/new" className={BTN_PRIMARY}>
                            <FiPlus /> {tx({ th: "เขียนโพสต์", en: "New post" })}
                        </Link>
                    )}
                    <AdminToggle admin={admin} />
                </div>
            </div>

            <header className="mt-8 border-b border-gray-300 pb-6">
                <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-gray-500">Journal</p>
                <h1 className="mt-2 text-[44px] font-semibold leading-none tracking-[-0.035em] text-primary sm:text-[56px]">Blog</h1>
                <p className="mt-4 max-w-xl text-[16px] leading-7 text-gray-600">
                    {tx({
                        th: "บันทึกจากงานอีเวนต์และคอร์สที่ได้ไปเรียน เขียนเป็นภาษาอังกฤษเพื่อฝึกภาษาไปด้วย",
                        en: "Notes from the events I attend and the courses I take, written in English as practice.",
                    })}
                </p>
            </header>

            <div className="flex items-end justify-between gap-4 border-b border-gray-200">
            <nav role="tablist" aria-label="Categories" className="-mb-px flex min-w-0 gap-6 overflow-x-auto [scrollbar-width:none]">
                {tabs.map((tab) => {
                    const active = cat === tab.value;
                    return (
                        <button
                            key={tab.value}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setCat(tab.value)}
                            className={`flex shrink-0 items-baseline gap-1.5 border-b-2 pb-2.5 pt-3 text-[14px] transition-colors ${
                                active ? "border-brand-600 font-semibold text-primary" : "border-transparent text-gray-500 hover:text-primary"
                            }`}
                        >
                            {tab.label}
                            <span className="font-mono text-[11px] text-gray-400">{tab.count}</span>
                        </button>
                    );
                })}
            </nav>
                {/* List or map (graph + timeline), like the Experience section */}
                <div role="group" aria-label="View" className="mb-2 flex shrink-0 overflow-hidden rounded-[5px] border border-gray-200">
                    {[
                        ["list", FiList, tx({ th: "รายการ", en: "List" })],
                        ["map", FiShare2, tx({ th: "แผนที่", en: "Map" })],
                    ].map(([value, Icon, text]) => (
                        <button
                            key={value}
                            type="button"
                            onClick={() => setView(value)}
                            aria-pressed={view === value}
                            className={`inline-flex h-8 items-center gap-1.5 px-3 text-[12.5px] font-medium transition-colors ${
                                view === value ? "bg-brand-600 text-white" : "bg-white text-gray-500 hover:text-primary"
                            }`}
                        >
                            <Icon className="h-3.5 w-3.5" /> {text}
                        </button>
                    ))}
                </div>
            </div>

            {shown.length && view === "map" ? (
                // Wide screens: the map stays put while the years scroll by beside it
                <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-10">
                    <div className="min-w-0 lg:sticky lg:top-6 lg:self-start">
                        <BlogGraph
                            posts={posts}
                            focus={cat}
                            peekYear={peekYear}
                            onSelectCategory={setCat}
                            onSelectYear={jumpToYear}
                            className="h-[420px] sm:h-[480px] lg:h-[calc(100vh-6rem)] lg:max-h-[600px]"
                        />
                    </div>
                    <BlogTimeline posts={shown} onActiveYear={setPeekYear} />
                </div>
            ) : shown.length ? (
                <div className="divide-y divide-gray-200">
                    {shown.map((post) => (
                        <PostRow key={post._id} post={post} admin={admin} />
                    ))}
                </div>
            ) : (
                <p className="py-16 text-[15px] text-gray-500">{tx({ th: "ยังไม่มีโพสต์ในหมวดนี้", en: "Nothing published in this section yet." })}</p>
            )}
        </main>
    );
}
