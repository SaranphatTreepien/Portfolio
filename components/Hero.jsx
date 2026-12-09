"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { FiArrowRight, FiCheck, FiChevronDown, FiCopy, FiFileText, FiMail, FiPhone } from "react-icons/fi";

import { IconCredly, IconGoogle } from "./icons";
import { useLang } from "./LanguageProvider";
import HeroPhoto from "./site/HeroPhoto";
import SeaBattle from "./site/SeaBattle";
import { SOCIALS } from "./site/Sidebar";
import { openContact } from "./ContactPopup";
import { googleSkillsProfile, credlyProfileUrl } from "@/data/credentials";
import { timeline } from "@/data/journey";
import { EMAIL, PHONE } from "@/data/contact";

// Opening of the home page, in the order a visitor looks: the name with the phone number and email to copy, the
// timeline (newest first, each line opens to the full entry), then the way to the work; the CV is a quiet link beside it.
// Phones get a small photo beside the name, no game, and one short line per job, so the whole timeline is on the first screen.

const rise = {
    initial: { opacity: 0, y: 14 },
    animate: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.55, delay: 0.06 * i, ease: [0.22, 1, 0.36, 1] } }),
};

// What a timeline row shows when opened: the school and degree, or the job's role, highlights and tools
function TimelineDetail({ row }) {
    const { tx } = useLang();
    if (row.kind === "education") {
        return (
            <>
                <p className="font-semibold text-primary">{tx(row.school)}</p>
                <p className="mt-0.5 text-gray-600">{tx(row.degree)}</p>
                <p className="mt-1 text-[13px] tabular-nums text-gray-500">{tx(row.period)}</p>
            </>
        );
    }
    return (
        <>
            <p className="font-semibold text-primary">{tx(row.company)}</p>
            <p className="mt-0.5 text-brand-700">
                {tx(row.role)} <span className="tabular-nums text-gray-500">· {tx(row.period)}</span>
            </p>
            <ul className="mt-3 space-y-2">
                {row.points.map((point) => (
                    <li key={point.label} className="grid gap-x-3 sm:grid-cols-[84px_1fr]">
                        <span className="font-medium text-primary">{point.label}</span>
                        <span className="text-gray-600">{tx(point)}</span>
                    </li>
                ))}
            </ul>
            {row.tech && (
                <ul className="mt-4 flex flex-wrap gap-1.5">
                    {row.tech.map((item) => (
                        <li key={item} className="rounded-[3px] border border-gray-200 bg-white px-2 py-0.5 text-[12px] text-gray-600">
                            {item}
                        </li>
                    ))}
                </ul>
            )}
            {row.link && (
                <Link href={row.link} className="ink-link mt-4 inline-flex items-center gap-1.5">
                    {tx({ th: "ดูโปรเจกต์", en: "See the project" })} <FiArrowRight />
                </Link>
            )}
        </>
    );
}

