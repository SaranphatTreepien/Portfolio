// Server-side data for the badge strip.
//   credentials collection: badges that are not tied to an activity (Google Skills completions, Databricks…)
//   settings collection:    the Google Skills league and points, and a marker that the badges from
//                           data/credentials.js were copied in once
// Badges and certificates that belong to an activity live on that activity (projects collection).

import { ObjectId } from "mongodb";
import clientPromise, { DB_NAME } from "@/lib/mongodb";
import { googleSkillsProfile, manualBadges, otherBadges } from "@/data/credentials";

const BADGES = "credentials";
const SETTINGS = "settings";
const SEED_ID = "credentials-seed";
const SKILLS_ID = "google-skills";
export const BADGE_TYPES = ["badge", "completion"];

async function db() {
    const client = await clientPromise;
    return client.db(DB_NAME);
}

const str = (v, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// An image or link is either a path on this site or an https URL
export const cleanUrl = (v) => {
    const s = str(v, 2000);
    if (/^https:\/\//i.test(s)) return s;
    if (/^\/[^/]/.test(s)) return s;
    return "";
};

const cleanDate = (v) => {
    const s = str(v, 30);
    return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : "";
};

// The badges in data/credentials.js are copied into the database the first time it is read.
// The marker document makes this happen once, even if two requests arrive together.
async function seedOnce(database) {
    try {
        await database.collection(SETTINGS).insertOne({ _id: SEED_ID, at: new Date() });
    } catch (error) {
        if (error?.code === 11000) return; // already seeded
        throw error;
    }
    const now = new Date();
    const docs = [...manualBadges, ...otherBadges].map((badge) => ({
        name: badge.name,
        issuer: badge.issuer,
        issuedAt: badge.issuedAt,
        image: badge.image || "",
        url: badge.url || "",
        type: BADGE_TYPES.includes(badge.type) ? badge.type : "badge",
        createdAt: now,
    }));
    if (docs.length) await database.collection(BADGES).insertMany(docs);
}

const toBadge = (doc) => ({
    id: String(doc._id),
    name: doc.name,
    issuer: doc.issuer,
    issuedAt: doc.issuedAt,
    image: doc.image || "",
    url: doc.url || "",
    type: doc.type,
    source: "custom",
});

export async function listCustomBadges() {
    const database = await db();
    await seedOnce(database);
    const docs = await database.collection(BADGES).find({}).toArray();
    return docs.map(toBadge);
}

export function cleanBadgeInput(body = {}) {
    return {
        name: str(body.name, 200),
        issuer: str(body.issuer, 80),
        issuedAt: cleanDate(body.issuedAt),
        image: cleanUrl(body.image),
        url: cleanUrl(body.url),
        type: BADGE_TYPES.includes(body.type) ? body.type : "badge",
    };
}

export async function saveCustomBadge(id, input) {
    const database = await db();
    await seedOnce(database);
    const collection = database.collection(BADGES);
    if (id) {
        if (!ObjectId.isValid(id)) return null;
        const result = await collection.findOneAndUpdate(
            { _id: new ObjectId(id) },
            { $set: { ...input, updatedAt: new Date() } },
            { returnDocument: "after" }
        );
        return result ? toBadge(result) : null;
    }
    const doc = { ...input, createdAt: new Date() };
    const { insertedId } = await collection.insertOne(doc);
    return toBadge({ ...doc, _id: insertedId });
}

export async function deleteCustomBadge(id) {
    if (!ObjectId.isValid(id)) return false;
    const database = await db();
    const { deletedCount } = await database.collection(BADGES).deleteOne({ _id: new ObjectId(id) });
    return deletedCount > 0;
}

// Google Skills league and points, editable from the site; the file's values are the default
export async function getSkillsProfile() {
    const database = await db();
    const doc = await database.collection(SETTINGS).findOne({ _id: SKILLS_ID });
    return {
        url: googleSkillsProfile.url,
        league: doc?.league ?? googleSkillsProfile.league,
        points: doc?.points ?? googleSkillsProfile.points,
    };
}

export async function saveSkillsProfile(body = {}) {
    const league = str(body.league, 60);
    const points = Math.max(0, Math.round(Number(body.points) || 0));
    const database = await db();
    await database.collection(SETTINGS).updateOne(
        { _id: SKILLS_ID },
        { $set: { league, points, updatedAt: new Date() } },
        { upsert: true }
    );
    return getSkillsProfile();
}

// Badge and certificate details stored on an activity. Returns null when the box is not ticked.
export function cleanActivityBadge(value) {
    if (!value || typeof value !== "object") return null;
    const image = cleanUrl(value.image);
    if (!image) return null;
    return { image, issuer: str(value.issuer, 80), name: str(value.name, 200) };
}

export function cleanActivityCertificate(value) {
    if (!value || typeof value !== "object") return null;
    return { image: cleanUrl(value.image), issuer: str(value.issuer, 80), verifyUrl: cleanUrl(value.verifyUrl) };
}
