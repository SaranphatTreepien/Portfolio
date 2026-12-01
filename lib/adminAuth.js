// Admin session: one shared password (ADMIN_PASSWORD), checked on the server only.
// A correct password earns a signed, httpOnly cookie; every route that writes data checks that cookie.
// Hiding admin buttons in the browser is cosmetic — these checks are the real lock.

import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const SESSION_COOKIE = "admin_session";
export const SESSION_DAYS = 7;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

// ADMIN_SESSION_SECRET signs the cookie. Without it the secret is derived from the password,
// so changing the password still logs every browser out.
function secret() {
    const explicit = process.env.ADMIN_SESSION_SECRET;
    if (explicit) return explicit;
    const password = process.env.ADMIN_PASSWORD;
    if (!password) return null;
    return crypto.createHash("sha256").update(`admin-session:${password}`).digest("hex");
}

const sign = (payload, key) => crypto.createHmac("sha256", key).update(payload).digest("base64url");

function safeEqual(a, b) {
    const left = Buffer.from(String(a));
    const right = Buffer.from(String(b));
    if (left.length !== right.length) return false;
    return crypto.timingSafeEqual(left, right);
}

export function checkPassword(input) {
    const correct = process.env.ADMIN_PASSWORD;
    if (!correct || typeof input !== "string") return false;
    // Hash both sides so the comparison takes the same time whatever the length
    const hash = (v) => crypto.createHash("sha256").update(v).digest();
    return crypto.timingSafeEqual(hash(input), hash(correct));
}

export function createSessionToken() {
    const key = secret();
    if (!key) throw new Error("ADMIN_PASSWORD is not set");
    const payload = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_MS })).toString("base64url");
    return `${payload}.${sign(payload, key)}`;
}

export function verifySessionToken(token) {
    const key = secret();
    if (!key || typeof token !== "string") return false;
    const [payload, signature] = token.split(".");
    if (!payload || !signature || !safeEqual(signature, sign(payload, key))) return false;
    try {
        const { exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
        return typeof exp === "number" && exp > Date.now();
    } catch {
        return false;
    }
}

export const sessionCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_MS / 1000,
};

// For server components and route handlers
export async function isAdminSession() {
    const store = await cookies();
    return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

// In a route handler: `const denied = await requireAdmin(); if (denied) return denied;`
export async function requireAdmin() {
    if (await isAdminSession()) return null;
    return NextResponse.json({ error: "Admin login required" }, { status: 401 });
}
