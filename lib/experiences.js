// Server-side data for Experience entries added from the site (MongoDB collection "experiences").
// Each entry has the same shape as a card in data/liveProjects.js, plus `page`: the content of its
// template detail page (/projects/[slug]), laid out like the Scene English and AVA pages.
// The cards written in data/liveProjects.js stay in code because their pages are built by hand.

import clientPromise, { DB_NAME } from "@/lib/mongodb";
import { liveProjects } from "@/data/liveProjects";
import { CATEGORY_ORDER } from "@/lib/projectMeta";

const COLLECTION = "experiences";

async function collection() {
    const client = await clientPromise;
    return client.db(DB_NAME).collection(COLLECTION);
}

const str = (v, max = 400) => (typeof v === "string" ? v.trim().slice(0, max) : "");

const url = (v) => {
    const s = str(v, 2000);
    return /^https:\/\//i.test(s) || /^\/[^/]/.test(s) ? s : "";
};

// {th, en}: either side may be left empty and then shows the other
function text(v, max = 400) {
    const th = str(v?.th, max);
    const en = str(v?.en, max);
    return { th: th || en, en: en || th };
}

const hasText = (v) => !!(v?.th || v?.en);

export const slugify = (value) =>
    str(value, 120)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80);

const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

export function cleanExperienceInput(body = {}) {
    const slug = slugify(body.slug || body.name);
    const kind = body.kind === "live" ? "live" : "demo";
    const page = body.page || {};
    return {
        slug,
        kind,
        category: CATEGORY_ORDER.includes(body.category) ? body.category : "side",
        featured: body.featured === true,
        name: str(body.name, 120),
        role: text(body.role, 120),
        badge: text(body.badge, 160),
        tagline: text(body.tagline, 240),
        description: text(body.description, 2000),
        stats: list(body.stats, 3)
            .map((stat) => ({ value: str(stat?.value, 40), label: text(stat?.label, 120) }))
            .filter((stat) => stat.value && hasText(stat.label)),
        features: list(body.features, 8)
            .map((feature) => ({ text: text(feature?.text, 200) }))
            .filter((feature) => hasText(feature.text)),
        tech: list(body.tech, 16)
            .map((tech) => str(tech, 40))
            .filter(Boolean),
        poster: url(body.poster),
        displayUrl: str(body.displayUrl, 120),
        repoUrl: url(body.repoUrl),
        demoUrl: url(body.demoUrl),
        url: kind === "live" ? url(body.url) : "",
        detailHref: kind === "demo" ? `/projects/${slug}` : "",
        page: {
            note: text(page.note, 600),
            clipsTitle: text(page.clipsTitle, 120),
            clips: list(page.clips, 12)
                .map((clip) => ({ src: url(clip?.src), title: text(clip?.title, 120), caption: text(clip?.caption, 400) }))
                .filter((clip) => clip.src),
            flowTitle: text(page.flowTitle, 120),
            flowText: text(page.flowText, 300),
            flow: list(page.flow, 8)
                .map((step) => ({ who: text(step?.who, 60), text: text(step?.text, 240) }))
                .filter((step) => hasText(step.who) || hasText(step.text)),
            builtTitle: text(page.builtTitle, 120),
            builtText: text(page.builtText, 200),
            built: list(page.built, 12)
                .map((item) => text(item, 300))
                .filter(hasText),
        },
    };
}

export function validateExperience(input) {
    const missing = [];
    if (!input.slug) missing.push("Slug");
    if (!input.name) missing.push("ชื่อ");
    if (!hasText(input.tagline)) missing.push("Tagline");
    if (!hasText(input.description)) missing.push("คำอธิบาย");
    if (!input.poster) missing.push("รูปปก");
    if (input.tech.length === 0) missing.push("Tech อย่างน้อย 1");
    if (input.kind === "live" && !input.url) missing.push("ลิงก์เว็บจริง");
    return missing;
}

const plain = (doc) => {
    if (!doc) return null;
    const { _id, ...rest } = doc;
    return { ...JSON.parse(JSON.stringify(rest)), id: String(_id), fromDb: true };
};

export async function listExperiences() {
    const docs = await (await collection()).find({}).sort({ order: 1, createdAt: -1 }).toArray();
    return docs.map(plain);
}

export async function getExperience(slug) {
    if (!slug) return null;
    return plain(await (await collection()).findOne({ slug }));
}

// Slugs that are already taken by a card or a hand-built page in code
const reservedSlugs = () => new Set(liveProjects.map((project) => project.slug));

export async function saveExperience(originalSlug, input) {
    const col = await collection();
    if (reservedSlugs().has(input.slug)) return { error: "Slug นี้ใช้กับโปรเจกต์ในโค้ดแล้ว โปรดตั้งชื่ออื่น", status: 409 };
    const clash = await col.findOne({ slug: input.slug });
    if (clash && clash.slug !== originalSlug) return { error: "Slug นี้ถูกใช้งานแล้ว โปรดตั้งชื่ออื่น", status: 409 };

    if (originalSlug) {
        const result = await col.findOneAndUpdate({ slug: originalSlug }, { $set: { ...input, updatedAt: new Date() } }, { returnDocument: "after" });
        if (!result) return { error: "ไม่พบ Experience นี้", status: 404 };
        return { experience: plain(result) };
    }
    const doc = { ...input, createdAt: new Date() };
    const { insertedId } = await col.insertOne(doc);
    return { experience: plain({ ...doc, _id: insertedId }) };
}

export async function deleteExperience(slug) {
    const { deletedCount } = await (await collection()).deleteOne({ slug });
    return deletedCount > 0;
}
