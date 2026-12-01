// app/api/admin-login/route.js
// POST   { password } -> sets the admin_session cookie
// GET    -> { admin: true|false } for showing or hiding admin buttons
// DELETE -> logs out (clears the cookie)

import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { SESSION_COOKIE, checkPassword, createSessionToken, isAdminSession, sessionCookieOptions } from "@/lib/adminAuth";

const DB_NAME = "my_portfolio";
const ATTEMPTS = "admin_login_attempts";
const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

// Serverless instances share no memory, so failed attempts are counted in Mongo, per IP
function clientIp(req) {
    const forwarded = req.headers.get("x-forwarded-for");
    return (forwarded ? forwarded.split(",")[0] : req.headers.get("x-real-ip")) || "unknown";
}

async function attemptsCollection() {
    const client = await clientPromise;
    return client.db(DB_NAME).collection(ATTEMPTS);
}

export async function GET() {
    return NextResponse.json({ admin: await isAdminSession() });
}

export async function POST(req) {
    try {
        const { password } = await req.json().catch(() => ({}));
        if (!password) {
            return NextResponse.json({ error: "กรุณาระบุรหัสผ่าน" }, { status: 400 });
        }
        if (!process.env.ADMIN_PASSWORD) {
            console.error("ADMIN_PASSWORD is not set in environment variables");
            return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
        }

        const ip = clientIp(req);
        const attempts = await attemptsCollection();
        const record = await attempts.findOne({ ip });
        if (record?.lockedUntil && record.lockedUntil > new Date()) {
            const minutes = Math.ceil((record.lockedUntil - Date.now()) / 60000);
            return NextResponse.json({ error: `ใส่รหัสผิดหลายครั้ง ลองใหม่ใน ${minutes} นาที` }, { status: 429 });
        }

        if (!checkPassword(password)) {
            const fails = (record?.lockedUntil ? 0 : record?.fails || 0) + 1;
            const update = { fails, updatedAt: new Date() };
            if (fails >= MAX_FAILS) {
                update.lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60000);
                update.fails = 0;
            } else {
                update.lockedUntil = null;
            }
            await attempts.updateOne({ ip }, { $set: update }, { upsert: true });
            return NextResponse.json({ error: "รหัสผ่านไม่ถูกต้อง" }, { status: 401 });
        }

        await attempts.deleteOne({ ip });
        const res = NextResponse.json({ success: true }, { status: 200 });
        res.cookies.set(SESSION_COOKIE, createSessionToken(), sessionCookieOptions);
        return res;
    } catch (error) {
        console.error("admin-login error:", error);
        return NextResponse.json({ error: "เกิดข้อผิดพลาด" }, { status: 500 });
    }
}

export async function DELETE() {
    const res = NextResponse.json({ success: true });
    res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
    return res;
}
