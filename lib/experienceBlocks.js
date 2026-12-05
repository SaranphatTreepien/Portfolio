// Content blocks of an Experience detail page (page.blocks), shared by the editor, the server cleaner
// and the public page. Text is stored per language as {th, en}; an empty side shows the other one
// when the page is drawn (pick), so the editor can tell what was really written in each language.
//
// Block shapes:
//   h2     { text, sub }              big heading, same look as SectionHeading; each one is an item in the top bar
//   h3     { text }                   small heading
//   p      { text }                   paragraph
//   quote  { text }                   note / quote
//   list   { items: [text] }          bullet list, like "What I built"
//   steps  { items: [{ title, text }] } numbered cards in a row, like "How it works"
//   image  { src, title, caption, layout: "full" | "half" }  two "half" images in a row share one line
//
// Template blocks also carry `guide` (faded placeholder text for each field). It is never saved.

export const BLOCK_TYPES = ["h2", "h3", "p", "list", "steps", "image", "quote"];
export const BLOCK_LIMITS = { blocks: 60, items: 12, steps: 8 };

export const newBlockId = () => Math.random().toString(36).slice(2, 10);

const bi = (th = "", en = "") => ({ th, en });
export const emptyText = () => bi();
export const hasText = (v) => !!(v && (v.th?.trim() || v.en?.trim()));

// The text in the reader's language, or the other one when that side is empty
export const pick = (v, lang) => (!v ? "" : typeof v === "string" ? v : v[lang]?.trim() ? v[lang] : v[lang === "th" ? "en" : "th"] || "");

export function emptyBlock(type) {
    const id = newBlockId();
    if (type === "h2") return { id, type, text: bi(), sub: bi() };
    if (type === "list") return { id, type, items: [bi()] };
    if (type === "steps") return { id, type, items: [{ title: bi(), text: bi() }, { title: bi(), text: bi() }, { title: bi(), text: bi() }] };
    if (type === "image") return { id, type, src: "", title: bi(), caption: bi(), layout: "full" };
    return { id, type, text: bi() };
}

export function isBlockEmpty(block) {
    switch (block?.type) {
        case "h2":
        case "h3":
        case "p":
        case "quote":
            return !hasText(block.text);
        case "list":
            return !(block.items || []).some(hasText);
        case "steps":
            return !(block.items || []).some((step) => hasText(step?.title) || hasText(step?.text));
        case "image":
            return !block.src;
        default:
            return true;
    }
}

// Switch a block to another type and keep what can be kept: text ⇄ list lines ⇄ step titles
const TEXT_TYPES = ["h2", "h3", "p", "quote"];

export function convertBlock(block, type) {
    if (block.type === type) return block;
    const next = { ...emptyBlock(type), id: block.id };

    // Between heading / paragraph / quote the text and its guide carry over as they are
    if (TEXT_TYPES.includes(block.type) && TEXT_TYPES.includes(type)) {
        return { ...next, text: block.text, guide: block.guide?.text ? { text: block.guide.text } : undefined };
    }

    // Otherwise go through lines: one list item / step title / text line each
    const lines = { th: [], en: [] };
    const push = (v) =>
        ["th", "en"].forEach((lang) =>
            lines[lang].push(
                ...String(v?.[lang] || "")
                    .split("\n")
                    .map((line) => line.trim())
                    .filter(Boolean)
            )
        );
    if (block.type === "list") block.items.forEach(push);
    else if (block.type === "steps") block.items.forEach((step) => push(hasText(step.title) ? step.title : step.text));
    else if (block.type === "image") push(block.title);
    else push(block.text);
    const count = Math.max(lines.th.length, lines.en.length, 1);
    const items = Array.from({ length: count }, (_, i) => bi(lines.th[i] || "", lines.en[i] || ""));

    if (type === "list") next.items = items;
    else if (type === "steps") next.items = items.map((title) => ({ title, text: bi() }));
    else if (type === "image") next.title = bi(lines.th.join(" "), lines.en.join(" "));
    else {
        const sep = type === "h2" || type === "h3" ? " " : "\n";
        next.text = bi(lines.th.join(sep), lines.en.join(sep));
    }
    return next;
}

