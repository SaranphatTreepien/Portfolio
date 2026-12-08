"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiAlertCircle, FiCheck, FiCopy, FiMail, FiX } from "react-icons/fi";
import { useLang } from "./LanguageProvider";
import { EMAIL } from "@/data/contact";

// The "send me a message" window. Anything on the page opens it with openContact().
// A visitor picks a topic, fills in the few details it asks for (role, company, dates...), which write themselves into
// the message, adds a name, an email to reply to and, if they like, a phone number, and sends.
// The message stays editable; once the visitor types in it, it is theirs and the details stop rewriting it.
// It speaks Thai, English or Chinese (its own switch, starting from the site's language); the rest of the site is Thai/English only.

const OPEN_EVENT = "open-contact";
export const openContact = () => window.dispatchEvent(new Event(OPEN_EVENT));

const LANGS = [
    { id: "th", label: "ไทย" },
    { id: "en", label: "EN" },
    { id: "zh", label: "中文" },
];

const UI = {
    title: { th: "ส่งข้อความถึงผม", en: "Send me a message", zh: "给我留言" },
    lead: { th: "เลือกหัวข้อ แล้วแก้ข้อความได้ตามสบาย", en: "Pick a topic, then edit the message as you like.", zh: "选择一个主题，然后随意修改内容。" },
    direct: { th: "หรืออีเมลหาผมตรงๆ", en: "Or email me directly", zh: "或直接发邮件给我" },
    copy: { th: "คัดลอก", en: "Copy", zh: "复制" },
    copied: { th: "คัดลอกแล้ว", en: "Copied", zh: "已复制" },
    openMail: { th: "เปิดแอปเมล", en: "Open mail app", zh: "打开邮件应用" },
    topic: { th: "เรื่องที่อยากคุย", en: "What's it about?", zh: "您想聊什么？" },
    name: { th: "ชื่อ", en: "Name", zh: "姓名" },
    namePh: { th: "ชื่อ-นามสกุล", en: "Your name", zh: "您的姓名" },
    email: { th: "อีเมลสำหรับตอบกลับ", en: "Your email, for my reply", zh: "您的邮箱（用于回复）" },
    phone: { th: "เบอร์โทร", en: "Phone", zh: "电话" },
    optional: { th: "ไม่บังคับ", en: "optional", zh: "选填" },
    message: { th: "ข้อความ", en: "Message", zh: "留言" },
    send: { th: "ส่งข้อความ", en: "Send message", zh: "发送" },
    sending: { th: "กำลังส่ง…", en: "Sending…", zh: "发送中…" },
    sentTitle: { th: "ส่งข้อความสำเร็จ ขอบคุณครับ", en: "Message sent, thank you", zh: "留言已发送，谢谢！" },
    sentText: { th: "ผมได้รับข้อความแล้ว และจะตอบกลับไปที่", en: "It has reached me, and I'll reply to", zh: "我已收到您的留言，会回复到" },
    sentConfirm: {
        th: "ส่งอีเมลยืนยันไปที่อีเมลนี้แล้ว ถ้าไม่เห็นในกล่องจดหมาย ลองดูในโฟลเดอร์สแปม",
        en: "A confirmation is on its way to that address. If it isn't in your inbox, check the spam folder.",
        zh: "确认邮件已发送到该邮箱。如果收件箱中没有，请查看垃圾邮件文件夹。",
    },
    failed: { th: "ส่งไม่สำเร็จ ลองอีกครั้ง หรืออีเมลหาผมตรงๆ ได้เลย", en: "Not sent. Please try again, or email me directly.", zh: "发送失败，请重试，或直接发邮件给我。" },
    close: { th: "ปิด", en: "Close", zh: "关闭" },
    useTemplate: { th: "ใช้ข้อความตามหัวข้อ", en: "Use the topic's message", zh: "使用主题模板" },
};

