import nodemailer from "nodemailer";
import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";

// Contact messages (the home page's pop-up, components/ContactPopup): a few per visitor address in a short window.
// Kept in memory, so it is per server instance; enough to stop one script from flooding the inbox.
const CONTACT_LIMIT = 5;
const CONTACT_WINDOW_MS = 10 * 60 * 1000;
const contactHits = new Map();

function tooManyContacts(request) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown";
    const now = Date.now();
    const recent = (contactHits.get(ip) || []).filter((t) => now - t < CONTACT_WINDOW_MS);
    recent.push(now);
    contactHits.set(ip, recent);
    if (contactHits.size > 5000) contactHits.clear();
    return recent.length > CONTACT_LIMIT;
}

const LANGUAGE_NAMES = { th: "ไทย", en: "อังกฤษ", zh: "จีน" };

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://saranphattree-me.vercel.app";
const EMAIL_PATTERN = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

// The automatic "got your message" email to whoever used the contact pop-up, in the language they wrote in.
// Fixed wording only, nothing the visitor typed: the address could be anyone's, so this must never carry a stranger's text.
const CONFIRMATION = {
    th: {
        subject: "ได้รับข้อความของคุณแล้ว – ศรัณย์ภัทร ตรีเพียร",
        text: `สวัสดีครับ

ขอบคุณที่ติดต่อมาผ่านเว็บพอร์ตโฟลิโอของผม ข้อความของคุณส่งถึงผมเรียบร้อยแล้ว ผมจะอ่านและตอบกลับทางอีเมลนี้ครับ

ถ้าต้องการเพิ่มเติมอะไร ตอบกลับอีเมลนี้ได้เลย

ศรัณย์ภัทร ตรีเพียร (MAX)
${SITE_URL}

—
อีเมลนี้ส่งอัตโนมัติจากฟอร์มติดต่อบนเว็บไซต์ ถ้าคุณไม่ได้ส่งข้อความมา ไม่ต้องทำอะไรครับ`,
    },
    en: {
        subject: "Got your message – Saranphat Treepian",
        text: `Hi,

Thanks for getting in touch through my portfolio site. Your message has reached me, and I'll reply to this address.

If you'd like to add anything, just reply to this email.

Saranphat Treepian (MAX)
${SITE_URL}

—
This is an automatic reply from the contact form on my site. If you didn't send a message, there's nothing you need to do.`,
    },
    zh: {
        subject: "已收到您的留言 – Saranphat Treepian",
        text: `您好，

感谢您通过我的作品集网站与我联系。您的留言已送达，我会通过此邮箱回复您。

如需补充信息，直接回复此邮件即可。

Saranphat Treepian（MAX）
${SITE_URL}

—
这是网站联系表单自动发送的邮件。如果您没有发送过留言，无需进行任何操作。`,
    },
};

