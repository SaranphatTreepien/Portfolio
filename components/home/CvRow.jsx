"use client";

import Link from "next/link";
import { FiArrowRight, FiDownload } from "react-icons/fi";
import { useLang } from "../LanguageProvider";

// Home page "CV": a short line and two buttons. The PDF preview, sharing and the rest live on /cv.
const CV_PATH = "/assets/document/Saranphat_Treepian_Resume.pdf";

export default function CvRow() {
    const { tx } = useLang();
    return (
        <section id="cv" className="scroll-mt-16 border-t border-gray-900/[0.07] py-20 lg:scroll-mt-0 lg:py-24">
            <div className="container mx-auto flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
                <div>
                    <p className="eyebrow">{tx({ th: "โปรไฟล์ส่วนตัว", en: "Personal profile" })}</p>
                    <h2 className="section-title mt-3">CV</h2>
                    <p className="mt-3 max-w-xl text-[16px] text-gray-500">
                        {tx({
                            th: "วศ.บ. วิศวกรรมคอมพิวเตอร์ จบ พ.ค. 2570 · ไฟล์ PDF",
                            en: "B.Eng. Computer Engineering, graduating May 2027 · PDF",
                        })}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <Link
                        href="/cv"
                        className="group inline-flex h-11 items-center gap-2 rounded-[5px] bg-brand-700 px-5 text-[15px] font-semibold text-white transition-colors hover:bg-brand-800"
                    >
                        {tx({ th: "ดู CV", en: "View CV" })}
                        <FiArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" />
                    </Link>
                    <a
                        href={CV_PATH}
                        download
                        className="inline-flex h-11 items-center gap-2 rounded-[5px] border border-gray-900/10 bg-white/70 px-5 text-[15px] font-medium text-primary transition-colors hover:border-gray-900/25 hover:bg-white"
                    >
                        <FiDownload className="text-gray-500" /> {tx({ th: "ดาวน์โหลด PDF", en: "Download PDF" })}
                    </a>
                </div>
            </div>
        </section>
    );
}