// Details each topic asks for. `optional` ones drop their whole line from the message when left empty;
// `options` turn the field into a choice. Ids are shared, so a role typed for one topic carries over to the next.
const FIELDS = {
    role: {
        label: { th: "ตำแหน่ง", en: "Role", zh: "职位" },
        placeholder: { th: "เช่น Backend Engineer", en: "e.g. Backend Engineer", zh: "例如：后端工程师" },
        required: true,
    },
    company: {
        label: { th: "บริษัท", en: "Company", zh: "公司" },
        placeholder: { th: "ชื่อบริษัท", en: "Company name", zh: "公司名称" },
    },
    when: {
        label: { th: "วันเวลาที่สะดวก", en: "Times that work", zh: "可选时间" },
        placeholder: { th: "เช่น จ. 15 ธ.ค. 10:00", en: "e.g. Mon 15 Dec, 10:00", zh: "例如：12月15日（周一）10:00" },
    },
    format: {
        label: { th: "รูปแบบ", en: "Format", zh: "形式" },
        options: [
            { id: "online", label: { th: "ออนไลน์", en: "Online", zh: "线上" } },
            { id: "onsite", label: { th: "ที่บริษัท", en: "On site", zh: "线下" } },
        ],
    },
    project: {
        label: { th: "รายละเอียดงาน", en: "What it is", zh: "项目内容" },
        placeholder: { th: "เช่น แชตบอตจองคิวบน LINE", en: "e.g. a booking chatbot on LINE", zh: "例如：LINE 预约聊天机器人" },
        required: true,
    },
    timeline: {
        label: { th: "กำหนดเวลา", en: "Timeline", zh: "时间" },
        placeholder: { th: "เช่น ภายใน 2 เดือน", en: "e.g. within 2 months", zh: "例如：两个月内" },
        optional: true,
    },
    budget: {
        label: { th: "งบประมาณ", en: "Budget", zh: "预算" },
        placeholder: { th: "ถ้ามี", en: "If known", zh: "如有" },
        optional: true,
    },
    bestTime: {
        label: { th: "เวลาที่สะดวกให้ติดต่อ", en: "Best time to reach you", zh: "方便联系的时间" },
        placeholder: { th: "เช่น หลัง 18:00", en: "e.g. after 6 pm", zh: "例如：18:00 以后" },
        optional: true,
    },
};

// Each topic's message, with {field} where the details go ("..." until filled). `th` labels go in the email subject I receive.
const TOPICS = [
    {
        id: "job",
        label: { th: "สนใจรับเข้าทำงาน", en: "Job opportunity", zh: "工作机会" },
        fields: ["role", "company"],
        text: {
            th: "สวัสดีครับ/ค่ะ คุณศรัณย์ภัทร\n\nทางเราสนใจโปรไฟล์ของคุณสำหรับตำแหน่ง {role} ที่บริษัท {company}\nอยากชวนคุยรายละเอียดเพิ่มเติมครับ/ค่ะ",
            en: "Hi Saranphat,\n\nWe're interested in your profile for the {role} role at {company}.\nWould you be open to a chat?",
            zh: "您好，Saranphat：\n\n我们对您的简历很感兴趣，想邀请您应聘 {company} 的 {role} 职位。\n方便的话想和您进一步沟通。",
        },
    },
    {
        id: "interview",
        label: { th: "ชวนสัมภาษณ์", en: "Interview", zh: "面试邀请" },
        fields: ["role", "company", "when", "format"],
        text: {
            th: "สวัสดีครับ/ค่ะ คุณศรัณย์ภัทร\n\nขอเชิญสัมภาษณ์ตำแหน่ง {role} ที่บริษัท {company}\nวันเวลาที่สะดวก: {when}\nรูปแบบ: {format}",
            en: "Hi Saranphat,\n\nWe'd like to invite you to interview for the {role} role at {company}.\nTimes that work for us: {when}\nFormat: {format}",
            zh: "您好，Saranphat：\n\n诚邀您参加 {company} 的 {role} 职位面试。\n可选时间：{when}\n形式：{format}",
        },
    },
    {
        id: "freelance",
        label: { th: "งานฟรีแลนซ์", en: "Freelance project", zh: "自由职业项目" },
        fields: ["project", "timeline", "budget"],
        text: {
            th: "สวัสดีครับ/ค่ะ\n\nมีโปรเจกต์อยากให้ช่วยดู\nรายละเอียดงาน: {project}\nกำหนดเวลา: {timeline}\nงบประมาณ: {budget}",
            en: "Hi Saranphat,\n\nI have a project you might help with.\nWhat it is: {project}\nTimeline: {timeline}\nBudget: {budget}",
            zh: "您好，Saranphat：\n\n我有一个项目想请您帮忙。\n项目内容：{project}\n时间：{timeline}\n预算：{budget}",
        },
    },
    {
        id: "callback",
        label: { th: "ขอให้ติดต่อกลับ", en: "Please get back to me", zh: "请联系我" },
        fields: ["bestTime"],
        text: {
            th: "สวัสดีครับ/ค่ะ อยากคุยด้วย รบกวนติดต่อกลับทางอีเมลหรือเบอร์ที่ให้ไว้\nเวลาที่สะดวก: {bestTime}",
            en: "Hi Saranphat, I'd like to talk. Please get back to me by email or on the number above.\nBest time to reach me: {bestTime}",
            zh: "您好，想和您聊聊，请通过邮箱或上面的电话联系我。\n方便联系的时间：{bestTime}",
        },
    },
];

