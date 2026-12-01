// Starting structures for a new post. Each text block carries:
//   guide   — what to write in this part (Thai), shown above the box while editing, never on the public page
//   starter — an English sentence opener used as the box's placeholder
import { newId } from "./blog";

const text = (type, guide, starter, value = "") => ({ id: newId(), type, text: value, guide, starter });
const image = (guide, layout = "full") => ({ id: newId(), type: "image", url: "", caption: "", layout, guide });
const gallery = (guide) => ({ id: newId(), type: "gallery", images: [], guide });

export const BLOG_TEMPLATES = [
    {
        id: "event",
        category: "event",
        name: { th: "สรุปงานอีเวนต์", en: "Event recap" },
        about: { th: "3 ย่อหน้า: ไปงานอะไร → ได้อะไร → จะเอาไปทำอะไรต่อ", en: "3 paragraphs: what it was → what you learned → what's next" },
        blocks: () => [
            text(
                "paragraph",
                "ย่อหน้า 1 · เปิดเรื่อง (2–3 ประโยค): งานอะไร ที่ไหน เมื่อไร และทำไมถึงไป เล่าเรื่องที่จบแล้วใช้ Past Simple",
                "Last weekend, I attended … at … . I joined because …"
            ),
            image("รูปบรรยากาศงานหรือป้ายชื่องาน 1 รูป ให้คนอ่านเห็นภาพก่อน", "wide"),
            text("heading", "หัวข้อส่วนที่ 2 แก้ได้", "Key takeaways", "Key takeaways"),
            text(
                "paragraph",
                "ย่อหน้า 2 · สิ่งที่ได้เรียนรู้ (4–6 ประโยค): เลือก 2–3 session หรือไอเดียที่ชอบที่สุด แต่ละเรื่องตอบว่า มันคืออะไร + ทำไมถึงน่าสนใจ ลองใช้ตัวเชื่อม First, / Another … / What surprised me was …",
                "The most interesting session was … . It showed me that …"
            ),
            gallery("รูปสไลด์หรือ session ที่พูดถึงด้านบน 2–4 รูป ใส่ caption สั้นๆ"),
            text("heading", "หัวข้อส่วนที่ 3 แก้ได้", "What's next", "What's next"),
            text(
                "paragraph",
                "ย่อหน้า 3 · ปิดท้าย (2–3 ประโยค): จะเอาไปใช้กับงานหรือโปรเจกต์ไหน และรู้สึกยังไงกับงานนี้ แผนในอนาคตใช้ will / plan to / want to",
                "Next, I plan to … . Overall, it was …"
            ),
        ],
    },
    {
        id: "course",
        category: "course",
        name: { th: "บันทึกคอร์สเรียน", en: "Course notes" },
        about: { th: "3 ย่อหน้า: ทำไมเรียน → เรียนอะไร → ใช้ยังไง (+ใบรับรอง)", en: "3 paragraphs: why → what you learned → how you'll use it" },
        blocks: () => [
            text(
                "paragraph",
                "ย่อหน้า 1 · ทำไมถึงเรียน (2–3 ประโยค): ชื่อคอร์ส ผู้สอน/แพลตฟอร์ม ใช้เวลากี่สัปดาห์ และเป้าหมายที่อยากได้",
                "I recently completed … on … . I took this course because I wanted to …"
            ),
            text("heading", "หัวข้อส่วนที่ 2 แก้ได้", "What I learned", "What I learned"),
            text(
                "paragraph",
                "ย่อหน้า 2 · เนื้อหาหลัก (4–6 ประโยค): 2–3 หัวข้อสำคัญ อธิบายด้วยคำของตัวเองว่าแต่ละเรื่องคืออะไร ใช้ได้ตอนไหน ใส่ list ได้ด้วย - ข้อ",
                "The course covered three main topics. First, … . Second, … ."
            ),
            image("ภาพ lab, ผลงานที่ทำในคอร์ส หรือ diagram ที่ช่วยอธิบาย", "full"),
            text("heading", "หัวข้อส่วนที่ 3 แก้ได้", "How I will use it", "How I will use it"),
            text(
                "paragraph",
                "ย่อหน้า 3 · เอาไปใช้ (2–3 ประโยค): จะใช้กับโปรเจกต์ไหน คอร์สนี้เหมาะกับใคร แล้วแปะลิงก์ใบรับรองในช่อง Certificate link ด้านบน",
                "I will use … in my … project. I recommend this course to anyone who …"
            ),
        ],
    },
    {
        id: "practice",
        category: "practice",
        name: { th: "ฝึกเขียนอิสระ", en: "Free writing" },
        about: { th: "โครง 3 ย่อหน้าแบบ essay: ประเด็น → ตัวอย่าง → สรุป", en: "Classic 3-paragraph essay: point → example → conclusion" },
        blocks: () => [
            text(
                "paragraph",
                "ย่อหน้า 1 · ประเด็นหลัก (topic sentence): บอกให้ชัดในประโยคแรกว่าจะเขียนเรื่องอะไร คิดเห็นยังไง แล้วเหตุผลสั้นๆ 1–2 ประโยค",
                "In my opinion, … because …"
            ),
            text(
                "paragraph",
                "ย่อหน้า 2 · ตัวอย่างหรือเหตุผลสนับสนุน (4–5 ประโยค): ยกเรื่องจริงที่เจอมา 1–2 เรื่อง ใช้ For example, / This is why …",
                "For example, when I … , I noticed that …"
            ),
            text(
                "paragraph",
                "ย่อหน้า 3 · สรุป (2–3 ประโยค): ย้ำประเด็นด้วยคำใหม่ (ไม่ copy ประโยคแรก) และปิดด้วยสิ่งที่อยากให้คนอ่านคิดต่อ",
                "In conclusion, … . I hope …"
            ),
        ],
    },
];
