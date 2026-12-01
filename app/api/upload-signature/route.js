// app/api/upload-signature/route.js
// Admin only. Hands the browser what it needs to upload one image straight to Cloudinary.
// With CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET set, the upload is signed here, so nobody can upload
// without an admin session. Without them it falls back to the old unsigned preset.

import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";

const FOLDERS = new Set(["blog", "portfolio"]);

export async function POST(request) {
    const denied = await requireAdmin();
    if (denied) return denied;

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    if (!cloudName) return NextResponse.json({ error: "Cloudinary cloud name is not set" }, { status: 500 });

    const { folder: requested } = await request.json().catch(() => ({}));
    const folder = FOLDERS.has(requested) ? requested : "portfolio";

    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    if (apiKey && apiSecret) {
        const timestamp = Math.floor(Date.now() / 1000);
        // Cloudinary signs the alphabetically sorted params, then appends the secret
        const toSign = `folder=${folder}&timestamp=${timestamp}`;
        const signature = crypto.createHash("sha1").update(toSign + apiSecret).digest("hex");
        return NextResponse.json({ cloudName, signed: true, apiKey, timestamp, folder, signature });
    }

    const preset = process.env.NEXT_PUBLIC_CLOUDINARY_PRESET;
    if (!preset) return NextResponse.json({ error: "No Cloudinary upload preset or API secret set" }, { status: 500 });
    return NextResponse.json({ cloudName, signed: false, preset });
}
