"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { FiArrowUpRight, FiAward, FiCalendar, FiChevronLeft, FiChevronRight, FiEdit2, FiPlus } from "react-icons/fi";
import { credlyProfileUrl, googleSkillsProfile } from "@/data/credentials";
import { useCredentials } from "@/lib/useCredentials";
import { useAdmin } from "@/lib/useAdmin";
import { openAdmin, useDataChanged } from "@/lib/adminEvents";
import { useDragScroll } from "@/lib/useDragScroll";
import { useAutoScroll } from "@/lib/useAutoScroll";
import { IconGoogle } from "./icons";
import LumaModal from "./LumaModal";
import Reveal from "./ui/Reveal";
import { useLang } from "./LanguageProvider";

// Tile width and gap in px (w-[264px], gap-6), used to move the row one tile edge at a time
const TILE_WIDTH = 264;
const TILE_GAP = 24;

// Each issuer's own colour, for the dot beside its name
const ISSUER_COLOR = {
    "Google Cloud": "#4285F4",
    AWS: "#FF9900",
    Databricks: "#FF3621",
    Certificate: "#26A99E",
};
const issuerColor = (issuer) => ISSUER_COLOR[issuer] ?? "#26A99E";

const formatDate = (date, lang) =>
    date ? new Date(date).toLocaleDateString(lang === "th" ? "th-TH" : "en-US", { month: "short", year: "numeric" }) : "";

// The badge lifts a little when its tile is hovered
const LIFT = "transition-transform duration-500 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.04]";

// Badges with no picture (Google Skills completions…) get a drawn token the same size as a badge
const CompletionToken = ({ issuer }) => (
    <span className={`relative flex h-[176px] w-[176px] items-center justify-center rounded-full border border-gray-200 bg-white shadow-[0_14px_30px_-16px_rgba(0,0,0,0.45)] ${LIFT}`}>
        {issuer === "Google Cloud" ? <IconGoogle className="h-16 w-16" /> : <FiAward className="h-16 w-16" style={{ color: issuerColor(issuer) }} />}
        <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#34A853] text-[16px] font-bold text-white ring-4 ring-white">✓</span>
    </span>
);

// next/image only resizes pictures from hosts listed in next.config.js; others are shown as they are
const optimizable = (src = "") => src.startsWith("/") || /^https:\/\/(res\.cloudinary\.com|images\.credly\.com)\//.test(src);

// Admin: badges added on the site open their own form, activity badges and certificates open the activity
async function editBadge(badge) {
    if (badge.source === "custom") return openAdmin("badge", badge);
    if (badge.source === "activity" && badge.slug) {
        const res = await fetch(`/api/projects?slug=${encodeURIComponent(badge.slug)}`, { cache: "no-store" });
        const project = await res.json().catch(() => null);
        if (project?.slug) openAdmin("activity", project);
    }
}

// No card around it: the badge itself is the tile, large, with its name and issuer centred underneath
const BadgeTile = ({ badge, isAdmin }) => {
    const { lang } = useLang();
    const editable = isAdmin && (badge.source === "custom" || badge.source === "activity");
    const isCertificate = badge.type === "certificate";
    const external = /^https?:/.test(badge.url ?? "") ? { target: "_blank", rel: "noopener noreferrer" } : {};

    return (
        <div className="relative shrink-0">
        {editable && (
            <button
                type="button"
                onClick={() => editBadge(badge)}
                aria-label={`แก้ไข ${badge.name}`}
                title="แก้ไข"
                className="absolute right-3 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-600 shadow-sm transition-colors hover:border-brand-500 hover:text-brand-700"
            >
                <FiEdit2 className="h-4 w-4" />
            </button>
        )}
        <a href={badge.url || undefined} {...external} className="group flex w-[264px] shrink-0 flex-col items-center rounded-2xl px-2 pb-2 pt-3 text-center outline-none focus-visible:ring-2 focus-visible:ring-brand-400">
            <span className="flex h-[200px] w-full items-center justify-center">
                {badge.image ? (
                    isCertificate ? (
                        <span className={`relative block h-[168px] w-[244px] overflow-hidden rounded-xl shadow-[0_16px_32px_-18px_rgba(0,0,0,0.55)] ring-1 ring-black/5 ${LIFT}`}>
                            <Image src={badge.image} alt="" fill sizes="244px" unoptimized={!optimizable(badge.image)} className="object-cover" />
                        </span>
                    ) : (
                        // Square badges with a white background get rounded corners; shaped ones keep their outline
                        <span className={`relative block h-[188px] w-[188px] overflow-hidden rounded-[30px] drop-shadow-[0_12px_16px_rgba(0,0,0,0.3)] ${LIFT}`}>
                            <Image src={badge.image} alt="" fill sizes="188px" unoptimized={!optimizable(badge.image)} className="object-contain" />
                        </span>
                    )
                ) : (
                    <CompletionToken issuer={badge.issuer} />
                )}
            </span>
            <span className="mt-5 line-clamp-2 min-h-[2.7em] text-[16px] font-semibold leading-[1.35] text-primary">{badge.name}</span>
            <span className="mt-3 flex items-center justify-center gap-3 text-[13px] text-gray-500">
                <span className="flex min-w-0 items-center gap-2">
                    <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: issuerColor(badge.issuer) }} />
                    <span className="truncate">{badge.issuer}</span>
                </span>
                <span aria-hidden="true" className="h-4 w-px bg-gray-200" />
                <span className="shrink-0 tabular-nums">{formatDate(badge.issuedAt, lang)}</span>
            </span>
        </a>
        </div>
    );
};

