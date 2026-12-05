// Admin only. Reads a public badge or certificate page and returns its title, image and site name
// (from the og: / twitter: meta tags), so the add form can fill itself from a pasted link.
// Body: { url }. Only public https pages are read.

import dns from "dns/promises";
import net from "net";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";

const MAX_BYTES = 1_000_000;
const TIMEOUT_MS = 8000;

// Refuse addresses inside a private network (this server's own, a router's, a cloud metadata service…)
function isPrivateAddress(address) {
    if (net.isIPv4(address)) {
        const [a, b] = address.split(".").map(Number);
        return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
    }
    const lower = address.toLowerCase();
    return lower === "::1" || lower === "::" || lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80") || lower.startsWith("::ffff:");
}

const decode = (text = "") =>
    text
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#0*39;|&apos;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
        .replace(/\s+/g, " ")
        .trim();

// <meta property="og:image" content="…"> in either attribute order
function metaContent(html, names) {
    for (const name of names) {
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const patterns = [
            new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]*content=["']([^"']+)["']`, "i"),
            new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${escaped}["']`, "i"),
        ];
        for (const pattern of patterns) {
            const match = html.match(pattern);
            if (match?.[1]) return decode(match[1]);
        }
    }
    return "";
}

async function readLimited(res) {
    const reader = res.body?.getReader();
    if (!reader) return "";
    const chunks = [];
    let size = 0;
    while (size < MAX_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        size += value.length;
    }
    reader.cancel().catch(() => {});
    return new TextDecoder().decode(Buffer.concat(chunks.map((c) => Buffer.from(c))));
}

export async function POST(request) {
    const denied = await requireAdmin();
    if (denied) return denied;

    const { url } = await request.json().catch(() => ({}));
    let target;
    try {
        target = new URL(String(url || "").trim());
    } catch {
        return NextResponse.json({ error: "ลิงก์ไม่ถูกต้อง" }, { status: 400 });
    }
    if (target.protocol !== "https:") return NextResponse.json({ error: "ใช้ได้เฉพาะลิงก์ https" }, { status: 400 });

    try {
        const { address } = await dns.lookup(target.hostname);
        if (isPrivateAddress(address)) return NextResponse.json({ error: "ลิงก์นี้อ่านไม่ได้" }, { status: 400 });
    } catch {
        return NextResponse.json({ error: "หาเว็บนี้ไม่เจอ" }, { status: 400 });
    }

    try {
        const res = await fetch(target, {
            headers: { "User-Agent": "Mozilla/5.0 (portfolio link preview)", Accept: "text/html,application/xhtml+xml" },
            signal: AbortSignal.timeout(TIMEOUT_MS),
            cache: "no-store",
        });
        if (!res.ok) return NextResponse.json({ error: `เว็บตอบกลับ ${res.status}` }, { status: 502 });
        if (!/html/i.test(res.headers.get("content-type") || "")) return NextResponse.json({ error: "ลิงก์นี้ไม่ใช่หน้าเว็บ" }, { status: 400 });

        const html = await readLimited(res);
        const base = res.url || target.href;
        const rawImage = metaContent(html, ["og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"]);
        let image = "";
        if (rawImage) {
            try {
                const resolved = new URL(rawImage, base);
                if (resolved.protocol === "https:") image = resolved.href;
            } catch {
                image = "";
            }
        }
        let title = metaContent(html, ["og:title", "twitter:title"]) || decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || "");
        let siteName = metaContent(html, ["og:site_name", "application-name"]);
        // Credly-style titles: "<badge> was issued by <issuer> to <person>."
        const issued = title.match(/^(.+?) was issued by (.+?) to .+$/i);
        if (issued) {
            title = issued[1].trim();
            siteName = issued[2].trim();
        }

        return NextResponse.json({ title: title.slice(0, 200), image, siteName: siteName.slice(0, 80), url: target.href });
    } catch (error) {
        const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
        return NextResponse.json({ error: timedOut ? "เว็บตอบช้าเกินไป" : "อ่านหน้านี้ไม่ได้" }, { status: 502 });
    }
}
