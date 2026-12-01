// Shared by the blog pages, the editor and the API (no server-only imports here).

export const BLOG_CATEGORIES = {
    event: { label: { th: "อีเวนต์", en: "Event" }, color: "#f59e0b" },
    course: { label: { th: "คอร์สเรียน", en: "Course" }, color: "#3b82f6" },
    practice: { label: { th: "ฝึกเขียน", en: "Practice" }, color: "#10b981" },
};
export const CATEGORY_KEYS = Object.keys(BLOG_CATEGORIES);

export const BLOCK_TYPES = ["paragraph", "heading", "quote", "image", "gallery"];
export const IMAGE_LAYOUTS = ["full", "wide", "left", "right"];

export const newId = () => Math.random().toString(36).slice(2, 10);

export const slugify = (text) =>
    String(text || "")
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/[\s-]+/g, "-")
        .slice(0, 80);

export function emptyBlock(type) {
    const id = newId();
    if (type === "image") return { id, type, url: "", caption: "", layout: "full" };
    if (type === "gallery") return { id, type, images: [] };
    return { id, type, text: "" };
}

// Remove markdown marks so the reviewer and excerpts see plain prose
export const plainText = (md) =>
    String(md || "")
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
        .replace(/[*_`~]/g, "")
        .replace(/[ \t]+/g, " ")
        .trim();

// Every piece of writing in a post: [{ blockId, field, text }]
export function textPieces(blocks = []) {
    const pieces = [];
    for (const block of blocks) {
        if (["paragraph", "heading", "quote"].includes(block.type) && block.text?.trim()) {
            pieces.push({ blockId: block.id, field: "text", text: plainText(block.text) });
        } else if (block.type === "image" && block.caption?.trim()) {
            pieces.push({ blockId: block.id, field: "caption", text: block.caption.trim() });
        } else if (block.type === "gallery") {
            (block.images || []).forEach((img, i) => {
                if (img.caption?.trim()) pieces.push({ blockId: block.id, field: `caption:${i}`, text: img.caption.trim() });
            });
        }
    }
    return pieces;
}

export function excerptOf(post, max = 180) {
    const first = (post.blocks || []).find((b) => b.type === "paragraph" && b.text?.trim());
    const text = plainText(first?.text || "");
    return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, "")}…` : text;
}

export function coverOf(post) {
    if (post.cover) return post.cover;
    for (const b of post.blocks || []) {
        if (b.type === "image" && b.url) return b.url;
        if (b.type === "gallery" && b.images?.[0]?.url) return b.images[0].url;
    }
    return null;
}

export const wordCount = (post) =>
    textPieces(post.blocks).reduce((sum, p) => sum + (p.text.match(/[A-Za-z0-9'’-]+/g)?.length || 0), 0);

export const readMinutes = (post) => Math.max(1, Math.round(wordCount(post) / 220));

export function formatDate(value, lang = "en") {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(lang === "th" ? "th-TH" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// Cloudinary: let it pick format and size
export function optimizedImage(url, width = 1400) {
    if (typeof url !== "string" || !url.includes("res.cloudinary.com") || !url.includes("/upload/") || url.includes("/upload/f_auto")) return url;
    return url.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${width}/`);
}