// An entry saved before blocks existed (note, clips, flow, built) as blocks, so it opens in the editor
export function legacyToBlocks(page = {}) {
    const blocks = [];
    const add = (block) => blocks.push({ id: newBlockId(), ...block });
    const t = (v) => bi(v?.th || "", v?.en || "");
    if (hasText(page.note)) add({ type: "quote", text: t(page.note) });
    const clips = page.clips || [];
    if (clips.length) {
        add({ type: "h2", text: hasText(page.clipsTitle) ? t(page.clipsTitle) : bi("ภาพและคลิปจากงานจริง", "From the real work"), sub: bi("กดที่ภาพเพื่อเปิดขนาดเต็ม", "Click an image to open it full size") });
        clips.forEach((clip) => add({ type: "image", src: clip.src || "", title: t(clip.title), caption: t(clip.caption), layout: "half" }));
    }
    const flow = page.flow || [];
    if (flow.length) {
        add({ type: "h2", text: hasText(page.flowTitle) ? t(page.flowTitle) : bi("ทำงานยังไง", "How it works"), sub: t(page.flowText) });
        add({ type: "steps", items: flow.map((step) => ({ title: t(step.who), text: t(step.text) })) });
    }
    const built = page.built || [];
    if (built.length) {
        add({ type: "h2", text: hasText(page.builtTitle) ? t(page.builtTitle) : bi("สิ่งที่ผมทำ", "What I built"), sub: t(page.builtText) });
        add({ type: "list", items: built.map(t) });
    }
    return blocks;
}

// --- Templates -----------------------------------------------------------
// Headings come filled in (edit them freely); the rest start empty with a guide in both languages.

const g = (th, en) => ({ th, en });
const heading = (th, en, subGuide, sub = bi()) => ({ ...emptyBlock("h2"), text: bi(th, en), sub, guide: { sub: subGuide } });
const para = (guide) => ({ ...emptyBlock("p"), guide: { text: guide } });
const quote = (guide) => ({ ...emptyBlock("quote"), guide: { text: guide } });
const list = (...guides) => ({ ...emptyBlock("list"), items: guides.map(() => bi()), guide: { items: guides } });
const steps = (...guides) => ({ ...emptyBlock("steps"), items: guides.map(() => ({ title: bi(), text: bi() })), guide: { items: guides } });
const image = (layout, title, caption) => ({ ...emptyBlock("image"), layout, guide: { title, caption } });
const small = (th, en) => ({ ...emptyBlock("h3"), text: bi(th, en) });