function TimelineRow({ row, index }) {
    const { tx } = useLang();
    const [open, setOpen] = useState(false);
    const panelId = `timeline-${index}`;

    return (
        <motion.li
            variants={rise}
            initial={false}
            animate="animate"
            custom={3 + index}
            className="grid grid-cols-[76px_1fr] gap-3 text-[15px] leading-[1.55] text-gray-700 sm:grid-cols-[108px_1fr] sm:gap-4 sm:text-[16px] sm:leading-[1.6]"
        >
            <span className="pt-[3px] font-mono text-[12px] tabular-nums text-gray-500 sm:text-[13px]">{tx(row.years)}</span>
            <div className="min-w-0">
                {/* The arrow sits in its own column so it never wraps onto a line by itself */}
                <button
                    type="button"
                    onClick={() => setOpen((v) => !v)}
                    aria-expanded={open}
                    aria-controls={panelId}
                    className="group flex w-full items-start justify-between gap-2 text-left"
                >
                    <span className="min-w-0">
                        <span className="ink-link">{tx(row.lead)}</span>
                        {/* Phones: just where; the sentence waits in the opened panel */}
                        <span className="text-gray-500 sm:hidden"> · {tx(row.org)}</span>
                        <span className="hidden sm:inline">{tx(row.brief)}</span>
                    </span>
                    <FiChevronDown
                        aria-hidden="true"
                        className={`mt-1 h-4 w-4 shrink-0 text-gray-400 transition-transform duration-300 group-hover:text-brand-700 ${open ? "rotate-180" : ""}`}
                    />
                </button>
                <AnimatePresence initial={false}>
                    {open && (
                        <motion.div
                            id={panelId}
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                        >
                            <div className="mt-3 rounded-[5px] border border-gray-900/[0.07] bg-white/60 p-4 text-[14px] leading-relaxed">
                                <p className="mb-3 text-gray-700 sm:hidden">{tx(row.lead)}{tx(row.brief)}</p>
                                <TimelineDetail row={row} />
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </motion.li>
    );
}

// The photo, small, for screens without room for the game beside the name
const SmallPhoto = () => (
    <div aria-hidden="true" className="relative h-[64px] w-[64px] shrink-0 sm:h-[92px] sm:w-[92px] xl:hidden">
        <div
            className="absolute inset-0 rounded-full"
            style={{ background: "radial-gradient(circle at 35% 30%, rgb(var(--b200)) 0%, rgb(var(--b400)) 55%, rgb(var(--b500)) 100%)" }}
        />
        <div className="absolute -top-3 inset-x-0 bottom-0 overflow-hidden rounded-b-full">
            <Image src="/assets/hero/dev3.png" fill priority quality={85} className="object-contain object-bottom" alt="" sizes="92px" />
        </div>
    </div>
);

// Quiet links after the work button: the CV and the badge profiles
const PROFILES = [
    { label: "Credly", href: credlyProfileUrl, Icon: IconCredly, color: "text-[#ff6b00]" },
    { label: "Google Skills", href: googleSkillsProfile.url, Icon: IconGoogle },
];

// Small icon links after the phone and email
const PROFILE_ICONS = ["LinkedIn", "GitHub"].map((label) => SOCIALS.find((s) => s.label === label));

// Under the name: the email and phone number written out, then LinkedIn and GitHub.
// The email opens the message pop-up (which also offers copying it or the mail app); the button beside it copies it.
function ContactLine() {
    const { tx } = useLang();
    const [copied, setCopied] = useState(false);
    const copyEmail = async () => {
        try {
            await navigator.clipboard.writeText(EMAIL);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
        } catch {
            /* clipboard blocked: the email is still on screen and the mailto link still works */
        }
    };
    const item = "inline-flex items-center gap-1.5 text-gray-600 transition-colors hover:text-primary";
    const copyLabel = copied ? tx({ th: "คัดลอกแล้ว", en: "Copied" }) : tx({ th: "คัดลอกอีเมล", en: "Copy email" });

    return (
        <ul className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[14px] sm:text-[15px]">
            <li className="inline-flex items-center gap-1">
                <button type="button" onClick={openContact} className={`group ${item} text-left`}>
                    <FiMail className="h-4 w-4 shrink-0 text-gray-400" />
                    {/* Underlined so it reads as something to tap */}
                    <span className="underline decoration-brand-300 decoration-[1.5px] underline-offset-4 transition-colors group-hover:decoration-brand-600">{EMAIL}</span>
                </button>
                <button
                    type="button"
                    onClick={copyEmail}
                    aria-label={copyLabel}
                    title={copyLabel}
                    className="flex h-7 w-7 items-center justify-center rounded-[5px] text-gray-400 transition-colors hover:bg-gray-100 hover:text-brand-700"
                >
                    {copied ? <FiCheck className="h-3.5 w-3.5 text-brand-600" /> : <FiCopy className="h-3.5 w-3.5" />}
                </button>
            </li>
            <li>
                <a href={`tel:${PHONE.replace(/\s/g, "")}`} className={`${item} tabular-nums`}>
                    <FiPhone className="h-4 w-4 shrink-0 text-gray-400" />
                    {PHONE}
                </a>
            </li>
            {PROFILE_ICONS.map(({ label, href, Icon, color }) => (
                <li key={label}>
                    <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={label}
                        title={label}
                        className="flex h-7 w-7 items-center justify-center rounded-[5px] transition-colors hover:bg-gray-100"
                    >
                        <Icon className={`h-4 w-4 ${color}`} />
                    </a>
                </li>
            ))}
        </ul>
    );
}

const Hero = () => {
    const { t, tx, lang } = useLang();

    return (
        // overflow-x-clip: the spinning orbit's box grows past the edge on narrow phones
        <section id="Home" className="container mx-auto overflow-x-clip pb-16 pt-7 sm:pt-14 lg:pb-20 lg:pt-16">
            {/* Wide screens: name and timeline on the left, photo on the right.
                Narrower than xl: a small photo by the name, then the timeline; tablets get the game after it, phones none. */}
            <div className="grid gap-x-14 gap-y-7 sm:gap-y-10 xl:grid-cols-[minmax(0,1fr)_300px] xl:grid-rows-[auto_1fr]">
                {/* --- Name --- */}
                <div className="min-w-0 max-w-[640px] xl:col-start-1 xl:row-start-1">
                    <div className="flex items-center gap-4 sm:gap-6">
                        <SmallPhoto />
                        <div className="min-w-0">
                            {/* What this site is, for anyone landing here from a link */}
                            <p className="eyebrow mb-2">My Portfolio Site</p>
                            <motion.h1
                                variants={rise}
                                initial={false}
                                animate="animate"
                                className="text-[32px] font-semibold leading-[1.05] tracking-[-0.035em] text-primary sm:text-[52px]"
                            >
                                {/* Surname kept whole: Thai has no spaces, so narrow screens would break it mid-word */}
                                {lang === "th" ? "ศรัณย์ภัทร " : "Saranphat "}
                                <span className="whitespace-nowrap">{lang === "th" ? "ตรีเพียร" : "Treepian"}</span>
                                {/* Nickname, quieter than the name */}
                                <span className="whitespace-nowrap text-gray-400"> : MAX</span>
                            </motion.h1>
                            {/* The name in the other language too, so a search in either Thai or English finds this page */}
                            <p lang={lang === "th" ? "en" : "th"} className="mt-1 text-[13px] text-gray-400 sm:text-[15px]">
                                {lang === "th" ? "Saranphat Treepian" : "ศรัณย์ภัทร ตรีเพียร"}
                            </p>
                            <motion.p variants={rise} initial={false} animate="animate" custom={1} className="mt-1.5 text-[16px] text-gray-600 sm:mt-3 sm:text-[20px]">
                                {tx({ th: "วิศวกรคอมพิวเตอร์ · กรุงเทพฯ", en: "Computer engineer · Bangkok" })}
                            </motion.p>
                        </div>
                    </div>
                    <ContactLine />
                </div>

                {/* --- Photo, and the kaiju and cat it fires at --- */}
                <motion.figure
                    initial={false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="mx-auto hidden w-full max-w-[300px] flex-col items-center pt-6 md:order-last md:flex xl:order-none xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:mx-0 xl:pt-16"
                >
                    <HeroPhoto />
                    <SeaBattle />
                </motion.figure>

                {/* --- Timeline and links --- */}
                {/* id="Journey": old links to the Journey section land here, where the work now lives */}
                <div id="Journey" className="min-w-0 max-w-[640px] scroll-mt-16 lg:scroll-mt-0 xl:col-start-1 xl:row-start-2">
                    <motion.h2 variants={rise} initial={false} animate="animate" custom={2} className="text-[17px] font-semibold text-primary">
                        {tx({ th: "ไทม์ไลน์", en: "Timeline" })}
                        <span className="ml-2 text-[14px] font-normal text-gray-500">
                            {tx({ th: "· กดแต่ละบรรทัดเพื่อดูรายละเอียด", en: "· tap a line for the details" })}
                        </span>
                    </motion.h2>
                    <ol className="mt-4 flex flex-col gap-4">
                        {timeline.map((row, i) => (
                            <TimelineRow key={row.lead.en} row={row} index={i} />
                        ))}
                    </ol>

                    <motion.p variants={rise} initial={false} animate="animate" custom={8} className="mt-7 text-[16px] leading-[1.6] text-gray-700">
                        <Link href="/#Activities" className="ink-link">
                            {tx({ th: "นอกจากนี้", en: "Also" })}
                        </Link>
                        {tx({
                            th: ": เก็บ badge สาย cloud และไปงาน tech event ในกรุงเทพฯ เป็นประจำ",
                            en: ": I collect cloud badges and go to tech events in Bangkok regularly.",
                        })}
                    </motion.p>

                    <motion.div variants={rise} initial={false} animate="animate" custom={9} className="mt-9 flex flex-wrap items-center gap-3">
                        <Link
                            href="/#Experience"
                            className="group inline-flex h-11 items-center gap-2 rounded-[5px] bg-brand-700 px-5 text-[15px] font-semibold text-white transition-colors hover:bg-brand-800"
                        >
                            {t("hero.viewWork")}
                            <FiArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" />
                        </Link>
                        <span className="mx-1 hidden h-5 w-px bg-gray-900/10 sm:block" />
                        <Link href="/cv" className="inline-flex h-9 items-center gap-1.5 rounded-[5px] px-2 text-[14px] text-gray-600 transition-colors hover:text-primary">
                            <FiFileText className="h-4 w-4 text-gray-500" />
                            CV
                        </Link>
                        {PROFILES.map(({ label, href, Icon, color = "" }) => (
                            <a
                                key={label}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-9 items-center gap-1.5 rounded-[5px] px-2 text-[14px] text-gray-600 transition-colors hover:text-primary"
                            >
                                <Icon className={`h-4 w-4 ${color}`} />
                                {label}
                            </a>
                        ))}
                    </motion.div>
                </div>
            </div>
        </section>
    );
};

export default Hero;