// League and points can be changed from the site; the file's values show until the server answers
function useSkillsProfile() {
    const [profile, setProfile] = useState(googleSkillsProfile);
    const load = useCallback(() => {
        fetch("/api/credentials/profile", { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => data && setProfile(data))
            .catch(() => {});
    }, []);
    useEffect(load, [load]);
    useDataChanged("skills", load);
    return profile;
}

const SkeletonTile = () => (
    <div className="flex w-[264px] shrink-0 flex-col items-center gap-4 pt-3">
        <div className="h-[188px] w-[188px] animate-pulse rounded-[30px] bg-gray-100" />
        <div className="h-4 w-44 animate-pulse rounded bg-gray-100" />
        <div className="h-3 w-28 animate-pulse rounded bg-gray-100" />
    </div>
);

// One row with everything (newest first). The filter buttons narrow it to badges (Credly, Google Skills,
// Databricks…) or certificates from Activities; clicking the chosen one again goes back to all.
const KINDS = ["badges", "certificates"];
const isCertificateItem = (badge) => badge.type === "certificate";

export default function Credentials() {
    const { t } = useLang();
    const badges = useCredentials();
    const { isAdmin } = useAdmin();
    const skills = useSkillsProfile();
    const [lumaOpen, setLumaOpen] = useState(false);
    const [kind, setKind] = useState("all");
    const rowRef = useRef(null);
    const [overflows, setOverflows] = useState(false);

    // The API already sorts newest first, so each view keeps that order left to right
    const groups = {
        all: badges ?? [],
        badges: (badges ?? []).filter((badge) => !isCertificateItem(badge)),
        certificates: (badges ?? []).filter(isCertificateItem),
    };
    const shown = groups[kind];

    // Arrows only matter when the row is wider than the screen
    const measure = useCallback(() => {
        const row = rowRef.current;
        setOverflows(!!row && row.scrollWidth > row.clientWidth + 4);
    }, []);

    useEffect(() => {
        measure();
        window.addEventListener("resize", measure);
        return () => window.removeEventListener("resize", measure);
    }, [badges, kind, measure]);

    // Press and drag the row with the mouse (the row only exists once the badges have loaded)
    useDragScroll(rowRef, [!!badges]);
    // …and it drifts slowly on its own until the visitor takes over
    useAutoScroll(rowRef, { speed: 34, deps: [!!badges] });

    // A new view starts from its newest item
    useEffect(() => {
        rowRef.current?.scrollTo({ left: 0 });
    }, [kind]);

    // Carousel: one click moves by the whole tiles on screen, landing on a tile edge.
    // Past the last tile it goes back to the first, and before the first to the last.
    const scrollRow = (direction) => {
        const row = rowRef.current;
        if (!row) return;
        const max = row.scrollWidth - row.clientWidth;
        const step = TILE_WIDTH + TILE_GAP;
        const perPage = Math.max(1, Math.floor((row.clientWidth + TILE_GAP) / step));
        let left;
        if (direction > 0 && row.scrollLeft >= max - 4) left = 0;
        else if (direction < 0 && row.scrollLeft <= 4) left = max;
        else left = Math.min(Math.max((Math.round(row.scrollLeft / step) + direction * perPage) * step, 0), max);
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        row.scrollTo({ left, behavior: reduceMotion ? "auto" : "smooth" });
    };

    if (badges && badges.length === 0) return null;

    // "Google Cloud 19 · AWS 1 · Certificates 10"
    const byIssuer = {};
    for (const badge of groups.badges) byIssuer[badge.issuer] = (byIssuer[badge.issuer] ?? 0) + 1;
    const breakdown = [
        ...Object.entries(byIssuer).sort((a, b) => b[1] - a[1]).map(([issuer, n]) => `${issuer} ${n}`),
        ...(groups.certificates.length ? [t("cred.certificates", groups.certificates.length)] : []),
    ].join(" · ");

    const arrowClass =
        "inline-flex h-11 w-11 items-center justify-center rounded-[5px] border border-gray-200 bg-white text-gray-700 transition-colors hover:border-gray-400 disabled:cursor-default disabled:opacity-40 disabled:hover:border-gray-200";

    return (
        <section id="Credentials" className="relative scroll-mt-16 border-t border-gray-200 py-14 lg:scroll-mt-0 lg:py-16">
            <div className="container mx-auto mb-8 flex flex-col gap-5">
                <Reveal>
                    <p className="eyebrow">
                        <FiAward /> {t("cred.eyebrow")}
                    </p>
                    <h2 className="mt-3 text-[28px] font-bold leading-[1.15] tracking-[-0.02em] text-primary sm:text-[36px]">{t("cred.title")}</h2>
                    <p className="mt-2 min-h-[1.25rem] text-[15px] text-gray-500">{breakdown}</p>
                </Reveal>

                <Reveal delay={0.08} className="flex flex-wrap items-center gap-x-5 gap-y-3">
                    <a
                        href={googleSkillsProfile.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-[14px] font-medium text-gray-700 transition-colors hover:text-primary"
                    >
                        <IconGoogle className="h-4 w-4" />
                        {skills.league} ·{" "}
                        <span className="font-semibold text-amber-600 dark:text-amber-400">{Number(skills.points || 0).toLocaleString("en-US")} pts</span>
                    </a>
                    {isAdmin && (
                        <button type="button" onClick={() => openAdmin("skills")} aria-label="แก้แต้ม Google Skills" title="แก้แต้ม Google Skills" className="-ml-3 flex h-8 w-8 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700">
                            <FiEdit2 className="h-3.5 w-3.5" />
                        </button>
                    )}
                    <span aria-hidden="true" className="hidden h-5 w-px bg-gray-200 sm:block" />
                    <button
                        type="button"
                        onClick={() => setLumaOpen(true)}
                        className="inline-flex h-10 items-center gap-2 rounded-[5px] border border-gray-200 bg-white px-4 text-[14px] font-medium text-gray-700 transition-colors hover:border-gray-400 hover:text-primary"
                    >
                        <FiCalendar className="text-gray-400" /> {t("cred.luma")}
                    </button>
                    <a
                        href={credlyProfileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex h-10 items-center gap-2 rounded-[5px] border border-gray-200 bg-white px-4 text-[14px] font-medium text-gray-700 transition-colors hover:border-gray-400 hover:text-primary"
                    >
                        {t("cred.viewAll")}
                        <FiArrowUpRight className="text-gray-400 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </a>
                </Reveal>
            </div>

            {/* Toolbar: optional filter (nothing chosen = everything), and the carousel arrows */}
            <div className="container mx-auto mb-6 flex items-center gap-4">
                <div role="group" aria-label={t("cred.title")} className="inline-flex rounded-[7px] border border-gray-200 bg-white p-1">
                    {KINDS.map((key) => {
                        const active = kind === key;
                        return (
                            <button
                                key={key}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setKind(active ? "all" : key)}
                                className={`inline-flex h-9 items-center gap-2 rounded-[4px] px-4 text-[14px] font-medium transition-colors ${
                                    active ? "bg-brand-600 text-white" : "text-gray-600 hover:text-primary"
                                }`}
                            >
                                {t(`cred.tab.${key}`)}
                                <span className={`tabular-nums ${active ? "text-white/70" : "text-gray-400"}`}>{badges ? groups[key].length : "·"}</span>
                            </button>
                        );
                    })}
                </div>
                <span aria-hidden="true" className="h-px flex-1 bg-gray-200" />
                {isAdmin && (
                    <button type="button" onClick={() => openAdmin("chooser")} className="inline-flex h-11 items-center gap-1.5 rounded-[5px] bg-brand-600 px-4 text-[14px] font-semibold text-white transition-colors hover:bg-brand-700">
                        <FiPlus className="h-4 w-4" /> เพิ่ม
                    </button>
                )}
                {/* Phones swipe the row instead: the arrows next to the filter made the page wider than the screen */}
                <div className="hidden items-center gap-2 sm:flex">
                    <button type="button" onClick={() => scrollRow(-1)} disabled={!overflows} aria-label={t("cred.prev")} title={t("cred.prev")} className={arrowClass}>
                        <FiChevronLeft className="text-base" />
                    </button>
                    <button type="button" onClick={() => scrollRow(1)} disabled={!overflows} aria-label={t("cred.next")} title={t("cred.next")} className={arrowClass}>
                        <FiChevronRight className="text-base" />
                    </button>
                </div>
            </div>

            {/* Row moved with the arrow buttons; touch and trackpad can swipe it too */}
            <div className="container mx-auto">
                {badges ? (
                    <div ref={rowRef} className="badge-row flex gap-6 overflow-x-auto py-2">
                        {shown.map((badge) => (
                            <BadgeTile key={badge.id} badge={badge} isAdmin={isAdmin} />
                        ))}
                    </div>
                ) : (
                    <div className="flex gap-6 overflow-hidden py-2">
                        {Array.from({ length: 8 }, (_, i) => (
                            <SkeletonTile key={i} />
                        ))}
                    </div>
                )}
            </div>

            <LumaModal open={lumaOpen} onClose={() => setLumaOpen(false)} />
        </section>
    );
}