export const EXPERIENCE_TEMPLATES = [
    {
        id: "side",
        name: { th: "โปรเจกต์ส่วนตัว", en: "Side project" },
        about: { th: "ภาพจากงานจริง → ทำงานยังไง → สิ่งที่ผมทำ (แบบ Scene English)", en: "Pictures from the real work → How it works → What I built" },
        blocks: () => [
            heading("ภาพและคลิปจากงานจริง", "From the real work", g("ไม่บังคับ เช่น กดที่ภาพเพื่อเปิดขนาดเต็ม", "Optional, e.g. Click an image to open it full size"), bi("กดที่ภาพเพื่อเปิดขนาดเต็ม", "Click an image to open it full size")),
            image("half", g("ชื่อหน้าจอ เช่น หน้าแรก", "Screen name, e.g. Home"), g("หน้านี้ทำอะไร ผู้ใช้เห็นอะไร (1–2 ประโยค)", "What this screen does and what the user sees (1–2 sentences)")),
            image("half", g("ชื่อหน้าจอหรือฟีเจอร์ที่สอง", "A second screen or feature"), g("จุดที่อยากให้คนดูสังเกต", "What you want people to notice")),
            heading("ทำงานยังไง", "How it works", g("หนึ่งประโยค: ข้อมูลไหลจากไหนไปไหน", "One sentence: where the data goes, start to finish")),
            steps(
                { title: g("ใครหรือส่วนไหน เช่น ผู้ใช้", "Who or what, e.g. User"), text: g("ขั้นแรกเกิดอะไรขึ้น", "What happens first") },
                { title: g("เช่น Next.js API", "e.g. Next.js API"), text: g("รับข้อมูลแล้วทำอะไรต่อ", "What it does with the data") },
                { title: g("เช่น ฐานข้อมูล หรือ AI", "e.g. Database or AI"), text: g("ผลลัพธ์ที่ส่งกลับไป", "What comes back") }
            ),
            heading("สิ่งที่ผมทำ", "What I built", g("เช่น ทำคนเดียวทั้งหมด", "e.g. All of it, on my own")),
            list(
                g("สิ่งที่สร้างเอง ทีละข้อ เช่น ออกแบบหน้าเว็บและเขียน frontend", "One thing per line, e.g. Designed and built the frontend"),
                g("ส่วนที่ยากที่สุดและแก้ยังไง", "The hardest part and how you solved it"),
                g("เครื่องมือหรือการ deploy", "Tooling or deployment")
            ),
        ],
    },
    {
        id: "team",
        name: { th: "งานทีม / รายวิชา", en: "Team / coursework" },
        about: { th: "โจทย์ → สถาปัตยกรรม → ส่วนที่ผมทำ → ผลลัพธ์", en: "Problem → Architecture → My part → Results" },
        blocks: () => [
            heading("โจทย์", "The problem", g("ไม่บังคับ: วิชาอะไร หรือใครเป็นคนให้โจทย์", "Optional: which course or who set the brief")),
            para(g("ปัญหาคืออะไร ใครเจอปัญหานี้ และทำไมต้องแก้ (2–3 ประโยค)", "What the problem was, who had it and why it mattered (2–3 sentences)")),
            heading("สถาปัตยกรรม", "Architecture", g("หนึ่งประโยคสรุประบบ", "One sentence that sums up the system")),
            image("full", g("ชื่อ diagram เช่น ภาพรวมระบบ", "Diagram name, e.g. System overview"), g("อธิบายส่วนประกอบหลักในภาพ", "Explain the main parts in the picture")),
            para(g("ส่วนต่างๆ คุยกันยังไง เลือกเทคโนโลยีนี้เพราะอะไร", "How the parts talk to each other and why you picked this stack")),
            heading("ส่วนที่ผมทำ", "My part", g("เช่น ทีม 4 คน ผมดูแล Dashboard", "e.g. Team of 4, I owned the dashboard")),
            list(
                g("งานที่รับผิดชอบเอง ทีละข้อ", "One thing you owned per line"),
                g("ปัญหาที่เจอและวิธีแก้", "A problem you hit and how you fixed it"),
                g("สิ่งที่ช่วยทีม เช่น เขียนเทสต์ ทำ CI", "How you helped the team, e.g. tests or CI")
            ),
            heading("ผลลัพธ์", "Results", g("ไม่บังคับ", "Optional")),
            list(g("ตัวเลขหรือผลที่วัดได้ เช่น ได้เกรด A, ความแม่นยำ 92%", "Something measurable, e.g. Grade A, 92% accuracy"), g("ได้เรียนรู้อะไรจากงานนี้", "What you learned")),
        ],
    },
    {
        id: "intern",
        name: { th: "ฝึกงาน / สหกิจ", en: "Internship / co-op" },
        about: { th: "บริษัทและตำแหน่ง → งานหลัก → สิ่งที่ได้เรียนรู้", en: "Company & role → Main work → What I learned" },
        blocks: () => [
            heading("บริษัทและตำแหน่ง", "Company & role", g("เช่น Software Engineer Intern · มิ.ย.–ส.ค. 2026", "e.g. Software Engineer Intern · Jun–Aug 2026")),
            para(g("บริษัททำอะไร ทีมที่อยู่ดูแลอะไร และหน้าที่ของคุณ (2–3 ประโยค)", "What the company does, what your team owns and your role (2–3 sentences)")),
            heading("งานหลัก", "Main work", g("ไม่บังคับ: สรุปงานในหนึ่งประโยค", "Optional: your work in one sentence")),
            list(
                g("งานชิ้นที่ 1: ทำอะไร ใช้อะไร ได้ผลยังไง", "Task 1: what you did, with what, and the result"),
                g("งานชิ้นที่ 2", "Task 2"),
                g("งานชิ้นที่ 3", "Task 3")
            ),
            image("half", g("ชื่อภาพ เช่น หน้าจอที่ทำ", "Picture title, e.g. A screen you built"), g("ไม่ใส่ข้อมูลลับของบริษัท", "Leave out anything confidential")),
            image("half", g("ภาพที่สอง", "Second picture"), g("คำบรรยายสั้นๆ", "Short caption")),
            heading("สิ่งที่ได้เรียนรู้", "What I learned", g("ไม่บังคับ", "Optional")),
            list(g("ทักษะเทคนิคที่ได้", "A technical skill you gained"), g("การทำงานกับทีมหรือลูกค้า", "Working with a team or clients")),
            quote(g("ไม่บังคับ: คำพูดจาก mentor หรือหัวหน้า", "Optional: a line from your mentor or lead")),
        ],
    },
    {
        id: "freelance",
        name: { th: "ฟรีแลนซ์", en: "Freelance" },
        about: { th: "โจทย์จากลูกค้า → สิ่งที่ส่งมอบ → ผลลัพธ์", en: "Client brief → What I delivered → Outcome" },
        blocks: () => [
            heading("โจทย์จากลูกค้า", "Client brief", g("เช่น ร้านอาหาร 3 สาขา · 4 สัปดาห์", "e.g. Restaurant with 3 branches · 4 weeks")),
            para(g("ลูกค้าเป็นใคร อยากได้อะไร และข้อจำกัด เช่น งบ เวลา (2–3 ประโยค)", "Who the client was, what they needed and the limits, e.g. budget or time (2–3 sentences)")),
            heading("สิ่งที่ส่งมอบ", "What I delivered", g("ไม่บังคับ", "Optional")),
            list(g("สิ่งที่ส่งมอบ ทีละข้อ", "One deliverable per line"), g("เทคโนโลยีที่ใช้และเหตุผล", "The stack and why"), g("การดูแลหลังส่งงาน", "Support after handover")),
            image("full", g("ชื่อภาพ เช่น หน้าเว็บที่ส่งมอบ", "Picture title, e.g. The delivered site"), g("คำบรรยายสั้นๆ", "Short caption")),
            heading("ผลลัพธ์", "Outcome", g("ไม่บังคับ", "Optional")),
            para(g("ผลที่ลูกค้าได้ เช่น ยอดจองเพิ่ม ลดเวลางาน", "What changed for the client, e.g. more bookings, less manual work")),
            quote(g("ไม่บังคับ: คำพูดจากลูกค้า", "Optional: a quote from the client")),
        ],
    },
    {
        id: "hackathon",
        name: { th: "แข่งขัน / Hackathon", en: "Hackathon / competition" },
        about: { th: "โจทย์ → ไอเดีย → ทำใน 48 ชม. → ผลการแข่ง", en: "Challenge → Idea → What we built in time → Result" },
        blocks: () => [
            heading("โจทย์การแข่งขัน", "The challenge", g("เช่น Hackathon 48 ชม. · ทีม 4 คน", "e.g. 48-hour hackathon · Team of 4")),
            para(g("งานอะไร ใครจัด โจทย์คืออะไร และมีกี่ทีม", "Which event, who ran it, what the brief was and how many teams")),
            heading("ไอเดียของทีม", "Our idea", g("หนึ่งประโยคสรุปไอเดีย", "The idea in one sentence")),
            para(g("ทำไมเลือกไอเดียนี้ แก้ปัญหาให้ใคร ต่างจากทีมอื่นยังไง", "Why this idea, who it helps and what made it different")),
            image("full", g("ภาพ pitch หรือหน้าจอเดโม", "Pitch slide or demo screen"), g("ช่วงไหนของงาน", "Which moment this was")),
            heading("ทำอะไรในเวลาที่มี", "What we built in time", g("ไม่บังคับ", "Optional")),
            steps(
                { title: g("ชั่วโมงแรก เช่น วางแผน", "First hours, e.g. planning"), text: g("แบ่งงานยังไง", "How the work was split") },
                { title: g("ช่วงกลาง เช่น สร้าง MVP", "Middle, e.g. building the MVP"), text: g("ทำส่วนไหนเสร็จ", "What got done") },
                { title: g("ก่อนส่ง เช่น ซ้อม pitch", "Before the deadline, e.g. pitch practice"), text: g("ขัดเกลาอะไร", "What was polished") }
            ),
            heading("ผลการแข่งขัน", "Result", g("เช่น รองชนะเลิศอันดับ 1 จาก 30 ทีม", "e.g. 1st runner-up out of 30 teams")),
            list(g("รางวัลหรือคำชมจากกรรมการ", "Award or feedback from the judges"), g("สิ่งที่ได้เรียนรู้", "What you learned")),
            image("half", g("ภาพรับรางวัลหรือทีม", "Team or award photo"), g("คำบรรยายสั้นๆ", "Short caption")),
            image("half", g("ภาพบรรยากาศ", "The event"), g("คำบรรยายสั้นๆ", "Short caption")),
        ],
    },
    {
        id: "research",
        name: { th: "วิจัย / โปรเจกต์จบ", en: "Research / thesis" },
        about: { th: "ที่มา → วิธีการ → ผลการทดลอง → สรุป", en: "Background → Method → Results → Conclusion" },
        blocks: () => [
            heading("ที่มาและความสำคัญ", "Background", g("เช่น โปรเจกต์จบ ปี 4 · อาจารย์ที่ปรึกษา …", "e.g. Final-year project · Advisor …")),
            para(g("ปัญหาหรือคำถามวิจัย และทำไมถึงสำคัญ", "The problem or research question and why it matters")),
            small("วัตถุประสงค์", "Objectives"),
            list(g("วัตถุประสงค์ข้อ 1", "Objective 1"), g("วัตถุประสงค์ข้อ 2", "Objective 2")),
            heading("วิธีการ", "Method", g("หนึ่งประโยคสรุปแนวทาง", "The approach in one sentence")),
            steps(
                { title: g("เก็บข้อมูล", "Data collection"), text: g("ข้อมูลจากไหน กี่ชุด", "Where the data came from, how much") },
                { title: g("ออกแบบ / โมเดล", "Design / model"), text: g("ใช้วิธีหรือโมเดลอะไร", "Which method or model") },
                { title: g("ทดลอง", "Experiments"), text: g("วัดผลด้วยอะไร", "How it was measured") },
                { title: g("วิเคราะห์", "Analysis"), text: g("เทียบกับอะไร", "What it was compared with") }
            ),
            image("full", g("แผนภาพระบบหรือขั้นตอน", "System or method diagram"), g("อธิบายส่วนสำคัญ", "Explain the key parts")),
            heading("ผลการทดลอง", "Results", g("ไม่บังคับ", "Optional")),
            image("half", g("กราฟหรือตารางผล", "Chart or results table"), g("ผลนี้บอกอะไร", "What it shows")),
            image("half", g("ตัวอย่างผลลัพธ์", "Example output"), g("คำบรรยายสั้นๆ", "Short caption")),
            list(g("ผลสำคัญเป็นตัวเลข เช่น แม่นยำ 92%", "Key result in numbers, e.g. 92% accuracy"), g("ข้อจำกัดที่พบ", "Limitations found")),
            heading("สรุปและต่อยอด", "Conclusion", g("ไม่บังคับ", "Optional")),
            para(g("สรุปสิ่งที่ค้นพบ และจะพัฒนาต่ออย่างไร", "What you found and what comes next")),
            quote(g("ไม่บังคับ: ตีพิมพ์ที่ไหน หรือได้รางวัลอะไร", "Optional: where it was published or awards")),
        ],
    },
    {
        id: "ml",
        name: { th: "AI / Data", en: "AI / data project" },
        about: { th: "ข้อมูล → โมเดล → ผลลัพธ์ → นำไปใช้", en: "Data → Model → Results → Deployment" },
        blocks: () => [
            heading("ปัญหาและข้อมูล", "Problem & data", g("เช่น ภาพ 12,000 ภาพ · 4 คลาส", "e.g. 12,000 images · 4 classes")),
            para(g("อยากให้โมเดลทำอะไร ข้อมูลมาจากไหน หน้าตาเป็นยังไง", "What the model should do, where the data came from and what it looks like")),
            image("half", g("ตัวอย่างข้อมูล", "Data sample"), g("ข้อมูลหนึ่งชิ้นหน้าตาแบบนี้", "What one sample looks like")),
            image("half", g("การกระจายของข้อมูล", "Data distribution"), g("คลาสไหนเยอะ/น้อย", "Which classes are common or rare")),
            heading("Pipeline", "Pipeline", g("หนึ่งประโยค: ข้อมูลเข้า → ผลออก", "One sentence: from input to prediction")),
            steps(
                { title: g("เตรียมข้อมูล", "Preprocessing"), text: g("ทำความสะอาด แบ่ง train/test", "Cleaning, train/test split") },
                { title: g("โมเดล", "Model"), text: g("สถาปัตยกรรมและเหตุผล", "Architecture and why") },
                { title: g("เทรน", "Training"), text: g("ใช้ GPU/เวลาเท่าไหร่", "Hardware and time") },
                { title: g("ประเมินผล", "Evaluation"), text: g("metric ที่ใช้", "Metrics used") },
                { title: g("ใช้งานจริง", "Serving"), text: g("deploy ยังไง", "How it is deployed") }
            ),
            heading("ผลลัพธ์", "Results", g("เช่น F1 0.91 บนชุดทดสอบ", "e.g. F1 0.91 on the test set")),
            image("full", g("กราฟ หรือ confusion matrix", "Chart or confusion matrix"), g("ผลนี้บอกอะไร", "What it shows")),
            list(g("ผลเทียบกับ baseline", "Compared with the baseline"), g("กรณีที่โมเดลยังพลาด", "Where the model still fails")),
            heading("สิ่งที่ผมทำ", "What I built", g("ไม่บังคับ", "Optional")),
            list(g("ส่วนที่รับผิดชอบเอง", "What you owned"), g("เครื่องมือที่ใช้", "Tools you used")),
        ],
    },
    {
        id: "mobile",
        name: { th: "แอปมือถือ", en: "Mobile app" },
        about: { th: "หน้าจอแอป 2 คอลัมน์ → ฟีเจอร์หลัก → เบื้องหลัง", en: "App screens side by side → Key features → Behind the scenes" },
        blocks: () => [
            heading("หน้าจอแอป", "App screens", g("เช่น iOS + Android · Flutter", "e.g. iOS + Android · Flutter")),
            image("half", g("หน้าแรก", "Home"), g("ผู้ใช้เห็นอะไรเป็นอย่างแรก", "What users see first")),
            image("half", g("หน้าฟีเจอร์หลัก", "Main feature"), g("ทำอะไรได้", "What it does")),
            image("half", g("หน้าที่สาม", "Third screen"), g("คำบรรยายสั้นๆ", "Short caption")),
            image("half", g("หน้าที่สี่", "Fourth screen"), g("คำบรรยายสั้นๆ", "Short caption")),
            heading("ฟีเจอร์หลัก", "Key features", g("ไม่บังคับ", "Optional")),
            list(g("ฟีเจอร์ 1 และประโยชน์ต่อผู้ใช้", "Feature 1 and why it helps"), g("ฟีเจอร์ 2", "Feature 2"), g("ฟีเจอร์ 3", "Feature 3")),
            heading("เบื้องหลัง", "Behind the scenes", g("หนึ่งประโยคสรุปสถาปัตยกรรม", "The architecture in one sentence")),
            steps(
                { title: g("แอป", "App"), text: g("framework และ state management", "Framework and state management") },
                { title: g("API", "API"), text: g("backend ที่ใช้", "The backend") },
                { title: g("ข้อมูล", "Data"), text: g("ฐานข้อมูล / offline", "Database / offline sync") }
            ),
            quote(g("ไม่บังคับ: ยอดดาวน์โหลด หรือรีวิวจากผู้ใช้", "Optional: downloads or a user review")),
        ],
    },
    {
        id: "opensource",
        name: { th: "Open source / Library", en: "Open source / library" },
        about: { th: "แก้ปัญหาอะไร → ใช้ยังไง → ออกแบบยังไง → คนใช้", en: "What it solves → How to use it → Design → Adoption" },
        blocks: () => [
            heading("แก้ปัญหาอะไร", "What it solves", g("เช่น ⭐ 320 บน GitHub", "e.g. ⭐ 320 on GitHub")),
            para(g("ก่อนมี library นี้ต้องทำยังไง และมันช่วยตรงไหน", "How it was done before and what this makes easier")),
            heading("ใช้งานยังไง", "How to use it", g("ไม่บังคับ", "Optional")),
            steps(
                { title: g("ติดตั้ง", "Install"), text: g("เช่น npm i …", "e.g. npm i …") },
                { title: g("ตั้งค่า", "Configure"), text: g("ต้องตั้งอะไรบ้าง", "What to set up") },
                { title: g("เรียกใช้", "Use"), text: g("ตัวอย่างสั้นๆ", "A short example") }
            ),
            image("full", g("ภาพผลลัพธ์หรือ demo", "Output or demo"), g("คำบรรยายสั้นๆ", "Short caption")),
            heading("การออกแบบ", "Design decisions", g("ไม่บังคับ", "Optional")),
            list(g("การตัดสินใจสำคัญและเหตุผล", "A key decision and why"), g("การทดสอบ / CI", "Testing / CI")),
            heading("คนใช้และ community", "Adoption", g("ไม่บังคับ", "Optional")),
            list(g("ดาวน์โหลด สตาร์ หรือ contributor", "Downloads, stars or contributors"), g("PR หรือ issue ที่น่าสนใจ", "A notable PR or issue")),
        ],
    },
    {
        id: "design",
        name: { th: "Case study UX/UI", en: "UX/UI case study" },
        about: { th: "ปัญหาผู้ใช้ → research → ออกแบบ → ก่อน/หลัง", en: "User problem → Research → Design → Before / after" },
        blocks: () => [
            heading("ปัญหาของผู้ใช้", "The user problem", g("เช่น ระยะเวลา 3 สัปดาห์ · Figma", "e.g. 3 weeks · Figma")),
            para(g("ผู้ใช้เป็นใคร เจอปัญหาอะไร และวัดได้จากอะไร", "Who the users are, what went wrong and how you knew")),
            heading("Research", "Research", g("ไม่บังคับ", "Optional")),
            list(g("วิธีที่ใช้ เช่น สัมภาษณ์ 8 คน", "Method, e.g. 8 interviews"), g("insight สำคัญ", "Key insight")),
            heading("กระบวนการออกแบบ", "Design process", g("ไม่บังคับ", "Optional")),
            steps(
                { title: g("Wireframe", "Wireframe"), text: g("ลองกี่แบบ", "How many options you tried") },
                { title: g("Prototype", "Prototype"), text: g("ทดสอบกับใคร", "Who tested it") },
                { title: g("ปรับแก้", "Iterate"), text: g("เปลี่ยนอะไรหลังทดสอบ", "What changed after testing") }
            ),
            heading("ก่อน / หลัง", "Before / after", g("ไม่บังคับ", "Optional")),
            image("half", g("ก่อน", "Before"), g("ปัญหาที่เห็นในหน้าเดิม", "What was wrong")),
            image("half", g("หลัง", "After"), g("สิ่งที่แก้", "What changed")),
            quote(g("ผลลัพธ์ เช่น ใช้เวลาจองลดลง 40%", "Outcome, e.g. booking time down 40%")),
        ],
    },
    {
        id: "activity",
        name: { th: "กิจกรรม / ชมรม / จิตอาสา", en: "Club / volunteering" },
        about: { th: "บทบาท → สิ่งที่ทำ → ภาพกิจกรรม → ผลกระทบ", en: "Role → What I did → Photos → Impact" },
        blocks: () => [
            heading("บทบาทของผม", "My role", g("เช่น ประธานชมรม · 2025–2026", "e.g. Club president · 2025–2026")),
            para(g("กิจกรรมหรือองค์กรนี้คืออะไร และคุณรับผิดชอบอะไร", "What the club or event is and what you were responsible for")),
            heading("สิ่งที่ทำ", "What I did", g("ไม่บังคับ", "Optional")),
            list(g("งานที่ทำ ทีละข้อ", "One thing per line"), g("ทีมกี่คน ดูแลอะไร", "Team size and what you led"), g("ปัญหาที่แก้", "A problem you solved")),
            heading("ภาพกิจกรรม", "Photos", g("ไม่บังคับ", "Optional")),
            image("half", g("ภาพที่ 1", "Photo 1"), g("คำบรรยายสั้นๆ", "Short caption")),
            image("half", g("ภาพที่ 2", "Photo 2"), g("คำบรรยายสั้นๆ", "Short caption")),
            heading("ผลกระทบ", "Impact", g("ไม่บังคับ", "Optional")),
            list(g("ตัวเลข เช่น ผู้เข้าร่วม 200 คน", "Numbers, e.g. 200 participants"), g("ทักษะที่ได้", "Skills you gained")),
        ],
    },
    {
        id: "talk",
        name: { th: "Workshop / วิทยากร", en: "Talk / workshop" },
        about: { th: "หัวข้อ → เนื้อหา → ภาพบรรยากาศ → feedback", en: "Topic → Outline → Photos → Feedback" },
        blocks: () => [
            heading("หัวข้อ", "Topic", g("เช่น GDG Bangkok · ผู้ฟัง 80 คน", "e.g. GDG Bangkok · 80 attendees")),
            para(g("พูดเรื่องอะไร ให้ใครฟัง และทำไมเลือกหัวข้อนี้", "What it was about, for whom, and why this topic")),
            heading("เนื้อหา", "Outline", g("ไม่บังคับ", "Optional")),
            steps(
                { title: g("ช่วงที่ 1", "Part 1"), text: g("ปูพื้น", "The basics") },
                { title: g("ช่วงที่ 2", "Part 2"), text: g("ลงมือทำ / demo", "Hands-on / demo") },
                { title: g("ช่วงที่ 3", "Part 3"), text: g("สรุปและ Q&A", "Wrap-up and Q&A") }
            ),
            heading("บรรยากาศ", "Photos", g("ไม่บังคับ", "Optional")),
            image("full", g("ภาพบนเวที", "On stage"), g("คำบรรยายสั้นๆ", "Short caption")),
            heading("Feedback", "Feedback", g("ไม่บังคับ", "Optional")),
            quote(g("คำพูดจากผู้ฟังหรือผู้จัด", "A quote from an attendee or organiser")),
            list(g("คะแนนประเมิน หรือสิ่งที่ปรับครั้งหน้า", "Rating, or what you would change next time")),
        ],
    },
];
