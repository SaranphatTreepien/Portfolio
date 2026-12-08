"use client";

import { useState } from "react";
import { FiSend } from "react-icons/fi";
import Reveal from "./ui/Reveal";
import { useLang } from "./LanguageProvider";
import { openContact } from "./ContactPopup";
import { EMAIL, PHONE } from "@/data/contact";

// Bottom of the home page: how to reach me. Writing a message happens in the pop-up (components/ContactPopup),
// so there is no form on the page itself.

const Row = ({ label, children }) => (
    <div className="grid grid-cols-[96px_1fr] items-baseline gap-4 border-b border-gray-200 py-4">
        <dt className="text-[13px] text-gray-500">{label}</dt>
        <dd className="text-[15px] text-primary">{children}</dd>
    </div>
);

const textLink = "underline decoration-gray-300 underline-offset-4 transition-colors hover:text-brand-700 hover:decoration-brand-600";

export default function Contact() {
    const { t } = useLang();
    const [copied, setCopied] = useState(false);

    const copyEmail = async () => {
        try {
            await navigator.clipboard.writeText(EMAIL);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
        } catch {
            /* clipboard blocked: the mailto link still works */
        }
    };

    return (
        <section id="Contact" className="border-t border-gray-900/[0.07] py-20 lg:py-24">
            <div className="container mx-auto grid gap-12 lg:grid-cols-2 lg:gap-24">
                {/* Left: say hello, and the button to the message pop-up */}
                <Reveal>
                    <p className="eyebrow">{t("nav.Contact")}</p>
                    <h2 className="section-title mt-3">{t("contact.title")}</h2>
                    <p className="mt-4 max-w-md text-[16px] leading-relaxed text-gray-600">{t("contact.lead")}</p>
                    <button
                        type="button"
                        onClick={openContact}
                        className="mt-8 inline-flex h-12 items-center gap-2 rounded-[8px] bg-brand-700 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-brand-800"
                    >
                        <FiSend className="h-4 w-4" />
                        {t("contact.formTitle")}
                    </button>
                </Reveal>

                {/* Right: the email to copy, the phone and the other places to find me */}
                <Reveal delay={0.08}>
                    <a
                        href={`mailto:${EMAIL}`}
                        className="break-all text-[22px] font-semibold tracking-[-0.015em] text-primary underline decoration-brand-300 decoration-2 underline-offset-[7px] transition-colors hover:decoration-brand-600 sm:text-[26px]"
                    >
                        {EMAIL}
                    </a>
                    <button type="button" onClick={copyEmail} className="mt-3 block text-[13px] text-gray-500 transition-colors hover:text-brand-700">
                        {copied ? t("contact.copied") : t("about.copy")}
                    </button>

                    <dl className="mt-8 border-t border-gray-200">
                        <Row label={t("contact.phone")}>
                            <a href={`tel:${PHONE.replace(/\s/g, "")}`} className={textLink}>
                                {PHONE}
                            </a>
                        </Row>
                        <Row label={t("about.field.location")}>{t("menu.locationValue")}</Row>
                        <Row label={t("contact.elsewhere")}>
                            <span className="flex flex-wrap gap-x-5 gap-y-1">
                                <a href="https://github.com/SaranphatTreepien" target="_blank" rel="noopener noreferrer" className={textLink}>
                                    GitHub
                                </a>
                                <a href="https://www.linkedin.com/in/saranphat-treepien-4284402b2" target="_blank" rel="noopener noreferrer" className={textLink}>
                                    LinkedIn
                                </a>
                            </span>
                        </Row>
                    </dl>
                </Reveal>
            </div>
        </section>
    );
}
