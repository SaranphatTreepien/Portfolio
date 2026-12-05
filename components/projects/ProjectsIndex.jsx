"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "framer-motion";
import { FiArrowLeft, FiEdit2, FiPlus, FiTrash2 } from "react-icons/fi";
import ProjectCard from "./ProjectCard";
import { useLang } from "../LanguageProvider";
import { CATEGORY_ORDER, PROJECT_CATEGORIES, sortByCategory } from "@/lib/projectMeta";
import { useExperiences } from "@/lib/useExperiences";
import { useAdmin } from "@/lib/useAdmin";
import { dataChanged, openAdmin } from "@/lib/adminEvents";

// Admin tools on a card added from the site (cards written in code are edited in code)
function CardAdmin({ project }) {
    const remove = async () => {
        if (!confirm(`ลบ "${project.name}" ใช่ไหม`)) return;
        const res = await fetch(`/api/experiences?slug=${encodeURIComponent(project.slug)}`, { method: "DELETE" });
        if (res.ok) dataChanged("experiences");
        else alert((await res.json().catch(() => ({}))).error || "ลบไม่สำเร็จ");
    };
    const btn = "flex h-9 w-9 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-600 shadow-sm transition-colors";
    return (
        <div className="absolute right-3 top-3 z-20 flex gap-1.5">
            <button type="button" onClick={() => openAdmin("experience", project)} aria-label={`แก้ไข ${project.name}`} title="แก้ไข" className={`${btn} hover:border-brand-500 hover:text-brand-700`}>
                <FiEdit2 className="h-4 w-4" />
            </button>
            <button type="button" onClick={remove} aria-label={`ลบ ${project.name}`} title="ลบ" className={`${btn} hover:border-red-300 hover:text-red-600`}>
                <FiTrash2 className="h-4 w-4" />
            </button>
        </div>
    );
}

export default function ProjectsIndex() {
    const { t, tx } = useLang();
    const { isAdmin } = useAdmin();
    const projects = sortByCategory(useExperiences());
    const [filter, setFilter] = useState("all");
    const shown = filter === "all" ? projects : projects.filter((project) => project.category === filter);

    const filters = [
        { value: "all", label: t("projects.all"), count: projects.length },
        ...CATEGORY_ORDER.map((category) => ({
            value: category,
            label: tx(PROJECT_CATEGORIES[category].label),
            color: PROJECT_CATEGORIES[category].color,
            count: projects.filter((project) => project.category === category).length,
        })).filter((item) => item.count > 0),
    ];

    return (
        <MotionConfig reducedMotion="user">
            <main className="container mx-auto pb-28 pt-10 lg:pt-14">
                <Link href="/" className="group inline-flex items-center gap-2 text-[14px] font-medium text-gray-500 transition-colors hover:text-primary">
                    <FiArrowLeft className="transition-transform duration-200 group-hover:-translate-x-0.5" /> Portfolio
                </Link>

                <h1 className="mt-6 text-[40px] font-semibold leading-[1.05] tracking-[-0.035em] text-primary sm:text-[52px]">{t("projects.title")}</h1>
                <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
                    <p className="max-w-xl text-[17px] text-gray-500">{t("projects.subtitle")}</p>
                    {isAdmin && (
                        <button type="button" onClick={() => openAdmin("experience")} className="inline-flex h-10 items-center gap-1.5 rounded-[5px] bg-brand-600 px-4 text-[14px] font-semibold text-white transition-colors hover:bg-brand-700">
                            <FiPlus className="h-4 w-4" /> เพิ่ม Experience
                        </button>
                    )}
                </div>

                {/* Filter: the dark pill slides to the chosen type */}
                <LayoutGroup>
                    <div role="tablist" aria-label={t("projects.title")} className="mt-10 flex flex-wrap gap-2">
                        {filters.map((item) => {
                            const active = filter === item.value;
                            return (
                                <button
                                    key={item.value}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => setFilter(item.value)}
                                    className={`relative inline-flex h-10 items-center gap-2 rounded-[5px] border px-4 text-[14px] font-medium transition-colors ${
                                        active ? "border-brand-600 text-white" : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:text-primary"
                                    }`}
                                >
                                    {active && (
                                        <motion.span layoutId="project-filter" className="absolute inset-0 -z-0 rounded-[5px] bg-brand-600" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                                    )}
                                    {item.color && <span className="relative h-2.5 w-[3px]" style={{ background: active ? "#fff" : item.color }} />}
                                    <span className="relative">{item.label}</span>
                                    <span className={`relative tabular-nums ${active ? "text-white/70" : "text-gray-400"}`}>{item.count}</span>
                                </button>
                            );
                        })}
                    </div>

                    <motion.div layout className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                        <AnimatePresence mode="popLayout" initial={false}>
                            {shown.map((project) => (
                                <motion.div
                                    key={project.slug}
                                    layout
                                    initial={{ opacity: 0, scale: 0.97 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.97 }}
                                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                                    className="relative h-full"
                                >
                                    <ProjectCard project={project} />
                                    {isAdmin && project.fromDb && <CardAdmin project={project} />}
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </motion.div>
                </LayoutGroup>
            </main>
        </MotionConfig>
    );
}
