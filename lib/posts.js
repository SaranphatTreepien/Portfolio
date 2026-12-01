// Server-side data for the blog (MongoDB collection "posts").

import clientPromise from "@/lib/mongodb";
import { BLOCK_TYPES, CATEGORY_KEYS, IMAGE_LAYOUTS, newId, slugify } from "@/lib/blog";

const DB_NAME = "my_portfolio";
const COLLECTION = "posts";
const MAX_REVIEWS = 30;

export async function postsCollection() {
    const client = await clientPromise;
    return client.db(DB_NAME).collection(COLLECTION);
}

// Mongo documents -> plain JSON for client components
const serialize = (doc) => (doc ? JSON.parse(JSON.stringify({ ...doc, _id: String(doc._id) })) : null);

const str = (v, max = 20000) => (typeof v === "string" ? v.slice(0, max) : "");
const url = (v) => {
    const s = str(v, 2000).trim();
    return /^https:\/\//i.test(s) ? s : "";
};

// Writing guides from a template: shown while editing, never on the public page
const guideOf = (block) => {
    const guide = str(block.guide, 400).trim();
    const starter = str(block.starter, 200).trim();
    return { ...(guide ? { guide } : {}), ...(starter ? { starter } : {}) };
};

function cleanBlock(block) {
    if (!block || !BLOCK_TYPES.includes(block.type)) return null;
    return { ...cleanBlockBody(block), ...guideOf(block) };
}

function cleanBlockBody(block) {
    const id = str(block.id, 40) || newId();
    switch (block.type) {
        case "image":
            return {
                id,
                type: "image",
                url: url(block.url),
                caption: str(block.caption, 500),
                layout: IMAGE_LAYOUTS.includes(block.layout) ? block.layout : "full",
            };
        case "gallery":
            return {
                id,
                type: "gallery",
                images: (Array.isArray(block.images) ? block.images : [])
                    .slice(0, 12)
                    .map((img) => ({ url: url(img?.url), caption: str(img?.caption, 300) }))
                    .filter((img) => img.url),
            };
        default:
            return { id, type: block.type, text: str(block.text) };
    }
}

// Only known fields are stored, whatever the browser sends
export function cleanPostInput(body) {
    const title = str(body.title, 200).trim();
    const date = body.date ? new Date(body.date) : new Date();
    return {
        title,
        eventName: str(body.eventName, 200).trim(),
        slug: slugify(body.slug || title),
        category: CATEGORY_KEYS.includes(body.category) ? body.category : "practice",
        tags: (Array.isArray(body.tags) ? body.tags : [])
            .map((t) => str(t, 40).trim())
            .filter(Boolean)
            .slice(0, 12),
        date: Number.isNaN(date.getTime()) ? new Date() : date,
        location: str(body.location, 200).trim(),
        cover: url(body.cover),
        blocks: (Array.isArray(body.blocks) ? body.blocks : []).slice(0, 300).map(cleanBlock).filter(Boolean),
        status: body.status === "published" ? "published" : "draft",
        relatedProject: str(body.relatedProject, 120).trim(),
        relatedCredential: str(body.relatedCredential, 300).trim(),
    };
}

// includeDrafts doubles as "the viewer is admin": drafts and grammar reviews are shown only then
export async function listPosts({ includeDrafts = false, category } = {}) {
    const posts = await postsCollection();
    const query = {};
    if (!includeDrafts) query.status = "published";
    if (category && CATEGORY_KEYS.includes(category)) query.category = category;
    const docs = await posts
        // Grammar scores are for the admin only
        .find(query, { projection: includeDrafts ? { reviews: { $slice: -1 } } : { reviews: 0 } })
        .sort({ date: -1, createdAt: -1 })
        .toArray();
    return docs.map(serialize);
}

export async function getPost(slug, { includeDrafts = false } = {}) {
    const posts = await postsCollection();
    const doc = await posts.findOne({ slug: String(slug) });
    if (!doc || (!includeDrafts && doc.status !== "published")) return null;
    if (!includeDrafts) delete doc.reviews;
    return serialize(doc);
}

// Previous and next published posts, for the foot of a post
export async function neighbours(post) {
    const posts = await postsCollection();
    const projection = { title: 1, slug: 1, eventName: 1 };
    const [newer] = await posts.find({ status: "published", date: { $gt: new Date(post.date) } }, { projection }).sort({ date: 1 }).limit(1).toArray();
    const [older] = await posts.find({ status: "published", date: { $lt: new Date(post.date) } }, { projection }).sort({ date: -1 }).limit(1).toArray();
    return { newer: serialize(newer), older: serialize(older) };
}

export async function slugTaken(slug, exceptId) {
    const posts = await postsCollection();
    const found = await posts.findOne({ slug }, { projection: { _id: 1 } });
    return Boolean(found && String(found._id) !== String(exceptId || ""));
}

export async function addReview(slug, review) {
    const posts = await postsCollection();
    await posts.updateOne({ slug }, { $push: { reviews: { $each: [review], $slice: -MAX_REVIEWS } } });
}