// The topic's message in one language, with the details typed so far
function compose(topic, lang, details) {
    const value = (id) => {
        const raw = (details[id] || "").trim();
        const option = FIELDS[id].options?.find((o) => o.id === raw);
        return option ? option.label[lang] : raw;
    };
    return (topic.text[lang] ?? topic.text.en)
        .split("\n")
        .filter((line) => !topic.fields.some((id) => FIELDS[id].optional && !value(id) && line.includes(`{${id}}`)))
        .join("\n")
        .replace(/\{(\w+)\}/g, (_, id) => value(id) || "...");
}

const EMPTY = { name: "", email: "", phone: "", message: "", website: "" };

const field =
    "w-full rounded-[6px] border border-gray-200 bg-white px-3 py-2.5 text-[15px] text-primary outline-none transition-colors placeholder:text-gray-400 hover:border-gray-300 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15";

export default function ContactPopup() {
    const { lang: siteLang } = useLang();
    const [open, setOpen] = useState(false);
    const [lang, setLang] = useState("en");
    const [topic, setTopic] = useState(null);
    const [details, setDetails] = useState({});
    const [form, setForm] = useState(EMPTY);
    // false: the message follows the topic and details. true: the visitor wrote it themselves, so it is left alone.
    const [ownMessage, setOwnMessage] = useState(false);
    const [status, setStatus] = useState("idle"); // idle | sending | sent | error
    const [sentTo, setSentTo] = useState("");
    const [confirmed, setConfirmed] = useState(false);
    const [copied, setCopied] = useState(false);
    const firstRef = useRef(null);
    const dialogRef = useRef(null);

    const say = (key) => UI[key][lang] ?? UI[key].en;
    const pick = (text) => text[lang] ?? text.en;
    const message = ownMessage ? form.message : topic ? compose(topic, lang, details) : "";

    useEffect(() => {
        const onOpen = () => {
            setLang(siteLang === "th" ? "th" : "en");
            setStatus((s) => (s === "sent" ? "idle" : s));
            setOpen(true);
        };
        window.addEventListener(OPEN_EVENT, onOpen);
        return () => window.removeEventListener(OPEN_EVENT, onOpen);
    }, [siteLang]);

    // Esc closes; the page behind stops scrolling while open
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e) => e.key === "Escape" && setOpen(false);
        document.addEventListener("keydown", onKeyDown);
        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        firstRef.current?.focus();
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            document.body.style.overflow = previous;
        };
    }, [open]);

    // A topic writes its message, unless the visitor has already written their own
    const chooseTopic = (t) => {
        setTopic(t);
        if (!form.message.trim()) setOwnMessage(false);
    };

    const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
    const onDetail = (e) => setDetails({ ...details, [e.target.name]: e.target.value });
    const onMessage = (e) => {
        setOwnMessage(true);
        setForm({ ...form, message: e.target.value });
    };

    const copyEmail = async () => {
        try {
            await navigator.clipboard.writeText(EMAIL);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
        } catch {
            /* clipboard blocked: the address is on screen and the mail app link still works */
        }
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        setStatus("sending");
        try {
            const response = await fetch("/api/send-email", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    type: "contact",
                    topic: topic?.label.th ?? "",
                    language: lang,
                    fullName: form.name.trim(),
                    emailSender: form.email.trim(),
                    phone: form.phone.trim(),
                    bodyText: message.trim(),
                    website: form.website,
                }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) throw new Error(result.error || "Unable to send message");
            setSentTo(form.email.trim());
            setConfirmed(result.confirmed === true);
            // The send button is at the bottom of a long form: bring the "sent" message into view
            requestAnimationFrame(() => dialogRef.current?.scrollTo({ top: 0, behavior: "smooth" }));
            setForm(EMPTY);
            setDetails({});
            setTopic(null);
            setOwnMessage(false);
            setStatus("sent");
        } catch (error) {
            console.error("Contact popup error:", error);
            setStatus("error");
        }
    };

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="fixed inset-0 z-[9999] flex items-end justify-center bg-brand-900/40 backdrop-blur-[6px] sm:items-center sm:p-6"
                    onClick={() => setOpen(false)}
                >
                    <motion.div
                        ref={dialogRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="contact-popup-title"
                        lang={lang === "zh" ? "zh-Hans" : lang}
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 16 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        onClick={(e) => e.stopPropagation()}
                        className="relative max-h-[94vh] w-full max-w-[540px] overflow-y-auto overscroll-contain rounded-t-2xl bg-white px-5 pb-6 pt-5 shadow-[0_30px_80px_-30px_rgba(23,74,71,0.5)] sm:rounded-2xl sm:px-7 sm:pb-7 sm:pt-6"
                    >
                        {/* Header: title, language, close */}
                        <div className="flex items-start gap-3">
                            <div className="min-w-0 flex-1">
                                <h2 id="contact-popup-title" className="text-[21px] font-semibold tracking-[-0.015em] text-primary">
                                    {say("title")}
                                </h2>
                                <p className="mt-0.5 text-[14px] text-gray-500">{say("lead")}</p>
                            </div>
                            <div role="group" aria-label="Language" className="flex shrink-0 rounded-[6px] border border-gray-200 p-0.5 text-[12.5px]">
                                {LANGS.map(({ id, label }) => (
                                    <button
                                        key={id}
                                        type="button"
                                        onClick={() => setLang(id)}
                                        aria-pressed={lang === id}
                                        className={`rounded-[4px] px-2 py-1 font-medium transition-colors ${lang === id ? "bg-brand-700 text-white" : "text-gray-500 hover:text-primary"}`}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                aria-label={say("close")}
                                className="-mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-gray-400 transition-colors hover:bg-gray-100 hover:text-primary"
                            >
                                <FiX className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Email me directly instead */}
                        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[8px] bg-gray-50 px-3 py-2.5 text-[14px]">
                            <span className="text-gray-500">{say("direct")}</span>
                            <span className="font-medium text-primary">{EMAIL}</span>
                            <span className="ml-auto flex gap-1">
                                <button type="button" onClick={copyEmail} className="inline-flex h-7 items-center gap-1 rounded-[5px] px-2 text-[13px] text-gray-600 transition-colors hover:bg-white hover:text-brand-700">
                                    {copied ? <FiCheck className="h-3.5 w-3.5 text-brand-600" /> : <FiCopy className="h-3.5 w-3.5" />}
                                    {copied ? say("copied") : say("copy")}
                                </button>
                                <a href={`mailto:${EMAIL}`} className="inline-flex h-7 items-center gap-1 rounded-[5px] px-2 text-[13px] text-gray-600 transition-colors hover:bg-white hover:text-brand-700">
                                    <FiMail className="h-3.5 w-3.5" />
                                    {say("openMail")}
                                </a>
                            </span>
                        </div>

                        {status === "sent" ? (
                            <div className="flex flex-col items-center py-10 text-center" role="status">
                                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-white">
                                    <FiCheck className="h-6 w-6" />
                                </span>
                                <p className="mt-4 text-[18px] font-semibold text-primary">{say("sentTitle")}</p>
                                <p className="mt-1.5 text-[14px] text-gray-600">{say("sentText")}</p>
                                <p className="mt-0.5 break-all text-[15px] font-semibold text-primary">{sentTo}</p>
                                {confirmed && <p className="mt-3 max-w-[340px] text-[13px] leading-relaxed text-gray-500">{say("sentConfirm")}</p>}
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    className="mt-6 inline-flex h-10 items-center rounded-[6px] border border-gray-200 px-5 text-[14px] font-medium text-primary transition-colors hover:border-gray-300"
                                >
                                    {say("close")}
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={onSubmit} className="mt-5">
                                <p className="text-[13px] font-medium text-gray-500">{say("topic")}</p>
                                <div className="mt-2 grid grid-cols-2 gap-2">
                                    {TOPICS.map((t, i) => (
                                        <button
                                            key={t.id}
                                            ref={i === 0 ? firstRef : undefined}
                                            type="button"
                                            onClick={() => chooseTopic(t)}
                                            aria-pressed={topic?.id === t.id}
                                            className={`min-h-[42px] rounded-[8px] border px-3 py-2 text-left text-[14px] font-medium leading-snug transition-colors ${
                                                topic?.id === t.id
                                                    ? "border-brand-500 bg-brand-50 text-brand-800"
                                                    : "border-gray-200 text-gray-700 hover:border-gray-300 hover:text-primary"
                                            }`}
                                        >
                                            {pick(t.label)}
                                        </button>
                                    ))}
                                </div>

                                {/* The topic's details: what is typed here goes straight into the message below */}
                                {topic && (
                                    <div className="mt-4 grid gap-3 rounded-[8px] border border-brand-500/20 bg-brand-50/50 p-3 sm:grid-cols-2">
                                        {topic.fields.map((id) => {
                                            const f = FIELDS[id];
                                            const label = (
                                                <span className="text-[13px] text-gray-500">
                                                    {pick(f.label)}
                                                    {!f.required && <span className="text-gray-400"> ({say("optional")})</span>}
                                                </span>
                                            );
                                            return f.options ? (
                                                <label key={id} className="block">
                                                    {label}
                                                    <select name={id} value={details[id] || ""} onChange={onDetail} className={`${field} mt-1 cursor-pointer`}>
                                                        <option value="">…</option>
                                                        {f.options.map((o) => (
                                                            <option key={o.id} value={o.id}>
                                                                {pick(o.label)}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </label>
                                            ) : (
                                                <label key={id} className={`block ${id === "project" ? "sm:col-span-2" : ""}`}>
                                                    {label}
                                                    <input
                                                        name={id}
                                                        value={details[id] || ""}
                                                        onChange={onDetail}
                                                        required={f.required}
                                                        maxLength={200}
                                                        placeholder={pick(f.placeholder)}
                                                        className={`${field} mt-1`}
                                                    />
                                                </label>
                                            );
                                        })}
                                    </div>
                                )}

                                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                                    <label className="block">
                                        <span className="text-[13px] text-gray-500">{say("name")}</span>
                                        <input name="name" value={form.name} onChange={onChange} required maxLength={100} autoComplete="name" placeholder={say("namePh")} className={`${field} mt-1`} />
                                    </label>
                                    <label className="block">
                                        <span className="text-[13px] text-gray-500">{say("email")}</span>
                                        <input
                                            name="email"
                                            type="email"
                                            value={form.email}
                                            onChange={onChange}
                                            required
                                            maxLength={200}
                                            autoComplete="email"
                                            placeholder="you@company.com"
                                            className={`${field} mt-1`}
                                        />
                                    </label>
                                    {/* Phone: on every topic, never required */}
                                    <label className="block sm:col-span-2">
                                        <span className="text-[13px] text-gray-500">
                                            {say("phone")} <span className="text-gray-400">({say("optional")})</span>
                                        </span>
                                        <input name="phone" type="tel" value={form.phone} onChange={onChange} maxLength={40} autoComplete="tel" placeholder="+66 81 234 5678" className={`${field} mt-1`} />
                                    </label>
                                    <label className="block sm:col-span-2">
                                        <span className="text-[13px] text-gray-500">
                                            {say("message")}
                                            {ownMessage && topic && (
                                                <button type="button" onClick={() => setOwnMessage(false)} className="ml-2 text-brand-700 underline underline-offset-2 hover:text-brand-800">
                                                    {say("useTemplate")}
                                                </button>
                                            )}
                                        </span>
                                        <textarea
                                            name="message"
                                            value={message}
                                            onChange={onMessage}
                                            required
                                            maxLength={5000}
                                            rows={6}
                                            className={`${field} mt-1 resize-y`}
                                        />
                                    </label>
                                    {/* Left empty by people; bots that fill every field get a quiet "sent" and nothing is mailed */}
                                    <input
                                        name="website"
                                        value={form.website}
                                        onChange={onChange}
                                        tabIndex={-1}
                                        autoComplete="off"
                                        aria-hidden="true"
                                        className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0"
                                    />
                                </div>

                                {status === "error" && (
                                    <p role="alert" className="mt-4 flex items-start gap-2 text-[14px] text-red-600">
                                        <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                        {say("failed")}
                                    </p>
                                )}

                                <button
                                    type="submit"
                                    disabled={status === "sending"}
                                    className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-[8px] bg-brand-700 text-[15px] font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-wait disabled:opacity-80"
                                >
                                    {status === "sending" ? say("sending") : say("send")}
                                </button>
                            </form>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