export async function POST(request) {
    try {
        const body = await request.json();
        const {
            type,
            fullName,
            position,
            company,
            receiverEmail, 
            emailSender,   
            phone,
            bodyText,      
            attachments,
            topic,
            language,
            website,
        } = body;
        const isContactMessage = type === "contact";

        if (isContactMessage) {
            // The hidden "website" field is only ever filled in by bots: answer as if sent, mail nothing
            if (website) return NextResponse.json({ success: true }, { status: 200 });
            if (tooManyContacts(request)) {
                return NextResponse.json({ success: false, error: "Too many messages, please try again later" }, { status: 429 });
            }
            if (String(fullName || "").length > 100 || String(emailSender || "").length > 200 || String(phone || "").length > 40 || String(bodyText || "").length > 5000) {
                return NextResponse.json({ success: false, error: "Message too long" }, { status: 400 });
            }
            if (!EMAIL_PATTERN.test(String(emailSender || "").trim())) {
                return NextResponse.json({ success: false, error: "Invalid email address" }, { status: 400 });
            }
        } else {
            // Every other email (the CV page's application email) names its own recipient and attachments,
            // so only a signed-in admin may send one; otherwise anyone could mail anyone through this server.
            const denied = await requireAdmin();
            if (denied) return denied;
        }
        // Contact messages always come to me, whatever the request says
        const recipient = (isContactMessage ? null : receiverEmail) || process.env.CONTACT_RECEIVER_EMAIL || process.env.SMTP_USER;

        if (!recipient || !emailSender || !bodyText) {
            return NextResponse.json(
                { success: false, error: "Missing email recipient, sender, or message" },
                { status: 400 }
            );
        }

        console.log(`📩 Preparing email to: ${recipient}`);

        const mailAttachments = [];

        // Contact messages carry no attachments
        if (!isContactMessage && Array.isArray(attachments)) {
            const publicDir = path.join(process.cwd(), "public");
            for (const file of attachments) {
                // กรณี 1: ไฟล์ที่มีอยู่แล้วบน Server (Resume/CV หลัก)
                if (file.type === "SERVER_FILE") {
                    const relativePath = String(file.path || "").replace(/^\/+/, "");
                    const fullPath = path.resolve(publicDir, relativePath);

                    // Only files under public/: a path like "../.env" must never be attached
                    if (!fullPath.startsWith(publicDir + path.sep)) {
                        console.warn(`⚠️ Refused file outside public: ${relativePath}`);
                    } else if (fs.existsSync(fullPath)) {
                        mailAttachments.push({
                            filename: file.fileName,
                            path: fullPath,
                            contentType: 'application/pdf'
                        });
                    } else {
                        console.warn(`⚠️ File not found on server: ${fullPath}`);
                    }
                } 
                // กรณี 2: ไฟล์ที่อัปโหลดเข้ามา (รูปภาพ หรือ PDF เพิ่มเติม)
                else if (file.type === "UPLOAD_FILE" && file.content) {
                    // file.content เป็น Base64 string
                    // ตัด Header ออก (เช่น "data:application/pdf;base64,...")
                    const base64Data = file.content.split(";base64,").pop();
                    
                    mailAttachments.push({
                        filename: file.fileName,
                        content: Buffer.from(base64Data, "base64"),
                    });
                }
            }
        }

        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST, 
            port: Number(process.env.SMTP_PORT),
            secure: process.env.SMTP_SECURE === "true",
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });

        const receivedAt = new Intl.DateTimeFormat("th-TH", {
            dateStyle: "long",
            timeStyle: "short",
            timeZone: "Asia/Bangkok",
        }).format(new Date());
        const contactText = [
            "📩 แจ้งเตือนจาก Portfolio",
            "มีผู้ติดต่อส่งข้อความเข้ามาผ่านหน้า Contact",
            "",
            "👤 ข้อมูลผู้ติดต่อ",
            "--------------------",
            `📌 หัวข้อ: ${topic || "ไม่ได้เลือก"}`,
            `🌐 ภาษาที่ใช้: ${LANGUAGE_NAMES[language] || "ไม่ระบุ"}`,
            `🧑 ชื่อ-นามสกุล: ${fullName}`,
            `📧 อีเมล: ${emailSender}`,
            `📞 เบอร์โทร: ${phone || "ไม่ได้ระบุ"}`,
            `🕒 วันที่ส่ง: ${receivedAt}`,
            "",
            "💬 ข้อความจากผู้ติดต่อ",
            "--------------------",
            bodyText,
            "",
            "↩️ กด Reply เพื่อส่งอีเมลตอบกลับไปยังผู้ติดต่อได้ทันที",
        ].join("\n");

        const info = await transporter.sendMail({
            from: `"${fullName} via Portfolio" <${process.env.SMTP_USER}>`, 
            to: recipient,                                            
            replyTo: emailSender,                                         
            subject: isContactMessage
                ? `📩 [Portfolio Contact]${topic ? ` ${topic} –` : ""} ${fullName} - ${emailSender}`
                : `สมัครงานตำแหน่ง ${position} – ${fullName}`,         
            text: isContactMessage
                ? contactText
                : bodyText,                                              
            attachments: mailAttachments                                  
        });

        console.log("✅ Message sent:", info.messageId);

        // Tell the visitor it arrived. If only this part fails, their message still reached me, so it is still a success.
        let confirmed = false;
        if (isContactMessage) {
            const note = CONFIRMATION[language] || CONFIRMATION.en;
            try {
                await transporter.sendMail({
                    from: `"Saranphat Treepian" <${process.env.SMTP_USER}>`,
                    to: String(emailSender).trim(),
                    replyTo: recipient,
                    subject: note.subject,
                    text: note.text,
                });
                confirmed = true;
            } catch (error) {
                console.warn("⚠️ Confirmation email not sent:", error.message);
            }
        }

        return NextResponse.json({ success: true, messageId: info.messageId, confirmed }, { status: 200 });

    } catch (error) {
        console.error("❌ Email API Error:", error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}