"use client";

// Posts grouped by year on a vertical line that fills in as you scroll, like the Experience timeline.

import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { motion, useInView, useScroll, useSpring } from "framer-motion";
import { FiArrowRight } from "react-icons/fi";
import { useLang } from "../LanguageProvider";
import { CategoryTag } from "./ui";
import { yearOf } from "./BlogGraph";

const dayMonth = (date, lang) => new Date(date).toLocaleDateString(lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short" });

function YearGroup({ year, posts, onActive }) {
    const { tx, lang } = useLang();
    const ref = useRef(null);
    const inView = useInView(ref, { margin: "-30% 0px -60% 0px" });
    useEffect(() => {
        if (inView) onActive?.(year);
    }, [inView, year, onActive]);

    return (
        <section ref={ref} id={`year-${year}`} className="relative scroll-mt-24 pb-12 pl-8">
            <span aria-hidden="true" className="absolute left-0 top-[9px] h-[11px] w-[11px] rounded-full border-2 border-brand-500 bg-[rgb(var(--page))]" />
            <div className="flex items-baseline gap-3">
                <h3 className="text-[30px] font-semibold leading-none tracking-[-0.03em] text-primary">{year}</h3>
                <span className="font-mono text-[12px] text-gray-400">
                    {posts.length} {tx({ th: "โพสต์", en: posts.length === 1 ? "post" : "posts" })}
                </span>
            </div>
            <ul className="mt-4 divide-y divide-gray-200 border-y border-gray-200">
                {posts.map((post) => (
                    <li key={post._id}>
                        <Link href={`/blog/${post.slug}`} className="group flex items-center gap-4 py-3.5 transition-colors">
                            <time className="w-14 shrink-0 font-mono text-[12px] text-gray-500">{dayMonth(post.date, lang)}</time>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-[15px] font-medium text-primary decoration-gray-300 underline-offset-4 group-hover:underline">{post.title}</span>
                                <span className="mt-1 flex items-center gap-3">
                                    <CategoryTag category={post.category} />
                                    {post.eventName && <span className="truncate text-[12px] text-gray-400">{post.eventName}</span>}
                                </span>
                            </span>
                            <FiArrowRight className="shrink-0 text-gray-300 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export default function BlogTimeline({ posts, onActiveYear }) {
    const ref = useRef(null);
    // The dark line fills in as the timeline scrolls past
    const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
    const lineScale = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.3 });

    const groups = useMemo(() => {
        const byYear = new Map();
        for (const post of posts) {
            const year = yearOf(post);
            if (!byYear.has(year)) byYear.set(year, []);
            byYear.get(year).push(post);
        }
        return [...byYear.entries()]
            .sort((a, b) => Number(b[0]) - Number(a[0]))
            .map(([year, list]) => [year, list.sort((a, b) => new Date(b.date) - new Date(a.date))]);
    }, [posts]);

    return (
        <div ref={ref} className="relative">
            <span aria-hidden="true" className="absolute bottom-0 left-[5px] top-3 w-px bg-gray-200" />
            <motion.span aria-hidden="true" style={{ scaleY: lineScale }} className="absolute bottom-0 left-[5px] top-3 w-px origin-top bg-brand-400" />
            {groups.map(([year, list]) => (
                <YearGroup key={year} year={year} posts={list} onActive={onActiveYear} />
            ))}
        </div>
    );
}
